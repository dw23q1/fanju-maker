import { ImageResponse } from "next/og";
import { LogoPath } from "@/components/Logo";
import { categoryOf } from "@/lib/constants";
import { db } from "@/lib/db";
import { parseLang, postLang, type Lang } from "@/lib/lang";
import { BRAND, shareWhen, shareWhere } from "@/lib/share";

// 分享链接的预览图。/api/og?id=<局>&t=<邀请码>；没有 id、或仅受邀可见又没带邀请码时，给品牌图。
// 中文字形由 next/og 按需从 Google Fonts 取。
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const id = q.get("id");
  const found = id ? await db.meetup.findUnique({ where: { id }, select: { title: true, note: true, category: true, isOnline: true, restaurant: true, startsAt: true, flexSlots: true, isPublic: true, inviteToken: true, cancelled: true } }) : null;
  const m = found && !found.cancelled && (found.isPublic || q.get("t") === found.inviteToken) ? found : null;
  const lang: Lang = m ? postLang(m) : parseLang(q.get("lang"));
  const cat = categoryOf(m?.category ?? "STUDY");
  const B = BRAND[lang];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: m ? cat.tint : "#0a66c2", color: m ? "#1d1d1f" : "#ffffff" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 32 }}>
          <LogoPath lang={lang} height={56} color={m ? "#0a66c2" : "#ffffff"} />
          {m && <span style={{ color: "#3a3a3c" }}>{cat[lang]}</span>}
        </div>
        <div style={{ display: "flex", fontSize: m ? (m.title.length > 18 ? 76 : 92) : 78, fontWeight: 700, lineHeight: 1.2 }}>{m ? m.title : B.tagline}</div>
        <div style={{ display: "flex", fontSize: 36, color: m ? "#3a3a3c" : "#ffffff" }}>{m ? `${shareWhen(m, lang)}　${shareWhere(m, lang)}` : lang === "en" ? "Resume swaps, mock interviews, study groups" : "改简历、模拟面试、学习小组、行业分享"}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
  );
}
