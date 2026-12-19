import { saveProfile } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { AvatarPicker } from "@/components/AvatarPicker";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { AGE_RANGES, TAG_SUGGESTIONS } from "@/lib/constants";
import { parseList } from "@/lib/json";
import { DayCircles } from "@/components/DayCircles";
import { bandsOf, daysOf, parseSlots } from "@/lib/slots";

// 资料页只留基本资料和兴趣标签（Daniel 2026-12-18：去掉菜系、人均预算等）
export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const user = await requireUser("/profile");
  const next = params.next?.startsWith("/") ? params.next : "/meetups";
  const field = "field h-12 text-base";
  const label = "mb-2 block text-[15px] font-bold";
  const pref = parseSlots(user.prefSlots);
  return (
    <div className="pt-2">
      <h1 className="text-[34px] font-black leading-tight">{params.need ? "先介绍一下你自己" : "我的资料"}</h1>
      <p className="mt-2 text-base text-muted">
        {params.need ? "第一次使用，上传一张本人照片，再填几项基本资料。" : "成局后同一个局的人会看到你的资料。"}
      </p>
      <div className="mt-4">
        <Notice params={params} />
      </div>
      <form action={saveProfile} className="mt-8 grid gap-10 md:grid-cols-[minmax(0,1fr)_240px] md:gap-12">
        <input type="hidden" name="next" value={next} />
        <div className="space-y-6 md:order-1">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="nickname">昵称</label>
              <input id="nickname" name="nickname" required maxLength={20} defaultValue={user.nickname ?? ""} className={field} />
            </div>
            <div>
              <label className={label} htmlFor="ageRange">年龄段</label>
              <select id="ageRange" name="ageRange" required defaultValue={user.ageRange ?? ""} className={field}>
                <option value="" disabled>请选择</option>
                {AGE_RANGES.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={label} htmlFor="bio">一句话介绍</label>
            <input id="bio" name="bio" required maxLength={80} defaultValue={user.bio ?? ""} placeholder="UNSW 商科大二，刚来悉尼半年，想找人一起探店" className={field} />
          </div>
          <div>
            <label className={label} htmlFor="tags">兴趣标签（至少 3 个，用逗号或空格分隔）</label>
            <input id="tags" name="tags" required defaultValue={parseList(user.tags).join("，")} placeholder="桌游，摄影，徒步" className={field} />
            <p className="mt-2 text-sm leading-relaxed text-muted">可以参考：{TAG_SUGGESTIONS.join("、")}</p>
          </div>
          <div>
            <p className={label}>我常有空的时间（选填）</p>
            <p className="-mt-1 mb-3 text-sm text-muted">发起“人齐再定”的局时，会默认用这些时间，随时可以改。</p>
            <DayCircles prefix="pref" selectedDays={daysOf(pref)} selectedBands={bandsOf(pref)} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="school">学校（选填）</label>
              <input id="school" name="school" defaultValue={user.school ?? ""} placeholder="UNSW / USYD / UTS / MQ" className={field} />
            </div>
            <div>
              <label className={label} htmlFor="major">专业（选填）</label>
              <input id="major" name="major" defaultValue={user.major ?? ""} className={field} />
            </div>
          </div>
        </div>
        {/* 右栏：头像、邮件通知、保存放在一起 */}
        <div className="flex flex-col gap-6 md:order-2 md:border-l md:border-line md:pl-10">
          <AvatarPicker name={user.nickname ?? ""} initial={user.avatarUrl} large />
          <div className="mt-auto flex flex-col gap-6 pt-6">
            <label className="flex items-start gap-3">
              <input type="checkbox" name="emailNotify" defaultChecked={user.emailNotify} className="mt-1 size-4 accent-chili" />
              <span className="text-[15px]">
                接收邮件通知
                <span className="block text-sm text-muted">{user.email ? `有人加入、局要开始时发到 ${user.email}` : "你的账号没有邮箱，收不到邮件。"}</span>
              </span>
            </label>
            <SubmitButton className="btn h-12 w-full text-base">保存</SubmitButton>
          </div>
        </div>
      </form>
    </div>
  );
}
