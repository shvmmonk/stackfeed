-- The original dedup index was PARTIAL (WHERE source_url is not null).
-- PostgREST's ON CONFLICT (source_url) cannot target a partial index, which
-- made every upsert fail. A plain unique index still allows multiple NULLs
-- (Postgres treats NULLs as distinct), so it is safe here.
drop index if exists items_source_url_key;
create unique index items_source_url_key on public.items (source_url);