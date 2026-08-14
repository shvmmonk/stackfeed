# StackFeed ⚡

A TikTok-for-tech-news feed: hackathons, tech news, and CS/engineering events
in one vertically scrollable, card-based feed. Dark-mode-first, built for
engineers who want signal, fast, on the go.

## Stack

- **Frontend:** Next.js (App Router) + Tailwind CSS v4 + React 19
- **Backend/DB:** Supabase (Postgres + Auth)
- **Scraping:** Node fetch + Cheerio (GitHub Trending), free JSON API (Hacker News)
- **Hosting:** Vercel + Vercel Cron
- **Optional:** Upstash/Redis for hot-feed caching

## Quick start (demo mode, no Supabase needed)

The app runs fully in **demo mode** when Supabase env vars are absent:

- Feed + bookmarks persist to local JSON files in `.data/`
- Auth is simulated (any email/password works)
- Demo hackathon/event cards auto-seed on first load

```bash
npm install
npm run dev            # http://localhost:3000
npm run ingest         # pull Hacker News + GitHub Trending + seed
```

## Live deployment (current)

- **URL:** https://stackfeed-app.vercel.app (Vercel, project `stackfeed`, GitHub repo `shvmmonk/stackfeed`)
- **Git auto-deploy:** repo connected → push on `main` auto-deploys to production
- **CRON_SECRET:** set in Vercel (production/preview/development) **and** as a GitHub repo secret (same value) — protects `/api/cron/ingest` and powers the hourly workflow
- **Scheduling:** Vercel daily cron `0 6 * * *` + GitHub Actions hourly refresh (`.github/workflows/ingest-hourly.yml`); `STACKFE_URL` repo secret = deployed URL
- **Demo mode** (no Supabase yet): feed auto-seeds 23 curated cards per fresh instance; durable storage + real auth come with Supabase (below)

## Pointing it at Supabase (production)

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor.
3. Copy `.env.example` → `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only, bypasses RLS for ingestion)
4. Deploy to Vercel, add the same env vars plus a `CRON_SECRET`, and enable
   Cron Jobs (`vercel.json` is preconfigured).

## Ingestion

| Source          | How                          | Cadence                 |
| --------------- | ---------------------------- | ----------------------- |
| Hacker News     | Official free JSON API       | Hourly                  |
| GitHub Trending | Cheerio scrape, cached to DB | Hourly                  |
| MLH + Devpost   | JSON APIs (real listings)    | Daily                   |
| Unstop          | Stub (needs Playwright)      | —                       |
| Hackathons/events seed | Demo data until real scrapers cover them | Daily |

### Cron scheduling (Vercel)

- **Vercel free (Hobby)** allows only **1 cron job per day**. `vercel.json`
  ships with a single daily job → `/api/cron/ingest`, which runs every source.
- **Hourly freshness on Hobby:** use the included GitHub Actions workflow
  (`.github/workflows/ingest-hourly.yml`) — set `CRON_SECRET` and `STACKFE_URL`
  as repo secrets, and it calls `/api/cron/ingest` every hour for free.
- **Upgrade to Pro** to unlock hourly Vercel Crons directly (set `CRON_SECRET`
  in the dashboard; Vercel Cron sends it automatically).

Other cron routes (`/api/cron/hackernews`, `.../hackathons`, `.../digest`, …)
still exist as manual trigger endpoints.

- Dedup is handled by a unique `source_url` per item (e.g. `hn:123`, `github:owner/repo`, `devpost:29541`).
- Run locally: `npm run ingest [hackernews|github-trending|hackathons|seed ...]`.

## MVP scope → status

- [x] DB schema (`items`, `bookmarks`, RLS, FTS search)
- [x] Ingestion: Hacker News + GitHub Trending + demo seed
- [x] Feed UI: compact/expanded cards, type tags, source chips, deadline badges
- [x] Filter tabs (All / Hackathons / News / Events) + search
- [x] Infinite scroll
- [x] Auth + bookmarking (Supabase cookie auth; demo fallback)
- [ ] Devpost / Unstop / MLH scrapers (next)
- [ ] "For you" personalization (v2)
- [ ] Daily/weekly digest email (v2)
- [ ] Upstash/Redis hot-feed cache

## Notes

- Route handlers and the feed page are `force-dynamic` so fresh data shows immediately.
- Bookmark writes are verified server-side via Supabase session cookies.
- `maxDuration = 60` on cron routes — upgrade the Vercel plan if you hit the
  Hobby-tier 10s limit on longer scrapes.