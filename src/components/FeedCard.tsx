"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  ChevronDown,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  Share2,
  Trophy,
  Users,
} from "lucide-react";
import type { FeedItem } from "@/lib/types";
import { formatDateTime, relativeTime } from "@/lib/time";
import { TypeBadge } from "./TypeBadge";
import { SourceChip } from "./SourceChip";
import { DeadlineBadge } from "./DeadlineBadge";

const GLOW: Record<FeedItem["type"], string> = {
  hackathon: "rgba(139, 92, 246, 0.35)",
  news: "rgba(14, 165, 233, 0.3)",
  event: "rgba(16, 185, 129, 0.3)",
};

const FALLBACK_GRADIENT: Record<FeedItem["type"], string> = {
  hackathon: "linear-gradient(135deg, #4c1d95 0%, #1e1b4b 55%, #09090b 100%)",
  news: "linear-gradient(135deg, #0c4a6e 0%, #111827 55%, #09090b 100%)",
  event: "linear-gradient(135deg, #064e3b 0%, #111827 55%, #09090b 100%)",
};

interface Props {
  item: FeedItem;
  isSaved: boolean;
  onToggleSave: (item: FeedItem) => void;
  onRequireAuth: () => void;
  onShare?: (item: FeedItem) => void;
  similar?: FeedItem[];
  onOpenItem?: (id: string) => void;
}

export function FeedCard({
  item,
  isSaved,
  onToggleSave,
  onRequireAuth,
  onShare,
  similar,
  onOpenItem,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const when = relativeTime(item.published_at ?? item.created_at);
  const showImage = Boolean(item.image_url) && !imgFailed;

  return (
    <article className="relative flex h-dvh w-full snap-start flex-col overflow-hidden">
      {/* type glow behind image / fallback */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-40 z-0 h-96 w-96 rounded-full blur-3xl transition-opacity duration-500"
        style={{ background: GLOW[item.type], opacity: expanded ? 0.2 : 0.45 }}
      />

      {/* hero image / fallback art */}
      <div
        className={`relative w-full shrink-0 transition-[height] duration-300 ease-out ${
          expanded ? "h-28" : "h-[42%]"
        }`}
      >
        {showImage ? (
          <Image
            src={item.image_url!}
            alt=""
            fill
            sizes="100vw"
            priority={false}
            onError={() => setImgFailed(true)}
            className="object-cover"
          />
        ) : (
          <div className="h-full w-full" style={{ background: FALLBACK_GRADIENT[item.type] }} />
        )}
        {/* blend into page background */}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/30 to-transparent" />

        {/* type + source floating on the image */}
        <div className="absolute left-6 top-36 z-10 flex items-center gap-2 rounded-full bg-black/40 px-2.5 py-1.5 backdrop-blur-md sm:left-10 sm:top-40">
          <TypeBadge type={item.type} />
          <SourceChip source={item.source} />
        </div>
      </div>

      {/* content */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col px-6 pb-6 pt-4 sm:px-10 sm:pb-8">
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <span>{when}</span>
          {item.type === "hackathon" && item.deadline && (
            <span className="hidden sm:inline">· deadline {formatDateTime(item.deadline)}</span>
          )}
          <span className="ml-auto">
            <DeadlineBadge deadline={item.deadline} />
          </span>
        </div>

        <div className="mt-2 min-h-0 flex-1 overflow-y-auto pr-1">
          <h2 className="text-balance text-[26px] font-bold leading-[1.12] tracking-tight text-zinc-50 sm:text-4xl">
            {item.title}
          </h2>

          <p className="mt-3 max-w-xl text-balance text-[15px] leading-relaxed text-zinc-300 sm:text-lg">
            {item.summary}
          </p>

          {expanded && (
            <div className="mt-6 max-w-xl pb-2">
              <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                {item.date && (
                  <Meta icon={<CalendarDays className="h-4 w-4" />} label="Starts" value={formatDateTime(item.date)} />
                )}
                {item.deadline && (
                  <Meta icon={<Clock className="h-4 w-4" />} label="Deadline" value={formatDateTime(item.deadline)} />
                )}
                {item.location && (
                  <Meta icon={<MapPin className="h-4 w-4" />} label="Location" value={item.location} />
                )}
                {item.details?.prize && (
                  <Meta
                    icon={<Trophy className="h-4 w-4" />}
                    label="Prize"
                    value={`${item.details.prize}${item.details.prize_currency ? ` ${item.details.prize_currency}` : ""}`}
                  />
                )}
                {item.details?.participants && (
                  <Meta icon={<Users className="h-4 w-4" />} label="Participants" value={item.details.participants} />
                )}
                {item.details?.organizer && (
                  <Meta icon={<Globe className="h-4 w-4" />} label="Organizer" value={item.details.organizer} />
                )}
                {item.details?.stars && (
                  <Meta icon={<Globe className="h-4 w-4" />} label="Stars" value={item.details.stars} />
                )}
                {item.details?.today_stars && (
                  <Meta icon={<Globe className="h-4 w-4" />} label="Trending today" value={item.details.today_stars} />
                )}
                {item.details?.score != null && (
                  <Meta icon={<Globe className="h-4 w-4" />} label="Score" value={`${String(item.details.score)} pts`} />
                )}
              </div>

              {item.tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface)]/60 px-2.5 py-1 text-[11px] text-zinc-400">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {similar && similar.length > 0 && (
                <div className="mt-6">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Similar
                  </p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {similar.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => onOpenItem?.(s.id)}
                        className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)]/50 px-3 py-2 text-left text-sm text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
                      >
                        <span className="truncate">{s.title}</span>
                        <ChevronDown className="ml-auto h-3.5 w-3.5 shrink-0 -rotate-90 text-zinc-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* actions */}
        <div className="mt-3 flex shrink-0 items-center gap-2.5 pt-3">
          {!expanded && item.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="hidden rounded-full bg-zinc-800/70 px-2.5 py-1 text-[11px] text-zinc-400 sm:inline">
              {tag}
            </span>
          ))}

          <button
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900/60 px-4 py-2 text-sm font-semibold text-zinc-100 backdrop-blur transition-colors hover:border-zinc-500"
          >
            {expanded ? "Show less" : "Read more"}
            <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>

          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-900 transition-opacity hover:opacity-85"
          >
            <ExternalLink className="h-4 w-4" />
            Open
          </a>

          {onShare && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onShare(item);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)]/70 px-3.5 py-2 text-sm font-medium text-zinc-300 backdrop-blur transition-colors hover:border-zinc-600 hover:text-zinc-100"
              aria-label="Share"
            >
              <Share2 className="h-4 w-4" />
            </button>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              if (!isSaved) onRequireAuth();
              else onToggleSave(item);
            }}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)]/70 px-3.5 py-2 text-sm font-medium text-zinc-300 backdrop-blur transition-colors hover:border-zinc-600 hover:text-zinc-100"
            aria-label={isSaved ? "Remove from saved" : "Save for later"}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-4 w-4 text-[var(--accent)]" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" />
                Save
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

function Meta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-zinc-500">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-wider text-[var(--muted)]">{label}</span>
        <span className="block text-sm font-medium text-zinc-100">{value}</span>
      </span>
    </div>
  );
}