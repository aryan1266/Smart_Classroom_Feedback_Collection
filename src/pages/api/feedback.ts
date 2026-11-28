import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../../db';
import { feedbackEntries, feedbackSessions } from '../../db/schema';
import { ensureSeedData } from '../../db/seed';
import { getActiveSession } from '../../lib/auth';

function parseRating(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 5) return null;
  return num;
}

export const POST: APIRoute = async ({ request, cookies }) => {
  await ensureSeedData();
  const session = await getActiveSession(cookies);

  if (!session || session.role !== 'student' || !session.anonymousUsername) {
    return new Response(
      JSON.stringify({ error: 'Please sign in with your student ERP ID first.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const body = await request.json().catch(() => ({}));
  const joinCode = String(body.joinCode ?? '').trim().toUpperCase();
  const clarityRating = parseRating(body.clarityRating);
  const paceRating = parseRating(body.paceRating);
  const engagementRating = parseRating(body.engagementRating);
  const comment = String(body.comment ?? '').trim().slice(0, 600);
  const rawTags = Array.isArray(body.tags) ? body.tags : [];
  const tags = rawTags
    .map((t: unknown) => String(t).trim())
    .filter((t: string) => t.length > 0 && t.length <= 40)
    .slice(0, 8);

  if (!joinCode || !clarityRating || !paceRating || !engagementRating) {
    return new Response(
      JSON.stringify({ error: 'Session code and all 3 ratings (1-5) are required.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const targetSessions = await db
    .select()
    .from(feedbackSessions)
    .where(eq(feedbackSessions.joinCode, joinCode))
    .limit(1);

  const target = targetSessions[0];
  if (!target) {
    return new Response(JSON.stringify({ error: 'Class session not found.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!target.isActive) {
    return new Response(JSON.stringify({ error: 'This feedback session is closed.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const inserted = await db
    .insert(feedbackEntries)
    .values({
      feedbackSessionId: target.id,
      // Strict anonymity boundary: store ONLY the non-customizable alias
      anonymousUsername: session.anonymousUsername,
      clarityRating,
      paceRating,
      engagementRating,
      tags: JSON.stringify(tags),
      comment,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return new Response(
    JSON.stringify({
      ok: true,
      entryId: inserted[0]?.id,
      anonymousUsername: session.anonymousUsername,
    }),
    { status: 201, headers: { 'Content-Type': 'application/json' } }
  );
};

