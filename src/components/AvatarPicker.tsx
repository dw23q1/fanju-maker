"use client";

import { useState } from "react";
import { Avatar } from "./ui";

/** 选图后在浏览器里裁成 256×256 的 JPEG，直接存进数据库，不需要额外的文件存储。 */
export function AvatarPicker({ name, initial, large = false }: { name: string; initial: string | null; large?: boolean }) {
  // 只有自己上传的照片才算数，Google 带过来的头像要换成本人照片
  const [value, setValue] = useState(initial?.startsWith("data:image/") ? initial : "");
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return setError("请选择图片");
    try {
      const bitmap = await createImageBitmap(file);
      const size = 256;
      const side = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
      setValue(canvas.toDataURL("image/jpeg", 0.82));
    } catch {
      setError("这张图片读不了，换一张试试");
    }
  }

  const input = <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />;
  if (large) {
    // 资料页大号版：整张头像就是上传按钮
    return (
      <div className="flex flex-col items-center text-center">
        <input type="hidden" name="avatarUrl" value={value} />
        <label className="group relative block cursor-pointer overflow-hidden rounded-full">
          <Avatar name={name || "?"} url={value || null} size={168} />
          <span className="absolute inset-x-0 bottom-0 bg-ink/55 pb-4 pt-2 text-sm font-bold text-white">{value ? "换一张" : "上传本人照片"}</span>
          {input}
        </label>
        {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
        <p className="mt-3 max-w-[220px] text-sm leading-relaxed text-muted">必填：一张有你本人、能看清脸的真人照片，见面时大家好认。</p>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name || "?"} url={value || null} size={64} />
      <div className="flex-1">
        <input type="hidden" name="avatarUrl" value={value} />
        <label className="btn-ghost cursor-pointer">
          {value ? "换一张" : "上传本人照片"}
          {input}
        </label>
        {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
        <p className="mt-1 text-xs text-muted">必填：一张有你本人、能看清脸的真人照片，见面时大家好认。</p>
      </div>
    </div>
  );
}
