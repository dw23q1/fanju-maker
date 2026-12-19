import { ALL_SLOTS, BANDS, DAYS } from "@/lib/slots";

/**
 * 每周时段格子（一周 × 上午/下午/晚上）。纯复选框，不需要 JS。
 * enabled 不传 = 全部可选（发起时）；传了 = 只能在这些时段里选（加入时），其余显示斜线。
 * counts 传了 = 只读热度图（发车时看大家的重叠）。
 */
export function SlotGrid({ name = "slot", enabled, selected = [], counts, total = 1, lang = "zh" }: {
  lang?: "zh" | "en";
  name?: string;
  enabled?: string[];
  selected?: string[];
  counts?: Map<string, number>;
  total?: number;
}) {
  const D = DAYS[lang];
  const day = (d: number) => (lang === "zh" ? `周${D[d]}` : D[d]);
  const off = "bg-[repeating-linear-gradient(45deg,#f7f6f4,#f7f6f4_4px,#efeeec_4px,#efeeec_8px)]";
  const heat = (n: number) => {
    const r = n / Math.max(1, total);
    return n === 0 ? "bg-sesame text-muted" : r < 0.34 ? "bg-[#FFE3D6] text-[#9a3412]" : r < 0.67 ? "bg-[#FFB592] text-[#7c2d12]" : r < 1 ? "bg-[#FF7A45] text-white" : "bg-[#E8461A] text-white";
  };
  return (
    <div className="grid grid-cols-[44px_repeat(7,minmax(0,1fr))] items-center gap-1.5 text-xs">
      <span />
      {D.map((d, i) => <span key={d} className="text-center font-semibold text-muted">{day(i)}</span>)}
      {BANDS[lang].map((band, b) => (
        <div key={band} className="contents">
          <span className="text-muted">{band}</span>
          {D.map((_, d) => {
            const key = `${d}-${b}`;
            const can = !enabled || enabled.includes(key);
            if (counts) {
              return can ? (
                <span key={key} title={String(counts.get(key) ?? 0)} className={`grid h-9 place-items-center rounded-[10px] font-bold ${heat(counts.get(key) ?? 0)}`}>{counts.get(key) ?? 0}</span>
              ) : (
                <span key={key} className={`h-9 rounded-[10px] ${off}`} />
              );
            }
            if (!can) return <span key={key} className={`h-9 rounded-[10px] ${off}`} aria-hidden />;
            return (
              <label key={key} className={`grid h-9 cursor-pointer place-items-center rounded-[10px] text-white transition has-[:checked]:bg-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink ${enabled ? "border-2 border-accent bg-white" : "bg-sesame hover:bg-line"}`}>
                <input type="checkbox" name={name} value={key} defaultChecked={selected.includes(key)} className="peer sr-only" aria-label={`${day(d)} ${band}`} />
                <span className="hidden text-[13px] font-bold peer-checked:block">✓</span>
              </label>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export { ALL_SLOTS };
