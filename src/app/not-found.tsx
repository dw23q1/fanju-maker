import Link from "next/link";
import { getLang } from "@/lib/i18n";

export default async function NotFound() {
  const en = (await getLang()) === "en";
  return (
    <div className="panel px-6 py-16 text-center">
      <h1 className="text-xl font-bold">{en ? "We couldn't find this page" : "没找到这个页面"}</h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-muted">
        {en ? "The link may be wrong, or the plan is invite only. If a friend sent it, ask them to copy the invite link again." : "链接可能不对，或者这是仅受邀可见的局。如果是朋友发给你的，请 TA 重新复制一次邀请链接。"}
      </p>
      <Link href="/meetups" className="btn mt-6">{en ? "Go to the home page" : "回首页"}</Link>
    </div>
  );
}
