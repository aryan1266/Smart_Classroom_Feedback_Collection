import type { APIRoute } from 'astro';
import { createAuthSession, getFacultyCredentials } from '../../../lib/auth';

export const POST: APIRoute = async ({ request, cookies }) => {
  const body = await request.json().catch(() => ({}));
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');

  const creds = getFacultyCredentials();

  if (email !== creds.email.toLowerCase() || password !== creds.password) {
    return new Response(
      JSON.stringify({ error: 'Invalid faculty email or password.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  await createAuthSession(cookies, { role: 'faculty', facultyName: creds.name });

  return new Response(JSON.stringify({ ok: true, facultyName: creds.name }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

