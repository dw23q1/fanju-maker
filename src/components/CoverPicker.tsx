"use client";

import { useState } from "react";

/** 帖子封面（选填）：浏览器里压缩成最长边 1200 的 JPEG，随表单提交。 */
export function CoverPicker({ lang, value, onChange }: { lang: "zh" | "en"; value: string; onChange: (v: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const C = lang === "en"
    ? { add: "Add a cover photo", optional: "Optional. Without one, the card uses a colour and big text.", change: "Change", remove: "Remove", bad: "Couldn't read this image. Try another one.", notImage: "Choose an image" }
    : { add: "添加封面图", optional: "选填。不放的话，卡片用分类颜色和大字标题。", change: "换一张", remove: "去掉", bad: "这张图片读不了，换一张试试", notImage: "请选择图片" };

  async function onFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return setError(C.notImage);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let url = canvas.toDataURL("image/jpeg", 0.8);
      if (url.length > 550_000) url = canvas.toDataURL("image/jpeg", 0.6);
      onChange(url);
    } catch {
      setError(C.bad);
    }
  }

  const input = <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />;
  return (
    <div>
      <input type="hidden" name="cover" value={value} />
      {value ? (
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className="h-20 w-16 rounded-xl object-cover" />
          <label className="btn-ghost cursor-pointer px-4 py-1.5 text-sm">
            {C.change}
            {input}
          </label>
          <button type="button" onClick={() => onChange("")} className="btn-link text-sm">{C.remove}</button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-line px-4 py-4 transition hover:border-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sesame text-2xl font-light text-muted">+</span>
          <span>
            <span className="block text-[15px] font-bold">{C.add}</span>
            <span className="block text-xs text-muted">{C.optional}</span>
          </span>
          {input}
        </label>
      )}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
