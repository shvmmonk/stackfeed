-- Reliable full-text search used by the app (see data.ts).
-- PostgREST's `wfts` (websearch) operator drops OR (`|`) clauses, so we do the
-- websearch parsing in SQL where websearch_to_tsquery supports OR/AND/exclusion.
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