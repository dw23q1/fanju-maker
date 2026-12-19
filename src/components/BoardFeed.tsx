import Link from "next/link";
import type { Lang } from "@/lib/lang";
import { t } from "@/lib/lang";
import { ActivityCard, type CardItem } from "./ActivityCard";

// 帖子只有 1–5 个时的“画板”排版（Daniel 2026-12-19 选 B+C）：
// 左上角一句大字“悉尼现在有 N 个局”撑起版面，卡片按数量套好的位置轻微倾斜散开，乱中有序。
// 坐标按 1110 宽的画板设计：[x, y, 宽, 封面高, 倾斜角度, 标题字号]；画板高度 H。
type Slot = [number, number, number, number, number, number];
const BOARD_W = 1110;
const LAYOUTS: Record<number, { h: number; head: number; slots: Slot[] }> = {
  1: { h: 640, head: 88, slots: [[540, 80, 480, 400, -2, 42]] },
  2: { h: 660, head: 72, slots: [[610, 10, 470, 380, 2.5, 38], [30, 340, 460, 240, -2, 32]] },
  3: { h: 700, head: 60, slots: [[560, 0, 500, 300, 2, 34], [10, 250, 400, 280, -2.5, 30], [470, 410, 380, 220, 1.5, 28]] },
  4: { h: 720, head: 52, slots: [[470, 0, 340, 280, -2, 28], [850, 40, 260, 320, 1.8, 26], [10, 210, 380, 260, 1.5, 28], [450, 390, 360, 240, -1.2, 28]] },
  5: { h: 740, head: 48, slots: [[430, 0, 320, 260, -2.2, 26], [790, 30, 320, 340, 1.5, 26], [0, 210, 330, 280, 1.8, 26], [380, 350, 330, 240, -1.2, 26], [770, 460, 300, 200, 2, 24]] },
};

export function BoardFeed({ items, lang, scope }: { items: { m: CardItem; mine?: "host" | "member" }[]; lang: Lang; scope: string }) {
  const L = t(lang);
  const n = items.length;
  const layout = LAYOUTS[n];
  const head = (
    <div className="lg:absolute lg:left-0 lg:top-0 lg:w-[44%]">
      <h2 className="font-black leading-[1.05] tracking-tight text-ink text-[32px] sm:text-[40px] lg:text-[length:var(--head)]" style={{ "--head": `${layout.head}px` } as React.CSSProperties}>
        {/* 1–2 个帖子时字大，拆两行，避免“1 / 个局”这样断开 */}
        {L.boardHead(scope, n)[0]}
        {n <= 2 ? <br className="hidden lg:inline" /> : null}
        {L.boardHead(scope, n)[1]}
      </h2>
      {n <= 2 && <p className="mt-4 text-[15px] text-muted">{L.boardSub}</p>}
      <Link href="/meetups/new" className="btn mt-5">{L.boardCta}</Link>
    </div>
  );
  return (
    <>
      {/* 手机和小屏：大字 + 普通两列 */}
      <div className="mx-auto max-w-[1080px] lg:hidden">
        {head}
        <div className="mt-8 columns-2 gap-5 sm:columns-3 sm:gap-6">
          {items.map(({ m, mine }) => <ActivityCard key={m.id} m={m} lang={lang} mine={mine} />)}
        </div>
      </div>
      {/* 电脑：画板 */}
      <div className="relative mx-auto hidden max-w-[1080px] lg:block" style={{ aspectRatio: `${BOARD_W} / ${layout.h}` }}>
        {head}
        {items.map(({ m, mine }, i) => {
          const [x, y, w, h, rot, size] = layout.slots[i];
          return (
            <div
              key={m.id}
              className="absolute [transform:rotate(var(--rot))] transition-transform duration-200 hover:z-10 hover:[transform:none] motion-reduce:transition-none [&_.cover]:shadow-[0_12px_30px_-14px_rgba(28,27,26,.28)]"
              style={{ left: `${(x / BOARD_W) * 100}%`, top: `${(y / layout.h) * 100}%`, width: `${(w / BOARD_W) * 100}%`, "--rot": `${rot}deg`, zIndex: i } as React.CSSProperties}
            >
              <ActivityCard m={m} lang={lang} mine={mine} ratio={`${w} / ${h}`} titleSize={size} className="" />
            </div>
          );
        })}
      </div>
    </>
  );
}
