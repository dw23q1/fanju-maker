"use client";

import { useState } from "react";
import { createMeetup } from "@/app/actions";
import { SubmitButton } from "./SubmitButton";
import { AddressInput } from "./AddressInput";
import { DayCircles } from "./DayCircles";
import { Avatar } from "./ui";
import { CoverPicker } from "./CoverPicker";
import { parseLocal } from "@/lib/time";
import { ActivityCard } from "./ActivityCard";
import { NOTE_MAX, TEMPLATES, templateOf, TITLE_MAX } from "@/lib/templates";

type Props = {
  lang: "zh" | "en";
  categories: readonly { key: string; zh: string; en: string }[];
  defaultCategory?: string;
  /** 从示例帖子点“发起类似的局”进来时，直接套用这个模板 */
  defaultTemplate?: string;
  friends: { id: string; nickname: string; avatarUrl: string | null }[];
  preselected: string[];
  defaultPrivate: boolean;
  defaultTitle?: string;
  defaultRestaurant?: string;
  defaultAddress?: string;
  /** 资料里“常有空的时间”，人齐再定时默认点亮 */
  prefDays: number[];
  prefBands: number[];
  me: { nickname: string | null; avatarUrl: string | null };
};

const COPY = {
  zh: {
    template: "从模板开始（选填）",
    templateHint: "选一个就会填好标题、分类、人数和流程，每一项都能改。再点一次恢复原来的内容。",
    what: "做什么、在哪",
    category: "分类",
    title: "标题",
    titlePh: "简历互改，带一份打印的来 / 模拟面试，轮流当面试官",
    offline: "线下",
    online: "线上",
    platform: "平台",
    platformPh: "Zoom / 腾讯会议 / Discord",
    platformHint: "会议链接请在活动页的留言板里发给已报名的人。",
    maxSize: "人数上限",
    noLimit: "不限",
    people: (n: number) => `${n} 人`,
    sizeHint: "人够了随时可以发车；不手动发车的话，开始前 2 小时自动发车。有花费默认 AA。",
    when: "什么时候",
    fixed: "时间已定",
    flex: "人齐再定",
    flexLabel: "你方便的时间",
    flexPref: "已按你资料里的常有空时间填好，可以改。",
    flexPick: "点圆圈选星期，再选时段。",
    flexHint: "帖子长期有效，人差不多了你再发车，发车时一起定具体时间。",
    startsAt: "开始时间（悉尼时间）",
    who: "谁能来",
    public: "在广场公开，空位开放给陌生人",
    publicHint: "不勾选就是熟人局：只有你邀请的朋友和拿到邀请链接的人能看到。",
    invite: "邀请朋友",
    noFriends: "还没有搭子。一起参加过一个局、双方都选“想再见”，就会出现在这里。",
    linkHint: "发起后会生成邀请链接，可以发到微信群邀请任何人。",
    note: "补充说明（选填）",
    notePh: "已订 6 人位 / 新手也欢迎 / 结束后可以去喝奶茶",
    submit: "发起",
    preview: "广场上的样子",
    previewTitle: "你的标题",
    previewPlace: "地点",
  },
  en: {
    template: "Start from a template (optional)",
    templateHint: "Fills in the title, category, group size and a rough agenda. You can change all of it. Tap again to undo.",
    what: "What and where",
    category: "Category",
    title: "Title",
    titlePh: "Swap resumes over coffee / Mock interviews before finals",
    offline: "In person",
    online: "Online",
    platform: "Platform",
    platformPh: "Zoom / Teams / Discord",
    platformHint: "Share the meeting link with people who joined, on the post's message board.",
    maxSize: "Max people",
    noLimit: "No limit",
    people: (n: number) => `${n}`,
    sizeHint: "Call it on whenever enough people join. If you don't, it starts automatically 2 hours before. Costs are split by default.",
    when: "When",
    fixed: "Time is set",
    flex: "Decide later",
    flexLabel: "When you're free",
    flexPref: "Filled in from your usual free times. Change it if you like.",
    flexPick: "Tap the days, then pick times of day.",
    flexHint: "The post stays up. When enough people join, you pick the exact time.",
    startsAt: "Start time (Sydney)",
    who: "Who can join",
    public: "Show it in the feed, open to new people",
    publicHint: "Untick for a friends-only plan: only people you invite or who have the link can see it.",
    invite: "Invite friends",
    noFriends: "No friends here yet. After a plan, if you both pick “meet again”, they'll show up here.",
    linkHint: "You'll get an invite link to share anywhere.",
    note: "Notes (optional)",
    notePh: "Table for 6 booked / beginners welcome / bubble tea after",
    submit: "Post",
    preview: "How it looks in the feed",
    previewTitle: "Your title",
    previewPlace: "Place",
  },
};

export function NewMeetupForm(p: Props) {
  const C = COPY[p.lang];
  const hasPref = p.prefDays.length > 0 && p.prefBands.length > 0;
  const [timeMode, setTimeMode] = useState<"fixed" | "flex">("flex");
  const [isPublic, setIsPublic] = useState(!p.defaultPrivate);
  // 套用模板 = 一次替换这四项；before 记住套用前的内容，再点一次同一个模板就恢复
  const fromTemplate = (key?: string | null) => {
    const tpl = templateOf(key);
    return tpl ? { title: tpl[p.lang].title, category: tpl.category as string, maxSize: String(tpl.maxSize), note: tpl[p.lang].note } : null;
  };
  const blank = { title: p.defaultTitle ?? "", category: p.defaultCategory ?? "FOOD", maxSize: "", note: "" };
  const [draft, setDraft] = useState(fromTemplate(p.defaultTemplate) ?? blank);
  const [before, setBefore] = useState(blank);
  const [templateKey, setTemplateKey] = useState(templateOf(p.defaultTemplate)?.key ?? "");
  const { title, category, maxSize, note } = draft;
  const edit = (part: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...part }));
  const pickTemplate = (key: string) => {
    if (key === templateKey) {
      setDraft(before);
      setTemplateKey("");
      return;
    }
    // 当前内容不是某个模板的原文，说明有自己写的东西，先记下来
    if (JSON.stringify(draft) !== JSON.stringify(fromTemplate(templateKey))) setBefore(draft);
    setDraft(fromTemplate(key)!);
    setTemplateKey(key);
  };
  const [online, setOnline] = useState(false);
  const [cover, setCover] = useState("");
  const [place, setPlace] = useState(p.defaultRestaurant ?? "");
  const cross = (days: number[], bands: number[]) => JSON.stringify(days.flatMap((d) => bands.map((b) => `${d}-${b}`)));
  const [slotsJson, setSlotsJson] = useState(cross(p.prefDays, p.prefBands));
  const [startsAt, setStartsAt] = useState("");

  return (
    <form
      action={createMeetup}
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start"
      onChange={(e) => {
        const el = e.target as unknown as HTMLInputElement;
        if (el.name === "address" || el.name === "restaurant") setPlace(el.value.split(",")[0].trim());
        if (el.name === "startsAt") setStartsAt(el.value);
        if (el.name === "day" || el.name === "band") {
          const fd = new FormData(e.currentTarget);
          setSlotsJson(cross(fd.getAll("day").map(Number), fd.getAll("band").map(Number)));
        }
      }}
    >
      <aside className="order-last hidden lg:sticky lg:top-24 lg:block">
        <p className="mb-3 text-sm font-bold text-muted">{C.preview}</p>
        <div className="pointer-events-none mx-auto max-w-[220px] select-none lg:max-w-[280px]" aria-hidden>
          <ActivityCard
            lang={p.lang}
            className=""
            ratio="4 / 5"
            m={{
              id: "preview",
              title: title || C.previewTitle,
              category,
              isOnline: online,
              restaurant: place || C.previewPlace,
              area: "",
              startsAt: timeMode === "fixed" && startsAt ? parseLocal(startsAt) : null,
              flexSlots: timeMode === "flex" ? slotsJson : null,
              coverSrc: cover || null,
              host: p.me,
              people: [p.me],
            }}
          />
        </div>
      </aside>
      <div className="space-y-6">
      <fieldset className="card">
        <legend className="px-1 text-sm font-bold text-chili">{C.template}</legend>
        <input type="hidden" name="templateKey" value={templateKey} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TEMPLATES.map((x) => (
            <button
              key={x.key}
              type="button"
              aria-pressed={templateKey === x.key}
              onClick={() => pickTemplate(x.key)}
              className={`rounded-control border px-3 py-2.5 text-left transition ${templateKey === x.key ? "border-chili bg-accent-soft" : "border-line bg-paper hover:bg-sesame"}`}
            >
              <span className="block text-sm font-semibold">{x[p.lang].name}</span>
              <span className="mt-0.5 block text-xs text-muted">{x[p.lang].hint}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{C.templateHint}</p>
      </fieldset>

      <fieldset className="card space-y-4">
        <legend className="px-1 text-sm font-bold text-chili">{C.what}</legend>
        <div>
          <p className="label">{C.category}</p>
          <input type="hidden" name="category" value={category} />
          <div className="flex flex-wrap gap-2">
            {p.categories.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-pressed={category === c.key}
                onClick={() => edit({ category: c.key })}
                className={`rounded-control px-4 py-2 text-sm ${category === c.key ? "bg-ink font-bold text-white" : "bg-sesame text-ink"}`}
              >
                {c[p.lang]}
              </button>
            ))}
          </div>
        </div>
        <CoverPicker lang={p.lang} value={cover} onChange={setCover} />
        <div>
          <label className="label" htmlFor="title">{C.title}</label>
          <input id="title" name="title" required maxLength={TITLE_MAX} value={title} onChange={(e) => edit({ title: e.target.value })} placeholder={C.titlePh} className="field" />
        </div>
        <div>
          <input type="hidden" name="isOnline" value={online ? "1" : ""} />
          <div className="grid grid-cols-2 gap-2 rounded-control bg-sesame p-1 text-sm">
            {[false, true].map((v) => (
              <button key={String(v)} type="button" aria-pressed={online === v} onClick={() => setOnline(v)} className={`rounded-control-inner py-2 font-semibold ${online === v ? "bg-paper shadow" : "text-muted"}`}>
                {v ? C.online : C.offline}
              </button>
            ))}
          </div>
        </div>
        {online ? (
          <div>
            <label className="label" htmlFor="restaurant">{C.platform}</label>
            <input id="restaurant" name="restaurant" required maxLength={60} placeholder={C.platformPh} className="field" />
            <p className="mt-1 text-xs text-muted">{C.platformHint}</p>
          </div>
        ) : (
          <AddressInput lang={p.lang} defaultName={p.defaultRestaurant} defaultAddress={p.defaultAddress} />
        )}
        <div className="sm:w-1/3">
          <label className="label" htmlFor="maxSize">{C.maxSize}</label>
          <select id="maxSize" name="maxSize" value={maxSize} onChange={(e) => edit({ maxSize: e.target.value })} className="field">
            <option value="">{C.noLimit}</option>
            {[2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((n) => <option key={n} value={n}>{C.people(n)}</option>)}
          </select>
        </div>
        <p className="text-xs text-muted">{C.sizeHint}</p>
      </fieldset>

      <fieldset className="card space-y-5">
        <legend className="px-1 text-sm font-bold text-chili">{C.when}</legend>
        <input type="hidden" name="timeMode" value={timeMode} />
        <div className="grid grid-cols-2 gap-1 rounded-control bg-sesame p-1 text-sm">
          {(["fixed", "flex"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={timeMode === m} onClick={() => setTimeMode(m)} className={`rounded-control-inner py-2 font-semibold ${timeMode === m ? "bg-paper shadow" : "text-muted"}`}>
              {m === "fixed" ? C.fixed : C.flex}
            </button>
          ))}
        </div>
        {timeMode === "flex" ? (
          <div>
            <p className="text-[15px] font-bold">{C.flexLabel}</p>
            <p className="mb-4 mt-0.5 text-xs text-muted">{hasPref ? C.flexPref : C.flexPick}</p>
            <DayCircles lang={p.lang} selectedDays={p.prefDays} selectedBands={p.prefBands} size="lg" />
            <p className="mt-4 text-xs leading-relaxed text-muted">{C.flexHint}</p>
          </div>
        ) : (
          <div>
            <label className="label" htmlFor="startsAt">{C.startsAt}</label>
            <input id="startsAt" name="startsAt" type="datetime-local" required className="field" />
          </div>
        )}
      </fieldset>

      <fieldset className="card space-y-4">
        <legend className="px-1 text-sm font-bold text-chili">{C.who}</legend>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="isPublic" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="mt-1 size-4 accent-chili" />
          <span>
            <span className="font-semibold">{C.public}</span>
            <span className="block text-sm text-muted">{C.publicHint}</span>
          </span>
        </label>
        {p.friends.length > 0 ? (
          <div>
            <p className="label">{C.invite}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {p.friends.map((f) => (
                <label key={f.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 has-[:checked]:border-chili has-[:checked]:bg-accent-soft">
                  <input type="checkbox" name="invite" value={f.id} defaultChecked={p.preselected.includes(f.id)} className="accent-chili" />
                  <Avatar name={f.nickname} url={f.avatarUrl} size={28} />
                  <span className="text-sm">{f.nickname}</span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">{C.noFriends}</p>
        )}
        <p className="text-xs text-muted">{C.linkHint}</p>
      </fieldset>

      <div>
        <label className="label" htmlFor="note">{C.note}</label>
        <textarea id="note" name="note" rows={note.length > 60 ? 8 : 2} maxLength={NOTE_MAX} value={note} onChange={(e) => edit({ note: e.target.value })} className="field" placeholder={C.notePh} />
      </div>

      <SubmitButton className="btn w-full py-3">{C.submit}</SubmitButton>
      </div>
    </form>
  );
}
