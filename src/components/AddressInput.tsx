"use client";

import { useEffect, useRef, useState } from "react";
import type { Suggestion } from "@/lib/places";

const newToken = () => crypto.randomUUID();

/** 地址输入：配置了 Google 地图密钥时边输边出地点建议；没配置时就是普通输入框。 */
export function AddressInput({
  defaultName = "",
  defaultAddress = "",
  lang = "zh",
}: {
  lang?: "zh" | "en";
  defaultName?: string;
  defaultAddress?: string;
}) {
  const [text, setText] = useState(
    defaultAddress
      ? defaultName && !defaultAddress.startsWith(defaultName)
        ? `${defaultName}, ${defaultAddress}`
        : defaultAddress
      : "",
  );
  const [picked, setPicked] = useState<{
    name: string;
    address: string;
    area: string;
  } | null>(null);
  const [list, setList] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const token = useRef(newToken());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function onChange(v: string) {
    setText(v);
    setPicked(null);
    if (timer.current) clearTimeout(timer.current);
    if (v.trim().length < 2) return setList([]);
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch(
          `/api/places/autocomplete?q=${encodeURIComponent(v)}&s=${token.current}`,
        );
        const d = (await r.json()) as { suggestions: Suggestion[] };
        setList(d.suggestions ?? []);
        setActive(0);
        setOpen(true);
      } catch {
        setList([]);
      }
    }, 250);
  }

  async function choose(s: Suggestion) {
    setOpen(false);
    setText(s.secondary ? `${s.name}, ${s.secondary}` : s.name);
    try {
      const r = await fetch(
        `/api/places/details?id=${encodeURIComponent(s.id)}&s=${token.current}&name=${encodeURIComponent(s.name)}`,
      );
      if (r.ok) {
        const d = (await r.json()) as {
          name: string;
          address: string;
          area: string;
        };
        setPicked(d);
        setText(
          d.address.startsWith(d.name) ? d.address : `${d.name}, ${d.address}`,
        );
      }
    } finally {
      token.current = newToken(); // 选定后会话结束
    }
  }

  return (
    <div>
      <label className="label" htmlFor="address">
        {lang === "en" ? "Address" : "地址"}
      </label>
      <div className="relative">
        <input
          id="address"
          name="address"
          required
          maxLength={160}
          autoComplete="off"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => list.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!open || !list.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((active + 1) % list.length);
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((active - 1 + list.length) % list.length);
            }
            if (e.key === "Enter") {
              e.preventDefault();
              choose(list[active]);
            }
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={lang === "en" ? "Type a place or address, e.g. Fisher Library" : "输入地点名或地址，比如 Fisher Library"}
          className="field"
          role="combobox"
          aria-expanded={open}
          aria-controls="address-list"
        />
        <input type="hidden" name="placeName" value={picked?.name ?? ""} />
        <input
          type="hidden"
          name="placeAddress"
          value={picked?.address ?? ""}
        />
        <input type="hidden" name="placeArea" value={picked?.area ?? ""} />
        {open && list.length > 0 && (
          <ul
            id="address-list"
            role="listbox"
            className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-2xl border border-line bg-paper py-1 shadow-lg"
          >
            {list.map((s, i) => (
              <li key={s.id} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(s)}
                  onMouseEnter={() => setActive(i)}
                  className={`block w-full px-4 py-2.5 text-left ${i === active ? "bg-sesame" : ""}`}
                >
                  <span className="block text-sm font-semibold">{s.name}</span>
                  {s.secondary && (
                    <span className="block truncate text-xs text-muted">
                      {s.secondary}
                    </span>
                  )}
                </button>
              </li>
            ))}
            <li className="px-4 pb-1 pt-2 text-right text-[10px] text-muted">
              {lang === "en" ? "Powered by Google Maps" : "Google 地图提供"}
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
