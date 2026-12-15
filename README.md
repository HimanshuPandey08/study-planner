# Study Planner

A multi-user study planning web application built with **Next.js (App Router)**, **JavaScript**, **Tailwind CSS**, **Neon PostgreSQL**, **Prisma ORM 7**, and **Better Auth**.

## Key Features

- **Authentication & Multi-User Accounts**: Registration (username + email), dual username/email sign-in, session management, password changes, and account deletion with strict per-user data isolation.
- **Dashboard**: Overview metrics, daily study progress bar, today's tasks, streak summary, weekly activity chart, upcoming study tasks, and upcoming calendar events.
- **Study Planner**: Interactive Day, Week, and Month views with task scheduling/rescheduling, rest-day indicators, and task/event search and filtering.
- **Calendar Events & Important Dates**: Separate event system supporting 7 categories (`Exam`, `Assignment Deadline`, `Project Deadline`, `College Event`, `Personal`, `Meeting`, `Other`), all-day or timed schedules, multi-day date spans, completion toggles, and deadline overdue tracking without affecting study streaks.
- **Subjects, Goals, Streaks & Analytics**: Custom subjects, configurable daily task targets with historical snapshot preservation, prospective rest periods, 12-month GitHub-style activity heatmap, and weekly/monthly/subject analytics.
- **UI & Reliability**: Light, Dark, and System themes, branded speeder loading states, animated 404 page, error boundaries, and controlled database-unavailable recovery.

## Technology Stack

- **Framework**: Next.js 16.5.1 (App Router) & React 19.3.1 (JavaScript)
- **Styling & Icons**: Tailwind CSS 4.3.3 & Lucide React 1.91.0
- **Database**: Neon PostgreSQL via `@prisma/adapter-neon` & `@neondatabase/serverless`
- **ORM**: Prisma 7.10.1 (`prisma/schema.prisma` + `prisma.config.ts`)
- **Authentication**: Better Auth 1.7.30

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and fill in your credentials (never commit `.env`):

   ```bash
   cp .env.example .env
   ```

   | Variable | Purpose |
   |---|---|
   | `DATABASE_URL` | Neon pooled connection string used at runtime by `src/lib/prisma.js` via `@prisma/adapter-neon`. |
   | `DIRECT_URL` | Neon direct (unpooled) connection string used by `prisma.config.ts` for Prisma Migrate CLI operations. |
   | `BETTER_AUTH_SECRET` | Random secret (at least 32 characters) used by Better Auth to sign cookies and sessions. |
   | `BETTER_AUTH_URL` | Base URL of your app (`http://localhost:3000` locally, or your production HTTPS URL on Vercel). |

3. **Generate Prisma Client & apply database migrations**

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

   For creating new migrations during local development:

   ```bash
   npx prisma migrate dev
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Available Scripts & Tests

- `npm run dev` — Start the Next.js development server.
- `npm run lint` — Run ESLint checks.
- `npm test` — Run Node built-in unit tests (`tests/unit/*.test.mjs`).
- `npm run test:integration` — Run live HTTP + Neon integration tests (`tests/integration/*.test.mjs`; requires a running app server at `http://localhost:3000` and `.env`).
- `npm run build` — Runs `prisma generate && next build` for production.
- `npm start` — Start the production Next.js server.

## Vercel Deployment Checklist

1. **Environment Variables**: Configure `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` in your Vercel Project Settings (Production and Preview).
2. **Production Database Migrations**: Apply pending migrations against your production Neon database using `DIRECT_URL` **before** promoting a deployment:

   ```bash
   npx prisma migrate deploy
   ```

   Do **not** run destructive reset commands (`prisma migrate reset`) against production.
3. **Build Command**: `npm run build` automatically runs `prisma generate && next build`.
4. **Known Serverless Limitation**: Better Auth's `rateLimit` configuration in `src/lib/auth.js` uses `storage: "memory"`, which enforces limits per warm serverless instance rather than globally across concurrent Vercel workers. For strict multi-instance rate limiting, configure shared Redis/database rate-limit storage.
