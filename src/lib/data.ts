import { supabaseAdmin, hasSupabaseAdmin } from "./supabase-admin";
import {
  localGetItems,
  localUpsertItems,
  localGetBookmarks,
  localAddBookmark,
  localRemoveBookmark,
} from "./local-store";
import { seedHackathonsAndEvents } from "./ingest/seed";
import { buildSearchQuery } from "./search-synonyms";
import type { FeedItem, ItemTypeFilter, ItemsResult } from "./types";

const PAGE_SIZE = 20;

function mapRow(row: Record<string, unknown>): FeedItem {
  return {
    id: String(row.id),
    type: row.type as FeedItem["type"],
    title: String(row.title),
    summary: String(row.summary ?? ""),
    source: String(row.source),
    url: String(row.url),
    source_url: row.source_url ? String(row.source_url) : null,
    date: row.date ? new Date(row.date as string).toISOString() : null,
    deadline: row.deadline ? new Date(row.deadline as string).toISOString() : null,
    location: row.location ? String(row.location) : null,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    image_url: row.image_url ? String(row.image_url) : null,
    details: (row.details as FeedItem["details"]) ?? null,
    published_at: row.published_at ? new Date(row.published_at as string).toISOString() : null,
    created_at: new Date(row.created_at as string).toISOString(),
  };
}

export async function getItems(opts: {
  type?: ItemTypeFilter;
  query?: string;
  source?: string;
  sort?: "latest" | "deadline";
  interests?: string[];
  cursor?: string | null;
  limit?: number;
}): Promise<ItemsResult> {
  const type = opts.type ?? "all";
  const query = opts.query?.trim() || undefined;
  const limit = Math.min(opts.limit ?? PAGE_SIZE, 50);

  if (!hasSupabaseAdmin()) {
    const first = await localGetItems({
      type,
      query,
      source: opts.source,
      sort: opts.sort,
      interests: opts.interests,
      cursor: opts.cursor ?? null,
      limit,
    });
    // First run convenience: seed demo hackathons/events so the feed isn't empty.
    if (first.total === 0 && !query && !opts.source && !opts.cursor) {
      await localUpsertItems(seedHackathonsAndEvents());
      return localGetItems({
        type,
        query,
        source: opts.source,
        sort: opts.sort,
        interests: opts.interests,
        cursor: opts.cursor ?? null,
        limit,
      });
    }
    return first;
  }

  let q = supabaseAdmin!.from("items").select("*", { count: "exact" });
  if (type !== "all") q = q.eq("type", type);
  if (query) {
    // OR-matching over expanded related keywords (e.g. "gpt" → ai|llm|openai…).
    q = q.textSearch("search", buildSearchQuery(query), { type: "websearch" });
  }
  if (opts.source) q = q.ilike("source", `%${opts.source}%`);

  const offset = opts.cursor ? Number(opts.cursor) : 0;
  if (opts.sort === "deadline") {
    q = q.order("deadline", { ascending: true, nullsFirst: false }).range(offset, offset + limit - 1);
  } else {
    q = q.order("created_at", { ascending: false }).range(offset, offset + limit - 1);
  }

  const { data, error, count } = await q;
  if (error) {
    console.error("[getItems] supabase error:", error.message);
    return { items: [], nextCursor: null, total: 0 };
  }

  const items = (data ?? []).map(mapRow);
  const next = offset + items.length < (count ?? 0) ? String(offset + items.length) : null;
  return { items, nextCursor: next, total: count ?? items.length };
}

// Ingestion writes with the service-role client (bypasses RLS).
export async function upsertItems(items: FeedItem[]): Promise<{ upserted: number }> {
  if (!items.length) return { upserted: 0 };
  if (!hasSupabaseAdmin()) {
    return localUpsertItems(items);
  }

  const rows = items.map((i) => ({
    type: i.type,
    title: i.title,
    summary: i.summary ?? "",
    source: i.source,
    url: i.url,
    source_url: i.source_url ?? i.url,
    date: i.date ?? null,
    deadline: i.deadline ?? null,
    location: i.location ?? null,
    tags: i.tags ?? [],
    image_url: i.image_url ?? null,
    details: i.details ?? {},
    published_at: i.published_at ?? null,
  }));

  const { error } = await supabaseAdmin!
    .from("items")
    .upsert(rows, { onConflict: "source_url" });

  if (error) {
    console.error("[upsertItems] supabase error:", error.message);
    return { upserted: 0 };
  }
  return { upserted: rows.length };
}

// Bookmarks ------------------------------------------------------------

export async function getSavedItemIds(userId: string | null | undefined): Promise<string[]> {
  if (!userId) return [];
  if (!hasSupabaseAdmin()) return localGetBookmarks(userId);

  const { data, error } = await supabaseAdmin!
    .from("bookmarks")
    .select("item_id")
    .eq("user_id", userId);
  if (error) return [];
  return (data ?? []).map((r) => String(r.item_id));
}

export async function addBookmark(userId: string, itemId: string): Promise<boolean> {
  if (!hasSupabaseAdmin()) {
    await localAddBookmark(userId, itemId);
    return true;
  }
  const { error } = await supabaseAdmin!
    .from("bookmarks")
    .insert({ user_id: userId, item_id: itemId });
  return !error;
}

export async function removeBookmark(userId: string, itemId: string): Promise<boolean> {
  if (!hasSupabaseAdmin()) {
    await localRemoveBookmark(userId, itemId);
    return true;
  }
  const { error } = await supabaseAdmin!
    .from("bookmarks")
    .delete()
    .eq("user_id", userId)
    .eq("item_id", itemId);
  return !error;
}