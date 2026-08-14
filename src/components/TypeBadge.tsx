import type { ItemType } from "@/lib/types";

const STYLES: Record<ItemType, { label: string; className: string }> = {
  hackathon: { label: "Hackathon", className: "bg-violet-500/15 text-violet-300" },
  news: { label: "News", className: "bg-sky-500/15 text-sky-300" },
  event: { label: "Event", className: "bg-emerald-500/15 text-emerald-300" },
};

export function TypeBadge({ type }: { type: ItemType }) {
  const s = STYLES[type];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${s.className}`}
    >
      {s.label}
    </span>
  );
}