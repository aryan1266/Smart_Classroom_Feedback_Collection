import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { students } from '../db/schema';

const ADJECTIVES = [
  'Quiet',
  'Bright',
  'Calm',
  'Steady',
  'Clear',
  'Kind',
  'Swift',
  'Gentle',
  'Curious',
  'Focused',
  'Honest',
  'Bold',
  'Silent',
  'Wise',
  'Crisp',
  'Warm',
];

const NOUNS = [
  'Falcon',
  'Cedar',
  'River',
  'Lantern',
  'Sparrow',
  'Compass',
  'Horizon',
  'Maple',
  'Pebble',
  'Beacon',
  'Owl',
  'Summit',
  'Brook',
  'Harbor',
  'Pine',
  'Starling',
];

export function buildRandomAlias(): string {
  const adj = ADJECTIVES[crypto.randomInt(ADJECTIVES.length)];
  const noun = NOUNS[crypto.randomInt(NOUNS.length)];
  const num = crypto.randomInt(100, 999);
  return `${adj}${noun}-${num}`;
}

export async function generateUniqueAlias(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const candidate = buildRandomAlias();
    const existing = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.anonymousUsername, candidate))
      .limit(1);
    if (existing.length === 0) {
      return candidate;
    }
  }
  return `Student-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

