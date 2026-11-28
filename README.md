# ClassVoice — Smart Classroom Feedback Prototype

An ideation-phase working prototype built from the Design Thinking analysis in [Classroom Feedback collection Plateform.md](./Classroom%20Feedback%20collection%20Plateform.md).

## Key Prototype Features
- **ERP-Verified Anonymity**: Students sign in using their college **ERP ID** for first-time setup and receive an auto-generated, **non-customizable anonymous username** (e.g., `QuietFalcon-482`). Faculty and feedback records never expose or store ERP IDs.
- **30-Second Micro-Feedback**: 3 quick-tap ratings, multi-select tags, optional short suggestion, plus a 3-step first-time orientation modal.
- **Offline-Resilient Submission**: Saves feedback locally if campus Wi-Fi drops and syncs automatically when reconnected.
- **Simple Faculty Dashboard**: Create feedback sessions, project QR codes/join codes, view aggregated ratings & common themes, export CSVs, and post visible status updates.
- **Action Tracker ("You Said, We Did")**: Shows `Received`, `In Progress`, and `Resolved` updates to build student trust.

## Tech Stack
- **Framework**: Astro (SSR mode with `@astrojs/vercel`)
- **Database**: SQLite / Turso libSQL + Drizzle ORM (`@libsql/client`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Auth**: HTTP-only HMAC-signed cookie sessions + `.env` faculty credentials
- **Interactivity**: Alpine.js (`@astrojs/alpinejs`) + Vanilla JS

## Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:4321`. Demo data and SQLite tables initialize automatically on first request.

### Ideation Demo Accounts
- **Student (1st-time ERP Login)**: `ERP2026001` or `ERP2026002` (or any new alphanumeric ERP ID)
- **Student (Returning)**: `ERP2026003` (Passcode: `1234`)
- **Faculty Dashboard** (`/faculty/login`): `faculty@college.edu` / `faculty123` (configured in `.env`)

## Deploying to Vercel
1. Push this repository to GitHub (configured with `@astrojs/vercel` in `astro.config.mjs`).
2. Import the repository in **Vercel -> Add New -> Project** (Framework Preset: **Astro**, Build Command: `npm run build`).
3. Optional Environment Variables in Vercel Project Settings:
   - `FACULTY_EMAIL`, `FACULTY_NAME`, `FACULTY_PASSWORD`, `SESSION_SECRET` (defaults work for quick demo).
   - For **persistent** database storage across serverless cold starts, create a free [Turso](https://turso.tech/) database and add:
     - `DATABASE_URL=libsql://<your-db>.turso.io`
     - `TURSO_AUTH_TOKEN=<your-token>`
   - Without `DATABASE_URL`, Vercel falls back to `/tmp/feedback.db` (works for quick demo, resets on cold starts).
