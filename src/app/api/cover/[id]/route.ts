import { db } from "@/lib/db";

/** 帖子封面图。URL 带 ?v=上传时间，所以可以长期缓存。 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await db.meetupCover.findUnique({ where: { meetupId: id } });
  const m = row?.data.match(/^data:(image\/jpeg);base64,(.+)$/);
  if (!m) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), {
    headers: { "Content-Type": m[1], "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
