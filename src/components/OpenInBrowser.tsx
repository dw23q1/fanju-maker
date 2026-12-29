"use client";

import { useState } from "react";
import type { Lang } from "@/lib/lang";

/** 在微信等 App 里打开时，代替 Google 登录按钮：教人用系统浏览器打开，并能复制链接。 */
export function OpenInBrowser({ lang, app, next }: { lang: Lang; app: { zh: string; en: string }; next: string }) {
  const [state, setState] = useState<"idle" | "done" | "manual">("idle");
  const en = lang === "en";
  const url = () => `${location.origin}${next}`;
  return (
    <div className="rounded-2xl bg-sesame p-4 text-left text-[15px] leading-relaxed">
      <p className="font-bold">{en ? `Google login doesn't work inside ${app.en}` : `在${app.zh}里不能用 Google 登录`}</p>
      <p className="mt-1">{en ? "Tap the menu in the top right corner and choose to open this page in your browser, or copy the link and paste it into Safari or Chrome." : "点右上角的菜单，选“在浏览器打开”；或者复制链接，粘贴到 Safari 或 Chrome 里打开。"}</p>
      <button
        type="button"
        className="btn mt-3 w-full"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url());
            setState("done");
          } catch {
            setState("manual");
          }
        }}
      >
        {state === "done" ? (en ? "Copied" : "已复制") : en ? "Copy link" : "复制链接"}
      </button>
      {state === "manual" && <input readOnly value={url()} aria-label={en ? "Link" : "链接"} onFocus={(e) => e.currentTarget.select()} className="field mt-2 text-xs" />}
    </div>
  );
}
