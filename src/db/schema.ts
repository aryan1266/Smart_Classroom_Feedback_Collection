import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const students = sqliteTable('students', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // ERP ID is strictly used for 1st-time verification & login; never exposed to faculty or feedback views.
  erpId: text('erp_id').notNull().unique(),
  // Non-customizable alias assigned on 1st login and shown across all platform activity.
  anonymousUsername: text('anonymous_username').notNull().unique(),
  pinHash: text('pin_hash'),
  isClaimed: integer('is_claimed', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const authSessions = sqliteTable('auth_sessions', {
  id: text('id').primaryKey(),
  role: text('role', { enum: ['student', 'faculty'] }).notNull(),
  studentId: integer('student_id').references(() => students.id, { onDelete: 'cascade' }),
  facultyName: text('faculty_name'),
  expiresAt: integer('expires_at').notNull(),
});

export const feedbackSessions = sqliteTable('feedback_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  courseCode: text('course_code').notNull(),
  courseTitle: text('course_title').notNull(),
  topic: text('topic').notNull(),
  facultyName: text('faculty_name').notNull(),
  joinCode: text('join_code').notNull().unique(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull(),
});

export const feedbackEntries = sqliteTable('feedback_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  feedbackSessionId: integer('feedback_session_id')
    .notNull()
    .references(() => feedbackSessions.id, { onDelete: 'cascade' }),
  // Stores only the non-customizable alias—never ERP ID.
  anonymousUsername: text('anonymous_username').notNull(),
  clarityRating: integer('clarity_rating').notNull(),
  paceRating: integer('pace_rating').notNull(),
  engagementRating: integer('engagement_rating').notNull(),
  tags: text('tags').notNull().default('[]'),
  comment: text('comment').notNull().default(''),
  createdAt: text('created_at').notNull(),
});

export const actionUpdates = sqliteTable('action_updates', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  feedbackSessionId: integer('feedback_session_id')
    .notNull()
    .references(() => feedbackSessions.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  status: text('status', { enum: ['received', 'in_progress', 'resolved'] }).notNull(),
  facultyNote: text('faculty_note').notNull(),
  updatedAt: text('updated_at').notNull(),
});

