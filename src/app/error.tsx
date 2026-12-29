"use client";

import { useEffect, useState } from "react";

// 错误页拿不到服务器上的语言，读 <html lang>
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [en, setEn] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setEn(document.documentElement.lang === "en"), []);
  return (
    <div className="panel px-6 py-16 text-center">
      <h1 className="text-xl font-bold">{en ? "Something went wrong" : "出了点问题"}</h1>
      <p className="mt-2 text-[15px] text-muted">{en ? "It's on our side. Please try again." : "是我们这边的问题，请再试一次。"}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn">{en ? "Try again" : "再试一次"}</button>
        <a href="/feedback" className="btn-ghost">{en ? "Tell us what happened" : "告诉我们"}</a>
      </div>
    </div>
  );
}
