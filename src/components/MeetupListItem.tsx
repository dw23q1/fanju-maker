import Link from "next/link";
import { budgetText } from "./ui";
import { PHASE_LABEL, type Phase } from "@/lib/rules";
import { formatTime } from "@/lib/time";

export type ListItem = {
  id: string;
  title: string;
  theme: string | null;
  cuisine: string | null;
  area: string;
  restaurant: string;
  startsAt: Date | null;
  budgetMin: number | null;
  budgetMax: number | null;
  count: number;
  maxSize: number | null;
  phase: Phase;
  ages: string[];
  isPublic: boolean;
  badge?: string;
};

const phaseColor: Partial<Record<Phase, string>> = {
  FORMED: "bg-jade text-white",
  OPEN: "bg-chili text-white",
  PLANNING: "bg-amber-500 text-white",
};

export function MeetupListItem({ m }: { m: ListItem }) {
  const seatsLeft = m.maxSize == null ? null : m.maxSize - m.count;
  return (
    <Link href={`/meetups/${m.id}`} className="card block transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap gap-1.5">
            <span className={`chip ${phaseColor[m.phase] ?? ""}`}>{PHASE_LABEL[m.phase]}</span>
            {m.theme && <span className="chip">#{m.theme}</span>}
            {m.cuisine && <span className="chip">{m.cuisine}</span>}
            {!m.isPublic && <span className="chip">熟人局</span>}
            {m.badge && <span className="chip bg-ink text-white">{m.badge}</span>}
          </div>
          <p className="truncate text-[17px] font-bold">{m.title}</p>
          <p className="mt-0.5 text-sm text-muted">
            {formatTime(m.startsAt)} · {m.area} · {budgetText(m.budgetMin, m.budgetMax)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="h-display text-2xl font-bold leading-none">
            {m.count}
            {m.maxSize != null && <span className="text-sm text-muted">/{m.maxSize}</span>}
          </p>
          <p className="mt-1 text-[11px] text-muted">{m.phase !== "OPEN" ? "人已加入" : seatsLeft == null ? "人数不限" : seatsLeft > 0 ? `还剩 ${seatsLeft} 位` : "已满"}</p>
        </div>
      </div>
      {m.ages.length > 0 && <p className="mt-2 text-xs text-muted">已报名：{m.ages.join("、")}</p>}
    </Link>
  );
}
