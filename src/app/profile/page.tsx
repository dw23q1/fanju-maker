import { saveProfile } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { AvatarPicker } from "@/components/AvatarPicker";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { AGE_RANGES, AREAS, CUISINES, TAG_SUGGESTIONS } from "@/lib/constants";
import { parseList } from "@/lib/json";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const user = await requireUser("/profile");
  const next = params.next?.startsWith("/") ? params.next : "/meetups";
  const cuisines = parseList(user.cuisines);
  const areas = parseList(user.areas);
  return (
    <div>
      <h1 className="h-display mb-1 text-3xl font-bold">我的资料</h1>
      <p className="mb-5 text-sm text-muted">
        {params.need ? "第一次使用，先上传一张本人照片、把资料填完整。" : ""}成局后同桌的人会看到你的卡片；报名阶段别人只看到你的年龄段和口味。
      </p>
      <Notice params={params} />
      <form action={saveProfile} className="space-y-8">
        <input type="hidden" name="next" value={next} />
        <fieldset className="card space-y-4">
          <legend className="px-1 text-sm font-bold text-chili">基本资料（必填）</legend>
          <AvatarPicker name={user.nickname ?? ""} initial={user.avatarUrl} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="nickname">昵称</label>
              <input id="nickname" name="nickname" required maxLength={20} defaultValue={user.nickname ?? ""} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="ageRange">年龄段</label>
              <select id="ageRange" name="ageRange" required defaultValue={user.ageRange ?? ""} className="field">
                <option value="" disabled>请选择</option>
                {AGE_RANGES.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="bio">一句话介绍</label>
            <input id="bio" name="bio" required maxLength={80} defaultValue={user.bio ?? ""} placeholder="UNSW 商科大二，刚来悉尼半年，想找人一起探店" className="field" />
          </div>
          <div>
            <label className="label" htmlFor="tags">兴趣标签（至少 3 个，用逗号或空格分隔）</label>
            <input id="tags" name="tags" required defaultValue={parseList(user.tags).join("，")} placeholder="桌游，摄影，徒步" className="field" />
            <p className="mt-1.5 text-xs text-muted">可以参考：{TAG_SUGGESTIONS.join(" · ")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="school">学校（选填）</label>
              <input id="school" name="school" defaultValue={user.school ?? ""} placeholder="UNSW / USYD / UTS / MQ" className="field" />
            </div>
            <div>
              <label className="label" htmlFor="major">专业（选填）</label>
              <input id="major" name="major" defaultValue={user.major ?? ""} className="field" />
            </div>
          </div>
        </fieldset>

        <fieldset className="card space-y-4">
          <legend className="px-1 text-sm font-bold text-chili">餐厅偏好</legend>
          <div>
            <p className="label">喜欢的菜系（多选）</p>
            <div className="flex flex-wrap gap-2">
              {CUISINES.map((c) => (
                <label key={c} className="cursor-pointer">
                  <input type="checkbox" name="cuisines" value={c} defaultChecked={cuisines.includes(c)} className="peer sr-only" />
                  <span className="chip px-3 py-1 text-sm peer-checked:bg-chili peer-checked:text-white">{c}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="dietary">忌口</label>
            <input id="dietary" name="dietary" defaultValue={user.dietary ?? ""} placeholder="不吃香菜 / 清真 / 海鲜过敏" className="field" />
          </div>
          <div>
            <label className="label" htmlFor="favRestaurants">收藏的餐厅（每行一家）</label>
            <textarea id="favRestaurants" name="favRestaurants" rows={3} defaultValue={parseList(user.favRestaurants).join("\n")} className="field" />
          </div>
        </fieldset>

        <fieldset className="card space-y-4">
          <legend className="px-1 text-sm font-bold text-chili">区域与预算</legend>
          <div>
            <p className="label">常去的区域（多选）</p>
            <div className="flex flex-wrap gap-2">
              {AREAS.map((a) => (
                <label key={a} className="cursor-pointer">
                  <input type="checkbox" name="areas" value={a} defaultChecked={areas.includes(a)} className="peer sr-only" />
                  <span className="chip px-3 py-1 text-sm peer-checked:bg-jade peer-checked:text-white">{a}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="budgetMin">人均最低 $</label>
              <input id="budgetMin" name="budgetMin" type="number" min={0} defaultValue={user.budgetMin ?? ""} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="budgetMax">人均最高 $</label>
              <input id="budgetMax" name="budgetMax" type="number" min={0} defaultValue={user.budgetMax ?? ""} className="field" />
            </div>
          </div>
          <p className="text-xs text-muted">现阶段这些偏好只用来给饭局排序，不会把你挡在饭局外面。</p>
        </fieldset>

        <fieldset className="card">
          <legend className="px-1 text-sm font-bold text-chili">通知</legend>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="emailNotify" defaultChecked={user.emailNotify} className="mt-1 size-4 accent-chili" />
            <span>
              <span className="font-semibold">接收邮件通知</span>
              <span className="block text-sm text-muted">成局、定时间、饭友邀请、饭后提醒。{user.email ? `发到 ${user.email}` : "你的账号没有邮箱，收不到邮件。"}</span>
            </span>
          </label>
        </fieldset>

        <SubmitButton className="btn w-full py-3">保存</SubmitButton>
      </form>
    </div>
  );
}
