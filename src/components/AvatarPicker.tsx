"use client";

import { useState } from "react";
import { Avatar } from "./ui";

/** 选图后在浏览器里裁成 256×256 的 JPEG，直接存进数据库，不需要额外的文件存储。 */
export function AvatarPicker({ name, initial }: { name: string; initial: string | null }) {
  const [value, setValue] = useState(initial ?? "");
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

  return (
    <div className="flex items-center gap-3">
      <Avatar name={name || "?"} url={value || null} size={64} />
      <div className="flex-1">
        <input type="hidden" name="avatarUrl" value={value} />
        <label className="btn-ghost cursor-pointer">
          {value ? "换一张头像" : "上传头像"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
        {value && (
          <button type="button" className="btn-link ml-3" onClick={() => setValue("")}>
            用默认头像
          </button>
        )}
        {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
        <p className="mt-1 text-xs text-muted">选填。建议用能看清脸的照片，见面时好认。</p>
      </div>
    </div>
  );
}
