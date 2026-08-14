// Relative time helpers ("2h ago", "Deadline in 5 days").

const UNITS: Array<[string, number]> = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

function formatOffset(seconds: number, tense: "ago" | "in"): string {
  const abs = Math.abs(seconds);
  for (const [name, size] of UNITS) {
    if (abs >= size) {
      const n = Math.round(abs / size);
      const label = `${n} ${name}${n > 1 ? "s" : ""}`;
      return tense === "ago" ? `${label} ago` : `in ${label}`;
    }
  }
  return "just now";
}

export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  return formatOffset((ts - Date.now()) / 1000, "ago");
}

export function deadlineLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return null;
  const diff = (ts - Date.now()) / 1000;
  if (diff <= 0) return "Deadline passed";
  if (diff < 3600 * 2) return "Closes very soon";
  return formatOffset(diff, "in").replace("in ", "Deadline ");
}

export function deadlineUrgency(iso: string | null | undefined): number {
  // 0 = no deadline, 1 = far away, 4 = closing now
  if (!iso) return 0;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 0;
  const days = (ts - Date.now()) / 86400000;
  if (days <= 0) return 4;
  if (days <= 2) return 3;
  if (days <= 7) return 2;
  return 1;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}