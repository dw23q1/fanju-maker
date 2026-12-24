"use client";

import { useState } from "react";
import { MAX_TAGS, MIN_TAGS, TAG_SUGGESTIONS, TAG_SUGGESTIONS_EN } from "@/lib/constants";
import { ME } from "@/lib/meText";

/** 兴趣标签：点选，也可以自己写。提交一个逗号分隔的 tags 字段，服务端不用改。 */
export function TagPicker({ initial, lang }: { initial: string[]; lang: "zh" | "en" }) {
  const T = ME[lang].profile;
  const [picked, setPicked] = useState(initial);
  const [draft, setDraft] = useState("");
  const full = picked.length >= MAX_TAGS;
  const all = [...new Set([...(lang === "en" ? TAG_SUGGESTIONS_EN : TAG_SUGGESTIONS), ...initial, ...picked])];
  const toggle = (tag: string) => setPicked((p) => (p.includes(tag) ? p.filter((x) => x !== tag) : p.length < MAX_TAGS ? [...p, tag] : p));
  function add() {
    // 逗号和空格是分隔符，不能出现在标签里
    const tag = draft.replace(/[,，、\s]+/g, "").slice(0, 12);
    if (tag && !picked.includes(tag)) toggle(tag);
    setDraft("");
  }
  return (
    <div>
      <input type="hidden" name="tags" value={picked.join(",")} />
      <div role="group" aria-labelledby="tags-label" className="flex flex-wrap gap-2">
        {all.map((tag) => {
          const on = picked.includes(tag);
          return (
            <button key={tag} type="button" aria-pressed={on} disabled={full && !on} onClick={() => toggle(tag)} className={`rounded-full px-3.5 py-1.5 text-sm transition disabled:opacity-40 ${on ? "bg-ink font-bold text-white" : "bg-sesame text-ink hover:bg-line"}`}>
              {tag}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="w-44"><input value={draft} disabled={full} maxLength={12} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); add(); } }} placeholder={T.tagAdd} aria-label={T.tagAdd} className="field" /></span>
        <button type="button" onClick={add} disabled={full || !draft.trim()} className="btn-ghost shrink-0 whitespace-nowrap disabled:opacity-40">{T.tagAddBtn}</button>
        <span aria-live="polite" className={`text-sm ${picked.length < MIN_TAGS ? "text-chili" : "text-muted"}`}>{T.tagsHint(picked.length, MIN_TAGS, MAX_TAGS)}</span>
      </div>
    </div>
  );
}
