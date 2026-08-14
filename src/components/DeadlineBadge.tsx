import { CalendarClock, Rocket } from "lucide-react";
import { deadlineLabel, deadlineUrgency } from "@/lib/time";

const STYLES = [
  "", // 0 no deadline
  "bg-zinc-500/15 text-zinc-300",
  "bg-amber-500/15 text-amber-300",
  "bg-orange-500/15 text-orange-300",
  "bg-red-500/15 text-red-300",
];

export function DeadlineBadge({ deadline }: { deadline?: string | null }) {
  const urgency = deadlineUrgency(deadline);
  if (urgency === 0) return null;
  const label = deadlineLabel(deadline);
  if (!label) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${STYLES[urgency]}`}
      title={`Submission deadline: ${new Date(deadline!).toLocaleString()}`}
    >
      {urgency >= 3 ? <Rocket className="h-3 w-3 animate-pulse-dot" /> : <CalendarClock className="h-3 w-3" />}
      {label}
    </span>
  );
}