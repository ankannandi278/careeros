# CareerOS — AI Career Intelligence Platform

A full-stack career assistant: resume analysis, job matching, skill-gap analysis, an AI-generated
roadmap, GitHub portfolio analysis, project recommendations, AI mock interviews, a career
readiness score, and a contextual "Ask CareerOS" assistant.

## Stack

- **Frontend:** Next.js 15 (App Router), TypeScript (strict), Tailwind CSS, shadcn-style components, Recharts
- **Backend:** Next.js Route Handlers, MongoDB via Mongoose, JWT (httpOnly cookie) auth
- **AI:** OpenAI API, structured JSON responses for every feature
- **Integrations:** GitHub REST API, PDF/DOCX text extraction (pdf-parse, mammoth)

## Getting started

```bash
npm install
cp .env.example .env.local
# fill in MONGODB_URI, JWT_SECRET, OPENAI_API_KEY at minimum
npm run dev
```

Open https://careeros-ka.vercel.app

### Required environment variables

See `.env.example` for the full list. At minimum you need:

- `MONGODB_URI` — a MongoDB Atlas (or local) connection string
- `JWT_SECRET` — any long random string
- `OPENAI_API_KEY` — server-side only, never exposed to the client

`GITHUB_TOKEN` is optional but recommended — without it the GitHub Analyzer is limited to 60
unauthenticated requests/hour from your server's IP.

### Seeding demo data

To populate a demo account (`demo@careeros.app` / `demo1234`) with realistic sample data across
every feature, for exploring the app without connecting real accounts:

```bash
npm run seed:demo
```

## Project structure

```
src/
  app/
    (marketing)/          — landing page lives at app/page.tsx
    (auth)/login, signup, forgot-password
    (dashboard)/           — protected route group; layout.tsx fetches the session server-side
      dashboard/ resume-analyzer/ job-match/ skill-gap/ roadmap/
      github-analyzer/ project-lab/ mock-interview/ career-score/
      ask-careeros/ profile/ settings/
    api/
      auth/ resume/ job-match/ skill-gap/ roadmap/ github/
      project-lab/ interview/ career-score/ chat/ profile/ settings/
  components/
    ui/          — shadcn-style primitives (Button, Card, Progress, Badge, Input, Label, Avatar)
    layout/       — Sidebar, Topbar, DashboardShell
    dashboard/    — ScoreRing, MetricCard
  lib/
    db.ts         — Mongoose connection singleton
    auth.ts       — JWT + bcrypt helpers, session cookie config
    openai.ts     — every AI prompt/service function, all forced to strict JSON
    github.ts     — real GitHub REST API client (no fabricated stats)
    resume-parser.ts — PDF/DOCX text extraction
    career-score.ts  — weighted Career Readiness Score engine
    api-utils.ts  — session guard, in-memory rate limiter, response helpers
  models/         — all 15 Mongoose schemas
  middleware.ts   — protects dashboard routes, redirects logged-in users away from auth pages
scripts/
  seed-demo.ts    — demo account + realistic sample data across every feature
```

## Design notes

- **No fabrication.** Every AI prompt in `lib/openai.ts` is explicitly instructed to work only
  from data actually provided — the resume text, the real GitHub stats, the profile skills — and
  to separate existing facts from suggested additions. The "Why Am I Not Getting Shortlisted?"
  feature explicitly returns a disclaimer that its output is a hypothesis, not a guarantee.
- **Career Readiness Score** (`lib/career-score.ts`) implements the exact weighting from the
  spec — Skills 25%, Projects 20%, Resume 20%, GitHub 15%, Interview 10%, Job Match 10% — and
  stores a new document on every recompute so the dashboard can chart progress over time.
- **Rate limiting** on AI endpoints is a simple in-memory token bucket per user
  (`checkRateLimit` in `lib/api-utils.ts`). This is fine for a single server instance or demo
  deploy; swap it for Redis/Upstash before running multiple instances behind a load balancer.
- **Auth** uses bcrypt-hashed passwords and a JWT stored in an httpOnly, sameSite=lax cookie.
  Middleware protects all dashboard routes and redirects authenticated users away from
  `/login`/`/signup`.

## Known gaps / next steps

- Password reset emails are not wired to a real provider — `forgot-password` currently logs the
  reset link to the server console in development. Wire up Resend/SendGrid/SES in
  `src/app/api/auth/forgot-password/route.ts`.
- No automated tests yet.
- The in-memory rate limiter resets on server restart and doesn't share state across instances.
- Demo mode is a real seeded account rather than a stateless "read-only preview" — good enough
  for exploration, but if you want strict data isolation for a public demo, consider blocking
  mutations for `isDemo` users at the API layer.

## Deployment

- **Frontend:** Vercel (this is a standard Next.js app — no special config beyond env vars)
- **Database:** MongoDB Atlas
- **AI:** OpenAI API key set as a Vercel environment variable (server-side only)

No separate backend service is required — everything runs through Next.js Route Handlers.
