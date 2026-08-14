-- ============================================================
-- StackFeed schema
-- Run against your Supabase SQL editor, or `psql "$DATABASE_URL" -f supabase/schema.sql`
-- ============================================================

create extension if not exists "pgcrypto";

-- Core content table: every card in the feed.
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('hackathon', 'news', 'event')),
  title text not null,
  summary text not null default '',
  source text not null,
  url text not null,
  source_url text,                 -- canonical url used for dedup across sources
  date timestamptz,                -- event / hackathon start date
  deadline timestamptz,            -- submission deadline for hackathons
  location text,
  tags text[] not null default '{}',
  image_url text,
  details jsonb not null default '{}',  -- extra structured fields (prize, prize_currency, etc.)
  published_at timestamptz,        -- when the source published it
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Dedup: same event scraped from multiple sources collapses to one row.
-- NOTE: must be a NON-partial unique index — PostgREST's ON CONFLICT
-- (source_url) cannot target a partial index, so upserts silently failed.
-- A plain unique index still allows multiple NULLs (Postgres treats them as distinct).
create unique index if not exists items_source_url_key on public.items (source_url);

create index if not exists items_type_idx on public.items (type);
create index if not exists items_deadline_idx on public.items (deadline);
create index if not exists items_published_at_idx on public.items (published_at desc);
create index if not exists items_created_at_idx on public.items (created_at desc);

-- Search vector for fast text search (title + summary).
alter table public.items add column if not exists search tsvector;

create or replace function public.items_search_trigger() returns trigger as $$
begin
  new.search :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.summary, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(array_to_string(new.tags, ' '), '')), 'C');
  return new;
end
$$ language plpgsql;

drop trigger if exists items_search_trg on public.items;
create trigger items_search_trg
  before insert or update on public.items
  for each row execute function public.items_search_trigger();

create index if not exists items_search_idx on public.items using gin (search);

-- Auto-update updated_at on writes.
create or replace function public.touch_updated_at() returns trigger as $$
begin
  new.updated_at := now();
  return new;
end
$$ language plpgsql;

drop trigger if exists items_updated_at_trg on public.items;
create trigger items_updated_at_trg
  before update on public.items
  for each row execute function public.touch_updated_at();

-- Bookmarks (requires Supabase auth.users).
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, item_id)
);

create index if not exists bookmarks_user_idx on public.bookmarks (user_id, created_at desc);

-- RLS ----------------------------------------------------------------
alter table public.items enable row level security;
alter table public.bookmarks enable row level security;

-- Feed items are public read.
create policy "items are public read"
  on public.items for select using (true);

-- Ingestion happens with the service role key (bypasses RLS), so no insert policy needed.

-- Bookmarks: users manage only their own.
create policy "bookmarks are select for owner"
  on public.bookmarks for select using (auth.uid() = user_id);

create policy "bookmarks are insert for owner"
  on public.bookmarks for insert with check (auth.uid() = user_id);

create policy "bookmarks are delete for owner"
  on public.bookmarks for delete using (auth.uid() = user_id);

-- Reliable full-text search used by the app (see data.ts).
-- PostgREST's `wfts` (websearch) operator drops OR clauses and the `|` pipe
-- is not honored by websearch_to_tsquery here, so the app passes an "OR"
-- joined query to this function instead.
create or replace function public.search_items(
  query_text text,
  page_limit int default 20,
  page_offset int default 0
)
returns table (
  id uuid,
  type text,
  title text,
  summary text,
  source text,
  url text,
  source_url text,
  date timestamptz,
  deadline timestamptz,
  location text,
  tags text[],
  image_url text,
  details jsonb,
  published_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  total bigint
)
language plpgsql stable
as $$
declare
  q tsquery := websearch_to_tsquery('english', query_text);
begin
  return query
  select
    it.id, it.type, it.title, it.summary, it.source, it.url, it.source_url,
    it.date, it.deadline, it.location, it.tags, it.image_url, it.details,
    it.published_at, it.created_at, it.updated_at,
    count(*) over ()::bigint as total
  from public.items it
  where it.search @@ q
  order by it.created_at desc
  limit page_limit offset page_offset;
end;
$$;