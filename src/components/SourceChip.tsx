// Renders a source identity: a small monogram chip + name. Keeps cards
// compact without shipping a logo CDN.

const COLORS = [
  "bg-orange-500/20 text-orange-300",
  "bg-sky-500/20 text-sky-300",
  "bg-emerald-500/20 text-emerald-300",
  "bg-violet-500/20 text-violet-300",
  "bg-pink-500/20 text-pink-300",
  "bg-amber-500/20 text-amber-300",
  "bg-cyan-500/20 text-cyan-300",
];

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function SourceChip({ source }: { source: string }) {
  const main = source.split("·")[0].trim();
  const initial = (main[0] ?? "?").toUpperCase();
  const color = COLORS[hash(main) % COLORS.length];

  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] text-[9px] font-bold ${color}`}
        aria-hidden
      >
        {initial}
      </span>
      <span className="truncate text-xs text-[var(--muted)]">{main}</span>
    </span>
  );
}