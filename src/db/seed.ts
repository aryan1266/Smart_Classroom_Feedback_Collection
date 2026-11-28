import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { count } from 'drizzle-orm';
import { db, ensureDbSchema } from './index';
import { actionUpdates, feedbackEntries, feedbackSessions, students } from './schema';
import { hashPin } from '../lib/auth';

let seededThisProcess = false;

export async function ensureSeedData(): Promise<void> {
  if (seededThisProcess) return;
  await ensureDbSchema();

  const existingSessions = await db.select({ total: count() }).from(feedbackSessions);
  if ((existingSessions[0]?.total ?? 0) > 0) {
    seededThisProcess = true;
    return;
  }

  const now = new Date().toISOString();

  // Pre-provisioned college ERP IDs:
  // - ERP2026001 & ERP2026002 are UNCLAIMED so presenters can demonstrate 1st-time ERP login & alias assignment!
  // - ERP2026003 is already claimed for returning login demo (PIN: 1234).
  await db
    .insert(students)
    .values([
      {
        erpId: 'ERP2026001',
        anonymousUsername: 'QuietFalcon-482',
        pinHash: null,
        isClaimed: false,
        createdAt: now,
      },
      {
        erpId: 'ERP2026002',
        anonymousUsername: 'BrightCedar-193',
        pinHash: null,
        isClaimed: false,
        createdAt: now,
      },
      {
        erpId: 'ERP2026003',
        anonymousUsername: 'CalmRiver-204',
        pinHash: hashPin('1234'),
        isClaimed: true,
        createdAt: now,
      },
    ])
    .onConflictDoNothing();

  const insertedSessions = await db
    .insert(feedbackSessions)
    .values([
      {
        courseCode: 'CS301',
        courseTitle: 'Operating Systems',
        topic: 'CPU Scheduling & Deadlocks',
        facultyName: 'Prof. Ananya Sharma',
        joinCode: 'CS301A',
        isActive: true,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
      },
      {
        courseCode: 'CS304',
        courseTitle: 'Database Management Systems',
        topic: 'Normalization & B+ Trees',
        facultyName: 'Prof. Ananya Sharma',
        joinCode: 'CS304B',
        isActive: true,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      },
    ])
    .onConflictDoNothing()
    .returning();

  const osSession = insertedSessions[0];
  const dbmsSession = insertedSessions[1];

  if (osSession) {
    await db.insert(feedbackEntries).values([
      {
        feedbackSessionId: osSession.id,
        anonymousUsername: 'CalmRiver-204',
        clarityRating: 4,
        paceRating: 2,
        engagementRating: 4,
        tags: JSON.stringify(['Pace too fast', 'Need more examples', 'Clear explanation']),
        comment:
          'The Banker’s algorithm concept was clear, but the matrix walkthrough went very fast. One more worked example would help.',
        createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      },
      {
        feedbackSessionId: osSession.id,
        anonymousUsername: 'SteadyOwl-715',
        clarityRating: 5,
        paceRating: 3,
        engagementRating: 5,
        tags: JSON.stringify(['Great examples', 'Doubts cleared']),
        comment: 'Loved the real-world analogy for semaphore deadlocks!',
        createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
      },
      {
        feedbackSessionId: osSession.id,
        anonymousUsername: 'MapleBeacon-319',
        clarityRating: 3,
        paceRating: 2,
        engagementRating: 4,
        tags: JSON.stringify(['Audio / board unclear', 'Pace too fast']),
        comment: 'Back-row visibility on the whiteboard diagram was tough when font got small.',
        createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      },
    ]);

    await db.insert(actionUpdates).values([
      {
        feedbackSessionId: osSession.id,
        title: 'Add 10-min worked example for Banker’s Algorithm',
        status: 'in_progress',
        facultyNote:
          'Noted! We will start tomorrow’s lecture with a slower step-by-step deadlock matrix example and upload slides beforehand.',
        updatedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      },
      {
        feedbackSessionId: osSession.id,
        title: 'Switch diagrams to projected high-contrast slides',
        status: 'resolved',
        facultyNote:
          'Checked room projector calibration and switched state-transition diagrams to larger slide fonts for back rows.',
        updatedAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      },
    ]);
  }

  if (dbmsSession) {
    await db.insert(feedbackEntries).values([
      {
        feedbackSessionId: dbmsSession.id,
        anonymousUsername: 'KindSparrow-608',
        clarityRating: 5,
        paceRating: 4,
        engagementRating: 5,
        tags: JSON.stringify(['Clear explanation', 'Interactive session']),
        comment: 'BCNF decomposition steps were super easy to follow.',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
      },
    ]);

    await db.insert(actionUpdates).values([
      {
        feedbackSessionId: dbmsSession.id,
        title: 'Share B+ Tree practice worksheet',
        status: 'received',
        facultyNote: 'Received! Preparing 5 practice insertion/deletion problems for the lab session.',
        updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
      },
    ]);
  }

  seededThisProcess = true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  ensureSeedData()
    .then(() => {
      console.log('Database schema ensured and demo data seeded.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

