"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

type Tab = { key: string; label: string; href: string };

/** 广场标签：点下去立刻高亮、卡片变淡，数据回来再换内容，不让人干等。 */
export function FeedTabs({ tabs, active, label, children }: { tabs: Tab[]; active: string; label: string; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [current, setCurrent] = useOptimistic(active);
  return (
    <>
      <nav aria-label={label} className="-mx-5 mb-6 flex gap-1 overflow-x-auto px-5 text-[15px] lg:mx-0 lg:flex-wrap lg:px-0">
        {tabs.map((it) => (
          <a
            key={it.key}
            href={it.href}
            aria-current={current === it.key ? "page" : undefined}
            onMouseEnter={() => router.prefetch(it.href)}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              start(() => {
                setCurrent(it.key);
                router.push(it.href, { scroll: false });
              });
            }}
            className={`shrink-0 rounded-full px-[18px] py-2 ${current === it.key ? "bg-sesame font-bold text-ink" : "text-muted hover:text-ink"}`}
          >
            {it.label}
          </a>
        ))}
      </nav>
      <div aria-busy={pending} className={`transition-opacity duration-150 ${pending ? "opacity-40" : ""}`}>
        {children}
      </div>
    </>
  );
}
