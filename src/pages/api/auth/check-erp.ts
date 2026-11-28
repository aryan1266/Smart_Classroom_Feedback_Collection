import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../../../db';
import { students } from '../../../db/schema';
import { ensureSeedData } from '../../../db/seed';

export const POST: APIRoute = async ({ request }) => {
  await ensureSeedData();
  const body = await request.json().catch(() => ({}));
  const erpId = String(body.erpId ?? '').trim().toUpperCase();

  if (!/^[A-Z0-9_-]{4,24}$/.test(erpId)) {
    return new Response(
      JSON.stringify({ error: 'Enter a valid ERP ID (4-24 letters/numbers, e.g. ERP2026001).' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const existing = await db
    .select({ isClaimed: students.isClaimed })
    .from(students)
    .where(eq(students.erpId, erpId))
    .limit(1);

  return new Response(
    JSON.stringify({
      erpId,
      isFirstTime: existing.length === 0 || !existing[0].isClaimed,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

