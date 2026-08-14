"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bell, BellRing, Inbox, Search, SlidersHorizontal, X, ChevronUp } from "lucide-react";
import type { FeedItem, ItemTypeFilter, ItemsResult } from "@/lib/types";
import { KNOWN_SOURCES } from "@/lib/types";
import { deadlineLabel } from "@/lib/time";
import { FeedCard } from "./FeedCard";
import { AuthButton } from "./AuthButton";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/lib/auth";

const TABS: Array<{ id: ItemTypeFilter; label: string }> = [
  { id: "all", label: "For you" },
  { id: "hackathon", label: "Hackathons" },
  { id: "news", label: "News" },
  { id: "event", label: "Events" },
];

const SORT_OPTIONS = [
  { id: "latest" as const, label: "Latest" },
  { id: "deadline" as const, label: "Closing soon" },
];

interface Props {
  initial: ItemsResult;
}

export function Feed({ initial }: Props) {
  const { user, loading: authLoading } = useAuth();
  const [type, setType] = useState<ItemTypeFilter>("all");
  const [searchMode, setSearchMode] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [source, setSource] = useState<string | null>(null);
  const [sort, setSort] = useState<"latest" | "deadline">("latest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [items, setItems] = useState<FeedItem[]>(initial.items);
  const [nextCursor, setNextCursor] = useState<string | null>(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const loadRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const querySeq = useRef(0);
  const activeIndexRef = useRef(0);
  const notifiedRef = useRef<Set<string>>(new Set());

  const userId = user?.id ?? null;

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 2200);
  }, []);

  // "For you": top interest tags from saved items, serialized so the fetch
  // effect doesn't loop when items re-render.
  const interestsKey = useMemo(() => {
    if (!userId) return "";
    const counts = new Map<string, number>();
    for (const i of items) {
      if (saved.has(i.id)) {
        for (const t of i.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([t]) => t)
      .join(",");
  }, [items, saved, userId]);

  // Similar items per card (shared tags, same type weighted higher).
  const similarMap = useMemo(() => {
    const map = new Map<string, FeedItem[]>();
    for (const item of items) {
      const tags = new Set((item.tags ?? []).map((t) => t.toLowerCase()));
      const scored = items
        .filter((o) => o.id !== item.id)
        .map((o) => ({
          o,
          score: (o.tags ?? []).filter((t) => tags.has(t.toLowerCase())).length + (o.type === item.type ? 1 : 0),
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((x) => x.o);
      map.set(item.id, scored);
    }
    return map;
  }, [items]);

  const refreshSaved = useCallback(async () => {
    if (!userId) {
      setSaved(new Set());
      return;
    }
    const url = `/api/bookmarks${hasDemo() ? `?userId=${encodeURIComponent(userId)}` : ""}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = (await res.json()) as { items: string[] };
      setSaved(new Set(data.items));
    }
  }, [userId]);

  useEffect(() => {
    // Data fetching from an external system (bookmarks API).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshSaved();
  }, [refreshSaved]);

  // Build the query params shared by page-1 fetch, auto-refresh, and paging.
  const buildParams = useCallback(
    (limit: string, cursor?: string) => {
      const params = new URLSearchParams({ type, limit });
      if (searchInput.trim()) params.set("q", searchInput.trim());
      if (source) params.set("source", source);
      if (sort === "deadline") params.set("sort", "deadline");
      if (interestsKey && type === "all") params.set("interests", interestsKey);
      if (cursor) params.set("cursor", cursor);
      return params;
    },
    [type, searchInput, source, sort, interestsKey]
  );

  // Fetch page 1 whenever filter/search changes.
  useEffect(() => {
    const seq = ++querySeq.current;
    // Data fetching from an external system (items API).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetch(`/api/items?${buildParams("20")}`)
      .then((r) => r.json())
      .then((data: ItemsResult) => {
        if (seq !== querySeq.current) return;
        setItems(data.items);
        setNextCursor(data.nextCursor);
        setActiveIndex(0);
        activeIndexRef.current = 0;
        scrollRef.current?.scrollTo({ top: 0 });
      })
      .catch(() => {})
      .finally(() => {
        if (seq === querySeq.current) setLoading(false);
      });
  }, [buildParams]);

  // Infinite scroll: load more when the sentinel scrolls into view.
  useEffect(() => {
    const el = loadRef.current;
    if (!el || !nextCursor || showSavedOnly) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !loading) {
          setLoading(true);
          fetch(`/api/items?${buildParams("20", nextCursor)}`)
            .then((r) => r.json())
            .then((data: ItemsResult) => {
              setItems((prev) => {
                const seen = new Set(prev.map((i) => i.id));
                return [...prev, ...data.items.filter((i) => !seen.has(i.id))];
              });
              setNextCursor(data.nextCursor);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
        }
      },
      { rootMargin: "800px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [nextCursor, buildParams, loading, showSavedOnly]);

  // Auto-refresh: silently poll for new items every 5 minutes while the user
  // is on the first card (so the feed always feels live without disrupting scroll).
  useEffect(() => {
    const interval = setInterval(async () => {
      if (searchMode || showSavedOnly || activeIndexRef.current !== 0) return;
      try {
        const res = await fetch(`/api/items?${buildParams("20")}`);
        const data = (await res.json()) as ItemsResult;
        setItems((prev) => {
          const existing = new Set(prev.map((i) => i.id));
          const fresh = data.items.filter((i) => !existing.has(i.id));
          if (fresh.length) {
            flash(`${fresh.length} new item${fresh.length === 1 ? "" : "s"} in your feed`);
          }
          return fresh.length ? [...fresh, ...prev] : prev;
        });
        setNextCursor(data.nextCursor);
      } catch {}
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [buildParams, searchMode, showSavedOnly, flash]);

  // Track the visible card for the dots rail + top progress bar.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const onScroll = () => {
      const idx = Math.round(scroller.scrollTop / scroller.clientHeight);
      activeIndexRef.current = idx;
      setActiveIndex(Math.max(0, Math.min(idx, items.length - 1)));
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [items.length]);

  // Keyboard: arrows move between cards (like InShorts/TikTok).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const scroller = scrollRef.current;
      if (!scroller) return;
      if (e.key === "ArrowDown") {
        scroller.scrollBy({ top: scroller.clientHeight, behavior: "smooth" });
      } else if (e.key === "ArrowUp") {
        scroller.scrollBy({ top: -scroller.clientHeight, behavior: "smooth" });
      } else if (e.key === "Escape" && searchMode) {
        setSearchMode(false);
        setSearchInput("");
        searchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchMode]);

  // Deadline alerts: notify once per saved item closing within 24h.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;
    for (const item of items) {
      if (!saved.has(item.id) || !item.deadline) continue;
      if (notifiedRef.current.has(item.id)) continue;
      const ms = new Date(item.deadline).getTime() - Date.now();
      if (ms > 0 && ms < 24 * 3600 * 1000) {
        notifiedRef.current.add(item.id);
        try {
          new Notification("Deadline approaching", {
            body: `${item.title} — ${deadlineLabel(item.deadline)}`,
          });
        } catch {}
      }
    }
  }, [items, saved]);

  async function toggleSave(item: FeedItem) {
    if (!userId) return;
    const isSaved = saved.has(item.id);
    const url = `/api/bookmarks${hasDemo() ? `?userId=${encodeURIComponent(userId)}` : ""}`;
    const opts: RequestInit = isSaved
      ? { method: "DELETE" }
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId: item.id }) };

    const res = await fetch(url, opts);
    if (res.ok) {
      setSaved((prev) => {
        const next = new Set(prev);
        if (isSaved) next.delete(item.id);
        else next.add(item.id);
        return next;
      });
      flash(isSaved ? "Removed from saved" : "Saved to your list");
    }
  }

  async function share(item: FeedItem) {
    const data = { title: item.title, text: `${item.title} — ${item.summary}`, url: item.url };
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(item.url);
      flash("Link copied to clipboard");
    } catch {
      flash(item.url);
    }
  }

  function openItem(id: string) {
    setSearchMode(false);
    setSearchInput("");
    const idx = items.findIndex((i) => i.id === id);
    if (idx >= 0) scrollRef.current?.scrollTo({ top: idx * scrollRef.current.clientHeight, behavior: "smooth" });
  }

  async function enableAlerts() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      flash("Notifications not supported in this browser");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      flash("Deadline alerts on");
    } else {
      flash("Notifications blocked");
    }
  }

  const visible = showSavedOnly ? items.filter((i) => saved.has(i.id)) : items;
  const showSavedTab = userId && !authLoading;
  const scrolledTop = items.length === 0 || visible.length === 0;
  const notificationsGranted =
    typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted";

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[var(--background)]">
      {/* scroll feed */}
      <div ref={scrollRef} className="no-scrollbar h-full overflow-y-auto snap-y snap-mandatory scroll-smooth">
        {visible.length === 0 && !loading && <EmptyState showSavedOnly={showSavedOnly} />}

        {visible.map((item) => (
          <FeedCard
            key={item.id}
            item={item}
            isSaved={saved.has(item.id)}
            onToggleSave={toggleSave}
            onRequireAuth={() => flash("Sign in to save items to your list")}
            onShare={share}
            similar={similarMap.get(item.id)}
            onOpenItem={openItem}
          />
        ))}

        {loading && (
          <div className="flex h-dvh snap-start flex-col items-center justify-center gap-3">
            <div className="h-3 w-40 animate-pulse rounded-full bg-zinc-800" />
            <div className="h-3 w-64 animate-pulse rounded-full bg-zinc-800/70" />
            <p className="mt-4 text-xs text-zinc-500">Loading more…</p>
          </div>
        )}

        {!nextCursor && !loading && visible.length > 0 && !showSavedOnly && (
          <div className="flex h-dvh snap-start flex-col items-center justify-center gap-3 text-center">
            <span className="text-2xl">🎉</span>
            <p className="text-sm font-medium text-zinc-300">You&apos;re all caught up</p>
            <p className="text-xs text-zinc-500">Come back later for fresh signal.</p>
          </div>
        )}

        <div ref={loadRef} className="h-2" aria-hidden />
      </div>

      {/* top progress bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-40 h-0.5 bg-transparent">
        <div
          className="h-full bg-[var(--accent)] transition-[width] duration-150"
          style={{
            width: visible.length > 1 ? `${((activeIndex + 1) / visible.length) * 100}%` : "0%",
          }}
        />
      </div>

      {/* header overlay */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-zinc-950/80 via-zinc-950/30 to-transparent px-4 pb-10 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-black text-zinc-950 shadow-lg shadow-[var(--accent-soft)]">
            ⚡
          </span>
          <div className="leading-tight">
            <h1 className="text-[15px] font-bold tracking-tight text-zinc-50">StackFeed</h1>
            <p className="text-[11px] text-[var(--muted)]">signal, fast</p>
          </div>

          <div className="pointer-events-auto ml-auto flex items-center gap-2">
            {showSavedTab && (
              <button
                onClick={() => {
                  setShowSavedOnly((v) => !v);
                  scrollRef.current?.scrollTo({ top: 0 });
                }}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  showSavedOnly
                    ? "border-[var(--accent)] bg-[var(--accent)] text-zinc-950"
                    : "border-[var(--border-subtle)] bg-[var(--surface)]/70 text-zinc-300 backdrop-blur hover:border-zinc-600"
                }`}
              >
                Saved
              </button>
            )}
            <button
              onClick={enableAlerts}
              className={`rounded-full border p-2 backdrop-blur transition-colors ${
                notificationsGranted
                  ? "border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface)]/70 text-zinc-300 hover:border-zinc-600"
              }`}
              aria-label="Enable deadline notifications"
            >
              {notificationsGranted ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setFiltersOpen((v) => !v)}
              className={`rounded-full border p-2 backdrop-blur transition-colors ${
                filtersOpen || source || sort === "deadline"
                  ? "border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface)]/70 text-zinc-300 hover:border-zinc-600"
              }`}
              aria-label="Filters"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                setSearchMode(true);
                setTimeout(() => searchRef.current?.focus(), 50);
              }}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface)]/70 p-2 text-zinc-300 backdrop-blur transition-colors hover:border-zinc-600 hover:text-zinc-100"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
            <ThemeToggle />
            <AuthButton onUserChanged={refreshSaved} />
          </div>
        </div>

        {/* tabs */}
        <div className="no-scrollbar pointer-events-auto mx-auto mt-3 flex max-w-xl gap-1.5 overflow-x-auto">
          {TABS.map((tab) => {
            const active = type === tab.id && !showSavedOnly;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setShowSavedOnly(false);
                  setType(tab.id);
                  scrollRef.current?.scrollTo({ top: 0 });
                }}
                className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-transparent bg-zinc-100 text-zinc-900"
                    : "border-[var(--border-subtle)] bg-[var(--surface)]/60 text-zinc-400 backdrop-blur hover:border-zinc-600 hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* filters popover */}
      {filtersOpen && (
        <div className="absolute left-1/2 top-20 z-40 w-full max-w-sm -translate-x-1/2 px-4">
          <div className="pointer-events-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Filters</p>
              <button
                onClick={() => setFiltersOpen(false)}
                className="rounded-full p-1 text-zinc-500 hover:text-zinc-200"
                aria-label="Close filters"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-[11px] font-medium text-zinc-400">Source</p>
            <div className="no-scrollbar mt-2 flex flex-wrap gap-1.5">
              <button
                onClick={() => setSource(null)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  !source
                    ? "border-transparent bg-zinc-100 text-zinc-900"
                    : "border-[var(--border-subtle)] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                All sources
              </button>
              {KNOWN_SOURCES.map((s) => (
                <button
                  key={s}
                  onClick={() => setSource(source === s ? null : s)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    source === s
                      ? "border-transparent bg-zinc-100 text-zinc-900"
                      : "border-[var(--border-subtle)] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <p className="mt-4 text-[11px] font-medium text-zinc-400">Sort</p>
            <div className="mt-2 flex gap-1.5">
              {SORT_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSort(o.id)}
                  className={`flex-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    sort === o.id
                      ? "border-transparent bg-zinc-100 text-zinc-900"
                      : "border-[var(--border-subtle)] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            {type === "all" && userId && (
              <p className="mt-4 text-[11px] leading-relaxed text-zinc-500">
                ⚡ <span className="text-zinc-300">For you:</span> ranking boosts items that match your saved tags.
              </p>
            )}
          </div>
        </div>
      )}

      {/* search overlay */}
      {searchMode && (
        <div className="absolute inset-0 z-50 flex flex-col bg-[var(--background)]/92 backdrop-blur">
          <div className="shrink-0 bg-gradient-to-b from-zinc-950/80 to-transparent px-4 pb-3 pt-4 sm:px-6">
            <div className="mx-auto flex max-w-xl items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  ref={searchRef}
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    scrollRef.current?.scrollTo({ top: 0 });
                  }}
                  placeholder="Search hackathons, repos, events…"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] py-3 pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
                  aria-label="Search feed"
                />
              </div>
              <button
                onClick={() => {
                  setSearchMode(false);
                  setSearchInput("");
                }}
                className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)]/70 p-2.5 text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mx-auto mt-3 max-w-xl text-xs text-zinc-500">
              {searchInput.trim()
                ? `${items.length} result${items.length === 1 ? "" : "s"} found`
                : "Type to search across titles, sources, and tags."}
            </p>
          </div>

          <div className="no-scrollbar min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto">
            {items.length === 0 ? (
              <NoResults query={searchInput} />
            ) : (
              items.map((item) => (
                <FeedCard
                  key={item.id}
                  item={item}
                  isSaved={saved.has(item.id)}
                  onToggleSave={toggleSave}
                  onRequireAuth={() => flash("Sign in to save items to your list")}
                  onShare={share}
                  similar={similarMap.get(item.id)}
                  onOpenItem={openItem}
                />
              ))
            )}
            {searchInput.trim() && !items.length && <div className="h-16" aria-hidden />}
          </div>
        </div>
      )}

      {/* dots rail (InShorts-style position) */}
      {!scrolledTop && visible.length > 1 && (
        <div className="pointer-events-none absolute right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-2 sm:flex">
          {visible.slice(0, 20).map((item, i) => (
            <button
              key={item.id}
              onClick={() =>
                scrollRef.current?.scrollTo({ top: i * scrollRef.current.clientHeight, behavior: "smooth" })
              }
              className={`pointer-events-auto h-1.5 rounded-full transition-all ${
                i === Math.min(activeIndex, visible.length - 1)
                  ? "w-4 bg-[var(--accent)]"
                  : "w-1.5 bg-zinc-600 hover:bg-zinc-400"
              }`}
              aria-label={`Go to card ${i + 1}`}
            />
          ))}
        </div>
      )}

      {/* swipe hint */}
      {!scrolledTop && activeIndex === 0 && !searchMode && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-30 -translate-x-1/2 text-center text-[11px] text-zinc-500">
          <ChevronUp className="mx-auto h-4 w-4 animate-bounce" />
          Scroll for more
        </div>
      )}

      {/* toast */}
      {notice && (
        <div className="pointer-events-none fixed inset-x-0 bottom-8 z-[60] flex justify-center px-4">
          <div className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] px-4 py-2 text-xs font-medium text-zinc-200 shadow-xl">
            {notice}
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ showSavedOnly }: { showSavedOnly: boolean }) {
  return (
    <div className="flex h-dvh snap-start flex-col items-center justify-center px-8 text-center">
      <Inbox className="h-10 w-10 text-zinc-600" />
      <p className="mt-4 text-base font-semibold text-zinc-200">
        {showSavedOnly ? "No saved items yet" : "Nothing here"}
      </p>
      <p className="mt-1 max-w-xs text-sm text-zinc-500">
        {showSavedOnly
          ? "Tap Save on any card to keep it in your list."
          : "Try a different filter or search term."}
      </p>
    </div>
  );
}

function NoResults({ query }: { query: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
      <Search className="h-9 w-9 text-zinc-600" />
      <p className="mt-4 text-base font-semibold text-zinc-200">No results</p>
      <p className="mt-1 max-w-xs text-sm text-zinc-500">
        {query.trim()
          ? `Nothing matched "${query.trim()}". Try a different keyword.`
          : "Start typing to search the feed."}
      </p>
    </div>
  );
}

function hasDemo(): boolean {
  return !process.env.NEXT_PUBLIC_SUPABASE_URL;
}