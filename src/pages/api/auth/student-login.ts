import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../../../db';
import { students } from '../../../db/schema';
import { ensureSeedData } from '../../../db/seed';
import { generateUniqueAlias } from '../../../lib/alias';
import { createAuthSession, hashPin, verifyPin } from '../../../lib/auth';

export const POST: APIRoute = async ({ request, cookies }) => {
  await ensureSeedData();

  const body = await request.json().catch(() => ({}));
  const erpId = String(body.erpId ?? '').trim().toUpperCase();
  const pin = String(body.pin ?? '').trim();

  if (!/^[A-Z0-9_-]{4,24}$/.test(erpId)) {
    return new Response(
      JSON.stringify({ error: 'Invalid ERP ID format. Use 4-24 alphanumeric characters.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (pin.length < 4 || pin.length > 32) {
    return new Response(
      JSON.stringify({ error: 'Passcode must be at least 4 characters.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const existingRows = await db
    .select()
    .from(students)
    .where(eq(students.erpId, erpId))
    .limit(1);

  const existing = existingRows[0];

  if (!existing) {
    // First-time ERP login: auto-provision student with a permanent, non-customizable alias
    const anonymousUsername = await generateUniqueAlias();
    const inserted = await db
      .insert(students)
      .values({
        erpId,
        anonymousUsername,
        pinHash: hashPin(pin),
        isClaimed: true,
        createdAt: new Date().toISOString(),
      })
      .returning();

    const student = inserted[0];
    await createAuthSession(cookies, { role: 'student', studentId: student.id });

    return new Response(
      JSON.stringify({
        ok: true,
        isFirstTime: true,
        anonymousUsername: student.anonymousUsername,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!existing.isClaimed || !existing.pinHash) {
    // Pre-seeded college ERP ID being claimed for the very first time
    await db
      .update(students)
      .set({
        pinHash: hashPin(pin),
        isClaimed: true,
      })
      .where(eq(students.id, existing.id));

    await createAuthSession(cookies, { role: 'student', studentId: existing.id });

    return new Response(
      JSON.stringify({
        ok: true,
        isFirstTime: true,
        anonymousUsername: existing.anonymousUsername,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!verifyPin(pin, existing.pinHash)) {
    return new Response(
      JSON.stringify({ error: 'Incorrect passcode for this ERP ID.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  await createAuthSession(cookies, { role: 'student', studentId: existing.id });

  return new Response(
    JSON.stringify({
      ok: true,
      isFirstTime: false,
      anonymousUsername: existing.anonymousUsername,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

