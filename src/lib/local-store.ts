import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { FeedItem, ItemTypeFilter } from "./types";
import { expandQuery, matchesExpanded } from "./search-synonyms";

// Local JSON-file store used when Supabase is not configured (dev/demo mode).
// On Vercel the project dir is read-only, so writes go to /tmp (ephemeral but
// writable). Use Supabase for durable production storage.

const DATA_DIR =
  process.env.VERCEL === "1"
    ? path.join("/tmp", "stackfeed-data")
    : path.join(process.cwd(), ".data");
const ITEMS_FILE = path.join(DATA_DIR, "items.json");
const BOOKMARKS_FILE = path.join(DATA_DIR, "bookmarks.json");

interface BookmarkRow {
  id: string;
  user_id: string;
  item_id: string;
  created_at: string;
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf8");
}

function normalize(raw: unknown): FeedItem[] {
  if (!Array.isArray(raw)) return [];
  return raw as FeedItem[];
}

function matchSearch(item: FeedItem, q: string): boolean {
  const haystack = [
    item.title,
    item.summary,
    item.source,
    ...(item.tags ?? []),
    ...((item.details?.topics ?? []) as string[]),
  ]
    .join(" ")
    .toLowerCase();
  return matchesExpanded(haystack, expandQuery(q));
}

function tagOverlap(item: FeedItem, interestSet: Set<string>): number {
  const tags = (item.tags ?? []).map((t) => t.toLowerCase());
  return tags.reduce((n, t) => (interestSet.has(t) ? n + 1 : n), 0);
}

export async function localGetItems(opts: {
  type: ItemTypeFilter;
  query?: string;
  source?: string;
  sort?: "latest" | "deadline";
  interests?: string[];
  cursor?: string | null;
  limit?: number;
}): Promise<{ items: FeedItem[]; nextCursor: string | null; total: number }> {
  const limit = opts.limit ?? 20;
  let all = normalize(await readJson(ITEMS_FILE, []));

  if (opts.type !== "all") all = all.filter((i) => i.type === opts.type);
  const query = opts.query?.toLowerCase();
  if (query) all = all.filter((i) => matchSearch(i, query));
  if (opts.source) {
    const src = opts.source.toLowerCase();
    all = all.filter((i) => i.source.toLowerCase().includes(src));
  }

  // Feed ordering: hackathons surface by soonest deadline; otherwise recency.
  // Explicit sort modes override; interest tags boost "For you" ranking.
  const interestSet = new Set((opts.interests ?? []).map((t) => t.toLowerCase()));
  all = all.sort((a, b) => {
    if (interestSet.size > 0) {
      const sa = tagOverlap(a, interestSet);
      const sb = tagOverlap(b, interestSet);
      if (sa !== sb) return sb - sa;
    }
    if (opts.sort === "deadline") {
      const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
      const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
      if (da !== db) return da - db;
    }
    if (a.type === "hackathon" || b.type === "hackathon") {
      const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
      const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
      if (da !== db) return da - db;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const total = all.length;

  if (opts.cursor) {
    const idx = all.findIndex((i) => i.id === opts.cursor);
    if (idx >= 0) all = all.slice(idx + 1);
    else all = [];
  }

  const page = all.slice(0, limit);
  const nextCursor = all.length > limit ? (page[page.length - 1]?.id ?? null) : null;
  return { items: page, nextCursor, total };
}

export async function localUpsertItems(items: FeedItem[]): Promise<{ upserted: number }> {
  const existing = normalize(await readJson(ITEMS_FILE, []));
  const byKey = new Map<string, FeedItem>();
  for (const item of existing) {
    if (item.source_url) byKey.set(item.source_url, item);
    else byKey.set(item.id, item);
  }

  let upserted = 0;
  for (const item of items) {
    const key = item.source_url ?? item.id;
    const prior = byKey.get(key);
    if (prior) {
      // Keep an existing earlier published_at but refresh freshness.
      byKey.set(key, { ...prior, ...item, created_at: prior.created_at });
    } else {
      upserted += 1;
      byKey.set(key, { ...item, id: item.id ?? randomUUID(), created_at: new Date().toISOString() });
    }
  }

  await writeJson(ITEMS_FILE, Array.from(byKey.values()));
  return { upserted };
}

export async function localGetBookmarks(userId: string): Promise<string[]> {
  const rows = await readJson<BookmarkRow[]>(BOOKMARKS_FILE, []);
  return rows.filter((r) => r.user_id === userId).map((r) => r.item_id);
}

export async function localAddBookmark(userId: string, itemId: string): Promise<void> {
  const rows = await readJson<BookmarkRow[]>(BOOKMARKS_FILE, []);
  if (rows.some((r) => r.user_id === userId && r.item_id === itemId)) return;
  rows.push({ id: randomUUID(), user_id: userId, item_id: itemId, created_at: new Date().toISOString() });
  await writeJson(BOOKMARKS_FILE, rows);
}

export async function localRemoveBookmark(userId: string, itemId: string): Promise<void> {
  const rows = await readJson<BookmarkRow[]>(BOOKMARKS_FILE, []);
  await writeJson(
    BOOKMARKS_FILE,
    rows.filter((r) => !(r.user_id === userId && r.item_id === itemId))
  );
}