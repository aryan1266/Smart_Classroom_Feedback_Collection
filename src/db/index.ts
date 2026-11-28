import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const envDbUrl = process.env.DATABASE_URL || import.meta.env?.DATABASE_URL;
const envAuthToken =
  process.env.DATABASE_AUTH_TOKEN ||
  process.env.TURSO_AUTH_TOKEN ||
  import.meta.env?.DATABASE_AUTH_TOKEN ||
  import.meta.env?.TURSO_AUTH_TOKEN;

const dbUrl = envDbUrl ?? (isVercel ? 'file:/tmp/feedback.db' : 'file:./data/feedback.db');

if (dbUrl.startsWith('file:')) {
  const filePath = dbUrl.replace(/^file:/, '');
  const dir = path.dirname(filePath);
  if (dir && dir !== '.') {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export const client = createClient({
  url: dbUrl,
  ...(envAuthToken ? { authToken: envAuthToken } : {}),
});
export const db = drizzle(client, { schema });

let initialized = false;

export async function ensureDbSchema(): Promise<void> {
  if (initialized) return;

  await client.executeMultiple(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      erp_id TEXT NOT NULL UNIQUE,
      anonymous_username TEXT NOT NULL UNIQUE,
      pin_hash TEXT,
      is_claimed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      faculty_name TEXT,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_code TEXT NOT NULL,
      course_title TEXT NOT NULL,
      topic TEXT NOT NULL,
      faculty_name TEXT NOT NULL,
      join_code TEXT NOT NULL UNIQUE,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feedback_session_id INTEGER NOT NULL REFERENCES feedback_sessions(id) ON DELETE CASCADE,
      anonymous_username TEXT NOT NULL,
      clarity_rating INTEGER NOT NULL,
      pace_rating INTEGER NOT NULL,
      engagement_rating INTEGER NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS action_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feedback_session_id INTEGER NOT NULL REFERENCES feedback_sessions(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      faculty_note TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  initialized = true;
}
