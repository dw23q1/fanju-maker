"use client";

import { useState } from "react";
import { DAYS } from "@/lib/slots";
import { SubmitButton } from "./SubmitButton";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  lang: "zh" | "en";
  hostDays: number[];
  counts: number[];
  total: number;
  /** 每个星期接下来的日期，YYYY-MM-DD */
  dates: Record<number, string[]>;
  /** 每个星期不方便的人 */
  missing: Record<number, string[]>;
  times: string[];
};

const COPY = {
  zh: {
    mostNote: (d: string, n: number, names: string) => `${d}有 ${n} 人方便${names ? `（${names} 不方便）` : ""}`,
    pick: "选这一天",
    go: (when: string) => `发车，定在 ${when}`,
    pickTime: "再选一个钟点",
  },
  en: {
    mostNote: (d: string, n: number, names: string) => `${n} can make ${d}${names ? ` (${names} can't)` : ""}`,
    pick: "Pick this day",
    go: (when: string) => `It's on: ${when}`,
    pickTime: "Pick a time",
  },
};

/** 发车面板：先点一天（默认方便人数最多的），再选日期和钟点。 */
export function DepartPicker(p: Props) {
  const C = COPY[p.lang];
  const D = DAYS[p.lang];
  const best = [...p.hostDays].sort((a, b) => p.counts[b] - p.counts[a] || (p.dates[a]?.[0] ?? "").localeCompare(p.dates[b]?.[0] ?? ""))[0];
  const [day, setDay] = useState(best);
  const [date, setDate] = useState(p.dates[best]?.[0] ?? "");
  const [time, setTime] = useState("");
  const dayName = (d: number) => (p.lang === "zh" ? `周${D[d]}` : D[d]);
  const label = (iso: string) => {
    const [, mm, dd] = iso.split("-");
    return p.lang === "zh" ? `${Number(mm)}/${Number(dd)} ${dayName(day)}` : `${dayName(day)} ${Number(dd)}/${Number(mm)}`;
  };
  const chip = (on: boolean) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${on ? "border-2 border-accent text-accent" : "border border-line text-ink hover:bg-sesame"}`;

  return (
    <form action={p.action} className="space-y-4">
      <div className="grid max-w-[328px] grid-cols-7 justify-items-center gap-1.5 sm:gap-2">
        {D.map((d, i) => {
          const can = p.hostDays.includes(i);
          return (
            <button
              key={d}
              type="button"
              disabled={!can}
              aria-pressed={day === i}
              onClick={() => {
                setDay(i);
                setDate(p.dates[i]?.[0] ?? "");
              }}
              className={`relative grid aspect-square w-full max-w-10 place-items-center rounded-full text-[15px] font-bold transition-colors ${
                !can ? "border-2 border-dashed border-line text-line" : day === i ? "bg-accent text-white shadow-[0_4px_12px_rgba(10,102,194,.3)]" : "border-2 border-accent text-accent hover:bg-accent-soft"
              }`}
            >
              {p.lang === "zh" ? d : d.slice(0, 2)}
              {can && p.counts[i] > 0 && (
                <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-ink text-[11px] font-bold text-white ring-2 ring-paper">{p.counts[i]}</span>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted">{C.mostNote(dayName(day), p.counts[day], (p.missing[day] ?? []).join(p.lang === "zh" ? "、" : ", "))}</p>
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />
      <div className="flex flex-wrap gap-2">
        {(p.dates[day] ?? []).map((iso) => (
          <button key={iso} type="button" aria-pressed={date === iso} onClick={() => setDate(iso)} className={chip(date === iso)}>
            {label(iso)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {p.times.map((t) => (
          <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(t)} className={chip(time === t)}>
            {t}
          </button>
        ))}
      </div>
      {date && time ? (
        <SubmitButton className="btn h-12 w-full text-base">{C.go(`${label(date)} ${time}`)}</SubmitButton>
      ) : (
        <p className="flex h-12 items-center justify-center rounded-full bg-sesame text-[15px] text-muted">{C.pickTime}</p>
      )}
    </form>
  );
}
