import type { APIRoute } from 'astro';
import { desc, eq } from 'drizzle-orm';
import { db } from '../../../db';
import { feedbackEntries, feedbackSessions } from '../../../db/schema';
import { ensureSeedData } from '../../../db/seed';
import { getActiveSession } from '../../../lib/auth';

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const GET: APIRoute = async ({ url, cookies }) => {
  await ensureSeedData();
  const session = await getActiveSession(cookies);

  if (!session || session.role !== 'faculty') {
    return new Response('Unauthorized', { status: 401 });
  }

  const sessionIdParam = Number(url.searchParams.get('sessionId'));
  const rows = Number.isInteger(sessionIdParam) && sessionIdParam > 0
    ? await db
        .select({
          courseCode: feedbackSessions.courseCode,
          topic: feedbackSessions.topic,
          anonymousUsername: feedbackEntries.anonymousUsername,
          clarityRating: feedbackEntries.clarityRating,
          paceRating: feedbackEntries.paceRating,
          engagementRating: feedbackEntries.engagementRating,
          tags: feedbackEntries.tags,
          comment: feedbackEntries.comment,
          createdAt: feedbackEntries.createdAt,
        })
        .from(feedbackEntries)
        .innerJoin(feedbackSessions, eq(feedbackEntries.feedbackSessionId, feedbackSessions.id))
        .where(eq(feedbackEntries.feedbackSessionId, sessionIdParam))
        .orderBy(desc(feedbackEntries.createdAt))
    : await db
        .select({
          courseCode: feedbackSessions.courseCode,
          topic: feedbackSessions.topic,
          anonymousUsername: feedbackEntries.anonymousUsername,
          clarityRating: feedbackEntries.clarityRating,
          paceRating: feedbackEntries.paceRating,
          engagementRating: feedbackEntries.engagementRating,
          tags: feedbackEntries.tags,
          comment: feedbackEntries.comment,
          createdAt: feedbackEntries.createdAt,
        })
        .from(feedbackEntries)
        .innerJoin(feedbackSessions, eq(feedbackEntries.feedbackSessionId, feedbackSessions.id))
        .orderBy(desc(feedbackEntries.createdAt));

  const header = [
    'Course',
    'Topic',
    'Anonymous Alias',
    'Clarity (1-5)',
    'Pace (1-5)',
    'Engagement (1-5)',
    'Tags',
    'Comment',
    'Submitted At',
  ].join(',');

  const lines = rows.map((r) => {
    const parsedTags = (() => {
      try {
        return (JSON.parse(r.tags) as string[]).join('; ');
      } catch {
        return '';
      }
    })();
    return [
      csvEscape(r.courseCode),
      csvEscape(r.topic),
      csvEscape(r.anonymousUsername),
      csvEscape(r.clarityRating),
      csvEscape(r.paceRating),
      csvEscape(r.engagementRating),
      csvEscape(parsedTags),
      csvEscape(r.comment),
      csvEscape(r.createdAt),
    ].join(',');
  });

  const csv = [header, ...lines].join('\n');

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="classroom-feedback-export.csv"',
    },
  });
};

