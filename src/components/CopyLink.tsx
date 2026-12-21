"use client";
import { useState } from "react";

export function CopyLink({ url, label = "复制邀请链接", copied = "已复制" }: { url: string; label?: string; copied?: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <input readOnly value={url} className="field min-w-0 flex-1 text-xs text-muted" onFocus={(e) => e.currentTarget.select()} />
      <button
        type="button"
        className="btn-ghost shrink-0"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }}
      >
        {done ? copied : label}
      </button>
    </div>
  );
}
