import "server-only";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, pickLang } from "./lang";

export async function getLang() {
  const [c, h] = await Promise.all([cookies(), headers()]);
  return pickLang(c.get(LANG_COOKIE)?.value, h.get("accept-language"));
}
