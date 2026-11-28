import type { APIRoute } from 'astro';
import { destroyAuthSession } from '../../../lib/auth';

export const POST: APIRoute = async ({ cookies, redirect }) => {
  await destroyAuthSession(cookies);
  return redirect('/');
};

export const GET: APIRoute = async ({ cookies, redirect }) => {
  await destroyAuthSession(cookies);
  return redirect('/');
};

