import crypto from 'node:crypto';
import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../../../db';
import { feedbackSessions } from '../../../db/schema';
import { ensureSeedData } from '../../../db/seed';
import { getActiveSession } from '../../../lib/auth';

function generateJoinCode(courseCode: string): string {
  const prefix = courseCode.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4) || 'CLS';
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase().slice(0, 3);
  return `${prefix}${suffix}`.slice(0, 7);
}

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
  const courseCode = String(body.courseCode ?? '').trim().toUpperCase();
  const courseTitle = String(body.courseTitle ?? '').trim();
  const topic = String(body.topic ?? '').trim();

  if (!courseCode || !courseTitle || !topic) {
    return new Response(
      JSON.stringify({ error: 'Course code, course title, and lecture topic are required.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const joinCode = generateJoinCode(courseCode);
  const created = await db
    .insert(feedbackSessions)
    .values({
      courseCode,
      courseTitle,
      topic,
      facultyName: session.facultyName ?? 'Faculty Member',
      joinCode,
      isActive: true,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return new Response(JSON.stringify({ ok: true, session: created[0] }), {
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
  const isActive = Boolean(body.isActive);

  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'Valid session ID required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  await db
    .update(feedbackSessions)
    .set({ isActive })
    .where(eq(feedbackSessions.id, id));

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

