import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { eq } from 'drizzle-orm';
import { db, ensureDbSchema } from '../db';
import { authSessions, students } from '../db/schema';

export const SESSION_COOKIE_NAME = 'scfp_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    import.meta.env?.SESSION_SECRET ||
    'ideation-prototype-dev-secret-change-in-prod'
  );
}

export function getFacultyCredentials() {
  return {
    email: process.env.FACULTY_EMAIL || import.meta.env?.FACULTY_EMAIL || 'faculty@college.edu',
    name: process.env.FACULTY_NAME || import.meta.env?.FACULTY_NAME || 'Prof. Ananya Sharma',
    password: process.env.FACULTY_PASSWORD || import.meta.env?.FACULTY_PASSWORD || 'faculty123',
  };
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(pin, salt, 32);
  const stored = Buffer.from(keyHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signSessionId(sessionId: string): string {
  const sig = crypto.createHmac('sha256', getSecret()).update(sessionId).digest('hex');
  return `${sessionId}.${sig}`;
}

function verifySignedToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [sessionId, sig] = parts;
  if (!sessionId || !sig) return null;
  const expected = crypto.createHmac('sha256', getSecret()).update(sessionId).digest('hex');
  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expBuf.length) return null;
  return crypto.timingSafeEqual(sigBuf, expBuf) ? sessionId : null;
}

export interface ActiveSession {
  sessionId: string;
  role: 'student' | 'faculty';
  studentId?: number;
  anonymousUsername?: string;
  facultyName?: string;
}

export async function createAuthSession(
  cookies: AstroCookies,
  payload: { role: 'student'; studentId: number } | { role: 'faculty'; facultyName: string }
): Promise<void> {
  await ensureDbSchema();
  const id = crypto.randomBytes(24).toString('hex');
  const expiresAt = Date.now() + SESSION_TTL_MS;

  await db.insert(authSessions).values({
    id,
    role: payload.role,
    studentId: payload.role === 'student' ? payload.studentId : null,
    facultyName: payload.role === 'faculty' ? payload.facultyName : null,
    expiresAt,
  });

  cookies.set(SESSION_COOKIE_NAME, signSessionId(id), {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function getActiveSession(cookies: AstroCookies): Promise<ActiveSession | null> {
  await ensureDbSchema();
  const raw = cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  const sessionId = verifySignedToken(raw);
  if (!sessionId) return null;

  const rows = await db
    .select()
    .from(authSessions)
    .where(eq(authSessions.id, sessionId))
    .limit(1);

  const session = rows[0];
  if (!session || session.expiresAt < Date.now()) {
    if (session) {
      await db.delete(authSessions).where(eq(authSessions.id, sessionId));
    }
    return null;
  }

  if (session.role === 'student' && session.studentId) {
    const studentRows = await db
      .select({
        id: students.id,
        anonymousUsername: students.anonymousUsername,
      })
      .from(students)
      .where(eq(students.id, session.studentId))
      .limit(1);

    const student = studentRows[0];
    if (!student) return null;

    return {
      sessionId: session.id,
      role: 'student',
      studentId: student.id,
      anonymousUsername: student.anonymousUsername,
    };
  }

  if (session.role === 'faculty') {
    return {
      sessionId: session.id,
      role: 'faculty',
      facultyName: session.facultyName ?? 'Faculty Member',
    };
  }

  return null;
}

export async function destroyAuthSession(cookies: AstroCookies): Promise<void> {
  const raw = cookies.get(SESSION_COOKIE_NAME)?.value;
  if (raw) {
    const sessionId = verifySignedToken(raw);
    if (sessionId) {
      await ensureDbSchema();
      await db.delete(authSessions).where(eq(authSessions.id, sessionId));
    }
  }
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

