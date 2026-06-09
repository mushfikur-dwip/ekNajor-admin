# ekNojor Admin

This folder contains the Next.js fullstack MVP foundation for ekNojor.

## Current scope

- Admin overview
- Review queue UI
- Sources UI
- PostgreSQL-backed Prisma schema and queries
- Cookie-based admin session protection
- Protected admin APIs
- RSS ingestion job endpoint
- Provider-swappable server-side AI summarization utility

## Run locally

```bash
npm install
npm run prisma:generate
npm run db:push
npm run db:seed
npm run dev
```

Then open:

- Admin overview: `http://localhost:3000/admin`
- Review queue: `http://localhost:3000/admin/queue`
- Sources: `http://localhost:3000/admin/sources`

## Environment

Copy `.env.example` to `.env` and set real values before running DB/API work.

Seeded admin login:

- Email: `admin@eknojor.com`
- Password: `admin123456`

Change this password before production.

## Ingestion

Trigger ingestion locally after login or with the cron secret:

```bash
curl -X POST http://localhost:3000/api/jobs/ingest \
  -H "Authorization: Bearer $CRON_SECRET"
```

The job fetches enabled RSS sources, skips duplicate article URLs, calls the configured AI provider server-side, and creates `pending` summaries only.

## AI provider

Use OpenRouter for testing:

```env
AI_PROVIDER="openrouter"
OPENROUTER_API_KEY="sk-or-..."
OPENROUTER_MODEL="openrouter/free"
```

Switch to OpenAI later by changing env only:

```env
AI_PROVIDER="openai"
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-4o-mini"
```

Anthropic remains supported as an optional fallback with `AI_PROVIDER="anthropic"`.

## Next implementation steps

1. Add automated tests for auth, ingestion, and publish flow.
2. Add production hosting config for Vercel/Railway.
3. Add reader pagination and search.
4. Add ingestion logs persisted in the database.

## Deployment checklist

- Set `DATABASE_URL`, `AUTH_SECRET`, `CRON_SECRET`, and the selected AI provider key.
- Set `AI_PROVIDER` to `openrouter` for testing or `openai` for production.
- For OpenRouter, set `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_SITE_URL`, and `OPENROUTER_APP_NAME`.
- For OpenAI, set `OPENAI_API_KEY` and `OPENAI_MODEL`.
- Run `npm run db:push` against the production database.
- Run `ADMIN_DEFAULT_PASSWORD="a-strong-password" npm run db:seed` once.
- Login and immediately change the admin password from the overview page.
- Keep `/api/jobs/ingest` protected with `CRON_SECRET` when called by a scheduler.
