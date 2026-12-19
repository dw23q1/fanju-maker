"use client";

import { useState } from "react";
import { createMeetup } from "@/app/actions";
import { SubmitButton } from "./SubmitButton";
import { AddressInput } from "./AddressInput";
import { SlotGrid } from "./SlotGrid";
import { Avatar } from "./ui";

type Props = {
  categories: readonly { key: string; zh: string }[];
  defaultCategory?: string;
  friends: { id: string; nickname: string; avatarUrl: string | null }[];
  preselected: string[];
  defaultPrivate: boolean;
  defaultTitle?: string;
  defaultRestaurant?: string;
  defaultAddress?: string;
};

export function NewMeetupForm(p: Props) {
  const [timeMode, setTimeMode] = useState<"fixed" | "poll" | "flex">(p.defaultPrivate ? "poll" : "fixed");
  const [options, setOptions] = useState(["", ""]);
  const [isPublic, setIsPublic] = useState(!p.defaultPrivate);
  const [category, setCategory] = useState(p.defaultCategory ?? "FOOD");
  const [online, setOnline] = useState(false);

  return (
    <form action={createMeetup} className="space-y-6">
      <fieldset className="card space-y-4">
        <legend className="px-1 text-sm font-bold text-chili">做什么、在哪</legend>
        <div>
          <p className="label">分类</p>
          <input type="hidden" name="category" value={category} />
          <div className="flex flex-wrap gap-2">
            {p.categories.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-pressed={category === c.key}
                onClick={() => setCategory(c.key)}
                className={`rounded-full px-4 py-2 text-sm ${category === c.key ? "bg-ink font-bold text-white" : "bg-sesame text-ink"}`}
              >
                {c.zh}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="title">标题</label>
          <input id="title" name="title" required maxLength={40} defaultValue={p.defaultTitle} placeholder="周五 CBD 川菜局，能吃辣的来 / 期末周图书馆互相监督" className="field" />
          <p className="mt-1 text-xs text-muted">标题或说明里有中文，就只出现在中文广场；全英文就只出现在英文广场。</p>
        </div>
        <div>
          <input type="hidden" name="isOnline" value={online ? "1" : ""} />
          <div className="grid grid-cols-2 gap-2 rounded-full bg-sesame p-1 text-sm">
            {[false, true].map((v) => (
              <button key={String(v)} type="button" aria-pressed={online === v} onClick={() => setOnline(v)} className={`rounded-full py-2 font-semibold ${online === v ? "bg-paper shadow" : "text-muted"}`}>
                {v ? "线上" : "线下"}
              </button>
            ))}
          </div>
        </div>
        {online ? (
          <div>
            <label className="label" htmlFor="restaurant">平台</label>
            <input id="restaurant" name="restaurant" required maxLength={60} placeholder="Zoom / 腾讯会议 / Discord" className="field" />
            <p className="mt-1 text-xs text-muted">会议链接请在活动页的留言板里发给已报名的人。</p>
          </div>
        ) : (
          <AddressInput defaultName={p.defaultRestaurant} defaultAddress={p.defaultAddress} />
        )}
        <div className="sm:w-1/3">
          <label className="label" htmlFor="maxSize">人数上限</label>
          <select id="maxSize" name="maxSize" defaultValue="" className="field">
            <option value="">不限</option>
            {[2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((n) => <option key={n} value={n}>{n} 人</option>)}
          </select>
        </div>
        <p className="text-xs text-muted">人够了随时可以发车；不手动发车的话，开始前 2 小时自动发车。有花费默认 AA。</p>
      </fieldset>

      <fieldset className="card space-y-4">
        <legend className="px-1 text-sm font-bold text-chili">什么时候</legend>
        <input type="hidden" name="timeMode" value={timeMode} />
        <div className="grid grid-cols-3 gap-1 rounded-full bg-sesame p-1 text-sm">
          {(["fixed", "poll", "flex"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={timeMode === m} onClick={() => setTimeMode(m)} className={`rounded-full py-2 font-semibold ${timeMode === m ? "bg-paper shadow" : "text-muted"}`}>
              {m === "fixed" ? "时间已定" : m === "poll" ? "投票选时间" : "人齐再定"}
            </button>
          ))}
        </div>
        {timeMode === "flex" ? (
          <div>
            <p className="label">你方便的时段（可多选）</p>
            <SlotGrid />
            <p className="mt-3 text-xs leading-relaxed text-muted">帖子长期有效，加入的人只能在这些时段里选自己方便的。人差不多了你再发车，发车时一起定具体时间。</p>
          </div>
        ) : timeMode === "fixed" ? (
          <div>
            <label className="label" htmlFor="startsAt">开始时间（悉尼时间）</label>
            <input id="startsAt" name="startsAt" type="datetime-local" required className="field" />
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-muted">列几个候选时间，把链接发到微信，大家不用注册就能勾选；你再选定一个。</p>
            {options.map((v, i) => (
              <div key={i} className="flex gap-2">
                <input
                  name="option"
                  type="datetime-local"
                  required={i < 2}
                  value={v}
                  onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
                  className="field"
                />
                {options.length > 2 && (
                  <button type="button" className="btn-ghost" onClick={() => setOptions(options.filter((_, j) => j !== i))}>删</button>
                )}
              </div>
            ))}
            {options.length < 8 && (
              <button type="button" className="btn-link" onClick={() => setOptions([...options, ""])}>+ 再加一个时间</button>
            )}
          </div>
        )}
      </fieldset>

      <fieldset className="card space-y-4">
        <legend className="px-1 text-sm font-bold text-chili">谁能来</legend>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="isPublic" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="mt-1 size-4 accent-chili" />
          <span>
            <span className="font-semibold">在广场公开，空位开放给陌生人</span>
            <span className="block text-sm text-muted">不勾选就是熟人局：只有你邀请的饭友和拿到邀请链接的人能看到。</span>
          </span>
        </label>
        {p.friends.length > 0 ? (
          <div>
            <p className="label">邀请饭友</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {p.friends.map((f) => (
                <label key={f.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 has-[:checked]:border-chili has-[:checked]:bg-orange-50">
                  <input type="checkbox" name="invite" value={f.id} defaultChecked={p.preselected.includes(f.id)} className="accent-chili" />
                  <Avatar name={f.nickname} url={f.avatarUrl} size={28} />
                  <span className="text-sm">{f.nickname}</span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">还没有饭友。吃完饭双方都选“想再见”，就会出现在这里。</p>
        )}
        <p className="text-xs text-muted">发起后会生成邀请链接，可以发到微信群邀请任何人。</p>
      </fieldset>

      <div>
        <label className="label" htmlFor="note">补充说明（选填）</label>
        <textarea id="note" name="note" rows={2} maxLength={200} className="field" placeholder="已订 6 人位 / 新手也欢迎 / 结束后可以去喝奶茶" />
      </div>

      <SubmitButton className="btn w-full py-3">发起</SubmitButton>
    </form>
  );
}
