import Link from "next/link";
import { saveProfile } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { AvatarPicker } from "@/components/AvatarPicker";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { TagPicker } from "@/components/TagPicker";
import { AGE_RANGES } from "@/lib/constants";
import { getLang } from "@/lib/i18n";
import { safePath } from "@/lib/profile";
import { ME } from "@/lib/meText";
import { parseList } from "@/lib/json";
import { DayCircles } from "@/components/DayCircles";
import { bandsOf, daysOf, parseSlots } from "@/lib/slots";

// 资料页只留基本资料和兴趣标签（Daniel 2026-12-18：去掉菜系、人均预算等）
export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const user = await requireUser("/profile");
  const lang = await getLang();
  const T = ME[lang].profile;
  const next = safePath(params.next);
  const field = "field h-12 text-base";
  const label = "mb-2 block text-[15px] font-bold";
  const pref = parseSlots(user.prefSlots);
  return (
    <div className="pt-2">
      <h1 className="text-[34px] font-black leading-tight">{params.need ? T.first : T.mine}</h1>
      <p className="mt-2 text-base text-muted">
        {params.need ? T.firstSub : T.mineSub}
      </p>
      <div className="mt-4">
        <Notice params={params} lang={lang} />
      </div>
      <form action={saveProfile} className="panel mt-6 grid gap-10 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_240px] md:gap-12">
        <input type="hidden" name="next" value={next} />
        <div className="space-y-6 md:order-1">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="nickname">{T.nickname}</label>
              <input id="nickname" name="nickname" required maxLength={20} defaultValue={user.nickname ?? ""} className={field} />
            </div>
            <div>
              <label className={label} htmlFor="ageRange">{T.age}</label>
              <select id="ageRange" name="ageRange" required defaultValue={user.ageRange ?? ""} className={field}>
                <option value="" disabled>{T.choose}</option>
                {AGE_RANGES.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={label} htmlFor="bio">{T.bio}</label>
            <input id="bio" name="bio" required maxLength={80} defaultValue={user.bio ?? ""} placeholder={T.bioPh} className={field} />
          </div>
          <div>
            <p id="tags-label" className={label}>{T.tags}</p>
            <TagPicker initial={parseList(user.tags)} lang={lang} />
          </div>
          <div>
            <p className={label}>{T.free}</p>
            <p className="-mt-1 mb-3 text-sm text-muted">{T.freeSub}</p>
            <DayCircles lang={lang} prefix="pref" selectedDays={daysOf(pref)} selectedBands={bandsOf(pref)} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="school">{T.school}</label>
              <input id="school" name="school" defaultValue={user.school ?? ""} placeholder="UNSW / USYD / UTS / MQ" className={field} />
            </div>
            <div>
              <label className={label} htmlFor="major">{T.major}</label>
              <input id="major" name="major" defaultValue={user.major ?? ""} className={field} />
            </div>
          </div>
        </div>
        {/* 右栏：头像、邮件通知、保存放在一起 */}
        <div className="flex flex-col gap-6 md:order-2 md:border-l md:border-line md:pl-10">
          <AvatarPicker name={user.nickname ?? ""} initial={user.avatarUrl} lang={lang} large />
          <div className="mt-auto flex flex-col gap-6 pt-6">
            <label className="flex items-start gap-3">
              <input type="checkbox" name="emailNotify" defaultChecked={user.emailNotify} className="mt-1 size-4 accent-chili" />
              <span className="text-[15px]">
                {T.notify}
                <span className="block text-sm text-muted">{user.email ? T.notifyTo(user.email) : T.noEmail}</span>
              </span>
            </label>
            <SubmitButton className="btn h-12 w-full text-base">{T.save}</SubmitButton>
          </div>
        </div>
      </form>
      <p className="mt-6 text-center"><Link href="/account" className="btn-link">{lang === "en" ? "Delete my account" : "注销账号"}</Link></p>
    </div>
  );
}
