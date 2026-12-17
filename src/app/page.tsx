import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  if (await getCurrentUser()) redirect("/meetups");
  const steps = [
    ["选口味、区域和预算", "火锅还是日料，CBD 还是 UNSW 附近，人均多少，先说清楚。"],
    ["凑一桌 4–6 人", "自己发起饭局等人报名，或报名周五周六的固定时段，系统帮你凑。"],
    ["成局后才看到彼此", "报名时只看到人数和口味，确认出席后才显示成员卡片。"],
    ["吃完选“想不想再见”", "不打分、不写评价。双方都想再见，才成为饭友，之后一键复约。"],
  ];
  return (
    <div className="pt-6">
      <p className="chip mb-4">悉尼中国留学生的约饭工具</p>
      <h1 className="h-display text-4xl font-bold leading-tight sm:text-5xl">
        一个人吃饭点不了几个菜，
        <br />
        <span className="text-chili">凑一桌</span>就都能尝。
      </h1>
      <p className="mt-4 max-w-xl text-muted">
        按口味、区域和预算把人凑成 4–6 人的小饭局。吃完互相“想再见”的人成为饭友，下次直接约；
        和老朋友约饭，也可以发个投票链接到微信，大家不用注册就能选时间。
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/login" className="btn">开始约饭</Link>
        <Link href="#how" className="btn-ghost">怎么玩</Link>
      </div>
      <ol id="how" className="mt-12 grid gap-3 sm:grid-cols-2">
        {steps.map(([t, d], i) => (
          <li key={t} className="card">
            <p className="h-display text-2xl text-chili">{i + 1}</p>
            <p className="mt-1 font-semibold">{t}</p>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </li>
        ))}
      </ol>
      <p className="mt-10 text-xs text-muted">饭局只在餐厅，默认 AA。不做站内私聊，想继续联系就现场加微信。</p>
    </div>
  );
}
