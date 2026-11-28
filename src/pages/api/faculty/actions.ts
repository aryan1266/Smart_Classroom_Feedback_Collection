import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../../../db';
import { actionUpdates } from '../../../db/schema';
import { ensureSeedData } from '../../../db/seed';
import { getActiveSession } from '../../../lib/auth';

const VALID_STATUSES = new Set(['received', 'in_progress', 'resolved']);

export const POST: APIRoute = async ({ request, cookies }) => {
  await ensureSeedData();
  const session = await getActiveSession(cookies);

  if (!session || session.role !== 'faculty') {
    return new Response(JSON.stringify({ error: 'Faculty authentication required.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = await request.json().catch(() => ({}));
  const feedbackSessionId = Number(body.feedbackSessionId);
  const title = String(body.title ?? '').trim();
  const status = String(body.status ?? 'received').trim();
  const facultyNote = String(body.facultyNote ?? '').trim();

  if (!Number.isInteger(feedbackSessionId) || !title || !facultyNote || !VALID_STATUSES.has(status)) {
    return new Response(
      JSON.stringify({ error: 'Session, action title, status, and faculty note are required.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const inserted = await db
    .insert(actionUpdates)
    .values({
      feedbackSessionId,
      title,
      status: status as 'received' | 'in_progress' | 'resolved',
      facultyNote,
      updatedAt: new Date().toISOString(),
    })
    .returning();

  return new Response(JSON.stringify({ ok: true, action: inserted[0] }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const PATCH: APIRoute = async ({ request, cookies }) => {
  await ensureSeedData();
  const session = await getActiveSession(cookies);

  if (!session || session.role !== 'faculty') {
    return new Response(JSON.stringify({ error: 'Faculty authentication required.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  const status = String(body.status ?? '').trim();

  if (!Number.isInteger(id) || !VALID_STATUSES.has(status)) {
    return new Response(JSON.stringify({ error: 'Valid action ID and status required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  await db
    .update(actionUpdates)
    .set({
      status: status as 'received' | 'in_progress' | 'resolved',
      updatedAt: new Date().toISOString(),
    })
    .where(eq(actionUpdates.id, id));

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

