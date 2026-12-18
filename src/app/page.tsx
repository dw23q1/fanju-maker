import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  if (await getCurrentUser()) redirect("/meetups");
  const steps = [
    ["发起或加入一个局", "吃饭、自习、徒步、桌游、看展、分享会，线下线上都行。"],
    ["凑够人才成局", "报名时只看到人数和年龄段，成局并确认出席后才显示彼此的卡片。"],
    ["结束后选“想不想再见”", "不打分、不写评价。双方都想再见，才成为搭子，下次一键再约。"],
  ];
  return (
    <div className="pt-6 lg:pt-12">
      <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">今晚有局吗？</h1>
      <p className="mt-4 max-w-xl text-lg text-muted">悉尼留学生的组局工具。发一个局，或者找一个局加入，凑够人就出发。</p>
      <div className="mt-8 flex gap-3">
        <Link href="/meetups" className="btn px-6 py-3 text-base">先逛逛</Link>
        <Link href="/login" className="btn-ghost px-6 py-3 text-base">登录</Link>
      </div>
      <ol className="mt-14 grid gap-6 sm:grid-cols-3">
        {steps.map(([title, body]) => (
          <li key={title}>
            <p className="font-bold">{title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-14 text-xs text-muted">线下活动只约在公共场所。不做站内私聊，想继续联系就现场加微信。</p>
    </div>
  );
}
