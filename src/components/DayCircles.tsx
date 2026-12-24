import { BANDS, DAYS } from "@/lib/slots";

/**
 * 一排周一到周日的圆圈 + 上午/下午/晚上。纯复选框，不需要 JS。
 * - prefix：表单字段前缀，提交 `${prefix}day` 和 `${prefix}band`，服务端用 slotsFromForm 交叉成时间段。
 * - enabledDays：只能在这些星期里选（加入时），其余虚线、不能点。
 * - counts：圆圈右上角的小数字 = 已有几人方便。
 * - showBands=false：只选星期（加入时，时段跟发起人一致）。
 */
export function DayCircles({
  prefix = "",
  lang = "zh",
  selectedDays = [],
  selectedBands = [],
  enabledDays,
  counts,
  showBands = true,
  size = "md",
}: {
  prefix?: string;
  lang?: "zh" | "en";
  selectedDays?: number[];
  selectedBands?: number[];
  enabledDays?: number[];
  counts?: number[];
  showBands?: boolean;
  size?: "md" | "lg";
}) {
  const D = DAYS[lang];
  // 7 个圆圈永远排一行：按容器宽度平分，最大不超过设定尺寸
  const dim = size === "lg" ? "aspect-square w-full max-w-[52px] text-base sm:text-lg" : "aspect-square w-full max-w-10 text-[15px]";
  return (
    <div className="space-y-4">
      <div className={`grid grid-cols-7 justify-items-center ${size === "lg" ? "max-w-[436px] gap-1.5 sm:gap-3" : "max-w-[328px] gap-1.5 sm:gap-2"}`}>
        {D.map((d, i) => {
          const can = !enabledDays || enabledDays.includes(i);
          const label = lang === "zh" ? `周${d}` : d;
          const badge = counts && can && counts[i] > 0 && (
            <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-ink text-[11px] font-bold text-white ring-2 ring-paper">{counts[i]}</span>
          );
          if (!can) {
            return (
              <span key={d} aria-label={`${label}（不可选）`} className={`relative grid ${dim} place-items-center rounded-full border-2 border-dashed border-line font-bold text-line`}>
                {lang === "zh" ? d : d.slice(0, 2)}
              </span>
            );
          }
          return (
            <label
              key={d}
              className={`relative grid ${dim} cursor-pointer select-none place-items-center rounded-full font-bold transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                enabledDays ? "border-2 border-accent text-accent has-[:checked]:bg-accent has-[:checked]:text-white" : "bg-sesame text-muted hover:bg-line has-[:checked]:bg-accent has-[:checked]:text-white"
              } has-[:checked]:shadow-[0_4px_12px_rgba(10,102,194,.3)]`}
            >
              <input type="checkbox" name={`${prefix}day`} value={i} defaultChecked={selectedDays.includes(i)} className="sr-only" aria-label={label} />
              {lang === "zh" ? d : d.slice(0, 2)}
              {badge}
            </label>
          );
        })}
      </div>
      {showBands && (
        <div className="flex flex-wrap gap-2">
          {BANDS[lang].map((b, i) => (
            <label
              key={b}
              className="cursor-pointer select-none rounded-full bg-sesame px-4 py-1.5 text-sm font-semibold text-muted transition hover:bg-line has-[:checked]:bg-ink has-[:checked]:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
            >
              <input type="checkbox" name={`${prefix}band`} value={i} defaultChecked={selectedBands.includes(i)} className="sr-only" />
              {lang === "zh" ? b : b[0].toUpperCase() + b.slice(1)}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
