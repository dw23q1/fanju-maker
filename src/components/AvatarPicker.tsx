"use client";

import { useState } from "react";
import { ME } from "@/lib/meText";
import { Avatar } from "./ui";

/** 选图后在浏览器里裁成 256×256 的 JPEG，直接存进数据库，不需要额外的文件存储。 */
export function AvatarPicker({ name, initial, large = false, lang = "zh" }: { name: string; initial: string | null; large?: boolean; lang?: "zh" | "en" }) {
  const T = ME[lang].profile;
  // 只有自己上传的照片才算数，Google 带过来的头像要换成本人照片
  const [value, setValue] = useState(initial?.startsWith("data:image/") ? initial : "");
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return setError(T.notImage);
    try {
      const bitmap = await createImageBitmap(file);
      const size = 256;
      const side = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
      setValue(canvas.toDataURL("image/jpeg", 0.82));
    } catch {
      setError(T.badImage);
    }
  }

  const input = <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />;
  if (large) {
    // 资料页版：头像在上，上传按钮在下
    return (
      <div className="flex flex-col items-center text-center">
        <input type="hidden" name="avatarUrl" value={value} />
        <Avatar name={name || "?"} url={value || null} size={104} />
        <label className="btn-ghost mt-2.5 cursor-pointer px-4 py-1.5 text-sm">
          {value ? T.change : T.upload}
          {input}
        </label>
        {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
        <p className="mt-3 max-w-[200px] text-xs leading-relaxed text-muted">{T.photoHint}</p>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name || "?"} url={value || null} size={64} />
      <div className="flex-1">
        <input type="hidden" name="avatarUrl" value={value} />
        <label className="btn-ghost cursor-pointer">
          {value ? T.change : T.upload}
          {input}
        </label>
        {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
        <p className="mt-1 text-xs text-muted">{T.photoHint}</p>
      </div>
    </div>
  );
}
