import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE } from "@/lib/lang";

// 分享链接用：?lang=en 或 ?lang=zh 打开就是对应语言。写 cookie 后去掉参数，之后页面上的语言切换照常生效。
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const lang = url.searchParams.get("lang");
  if (lang !== "zh" && lang !== "en") return NextResponse.next();
  url.searchParams.delete("lang");
  const res = NextResponse.redirect(url);
  res.cookies.set(LANG_COOKIE, lang, { path: "/", sameSite: "lax", maxAge: 365 * 86400 });
  return res;
}

export const config = {
  matcher: [{ source: "/((?!api|_next).*)", has: [{ type: "query", key: "lang" }] }],
};
