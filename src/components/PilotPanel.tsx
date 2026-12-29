import Link from "next/link";
import { Section } from "./ui";
import { MIN_SAMPLE, RETURN_DAYS, STALE_DAYS, STOP, TABLE_SIZE, type pilot, type Verdict } from "@/lib/pilot";
import { SCENES } from "@/lib/templates";

const pct = (a: number, n: number) => Math.round((a / n) * 100);

const VERDICT: Record<Verdict, { text: string; className: string }> = {
  FEW: { text: "样本太少", className: "" },
  UNSURE: { text: "还分不清", className: "" },
  STOP: { text: "低于停止线", className: "bg-red-700 text-white" },
  GO: { text: "高于停止线", className: "bg-jade text-white" },
};

function Row({ title, big, state, lines }: { title: string; big: string; state?: Verdict; lines: string[] }) {
  return (
    <div className="border-t border-line py-4 first:border-0 first:pt-0 last:pb-0 sm:grid sm:grid-cols-[200px_1fr] sm:gap-6">
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="h-display mt-1 text-2xl font-bold">{big}</p>
        {state && <span className={`chip mt-1.5 ${VERDICT[state].className}`}>{VERDICT[state].text}</span>}
      </div>
      <ul className="mt-2 space-y-1 text-sm text-muted sm:mt-0">
        {lines.map((l) => <li key={l}>{l}</li>)}
      </ul>
    </div>
  );
}

/** 后台“试点该不该继续”。样本不够时只写人数，不写百分比。 */
export function PilotPanel({ data, scene }: { data: ReturnType<typeof pilot>; scene: string | null }) {
  const { tables: t, attendance: a, comeback: c } = data;
  const few = (n: number, min: number, unit: string) => (n < min ? [`满 ${min} ${unit}才显示百分比，还差 ${min - n} ${unit}。`] : []);
  const enoughTables = t.settled >= MIN_SAMPLE.tables;
  const low = pct(a.came, a.expected);
  const high = pct(a.came + a.unknown, a.expected);
  const tabs: [string | null, string][] = [[null, "全部公开局"], ...Object.entries(SCENES)];

  return (
    <Section title="试点该不该继续">
      <div className="card">
        <nav className="mb-5 grid max-w-xs grid-cols-2 gap-1 rounded-control bg-sesame p-1 text-center text-sm" aria-label="看哪些局">
          {tabs.map(([key, label]) => (
            <Link key={label} href={key ? `/admin?scene=${key}` : "/admin"} aria-current={scene === key ? "page" : undefined} className={`rounded-control-inner py-1.5 font-semibold ${scene === key ? "bg-paper shadow" : "text-muted"}`}>{label}</Link>
          ))}
        </nav>
        <div>
        <Row
          title="陌生人能不能凑满一桌"
          big={enoughTables ? `${pct(t.strangers, t.settled)}%` : `${t.strangers} / ${t.settled} 个局`}
          state={enoughTables ? undefined : "FEW"}
          lines={[
            `${t.settled} 个局有了结果，${t.full} 个凑到 ${TABLE_SIZE} 人，其中 ${t.strangers} 个靠陌生人就够。`,
            "陌生人指自己在广场看到、以前没和发起人一起参加过局的人。从邀请链接进来的不算，所以群里转发带来的陌生人会漏掉。",
            ...(t.unknown ? [`${t.unknown} 个旧局没记录加入方式，分不清。`] : []),
            ...(t.waiting ? [`${t.waiting} 个局还没到时间，先不算。`] : []),
            ...few(t.settled, MIN_SAMPLE.tables, "个局"),
          ]}
        />
        <Row
          title="到场率"
          big={a.expected < MIN_SAMPLE.attendance ? `${a.came} / ${a.expected} 人` : low === high ? `${low}%` : `${low}–${high}%`}
          state={a.verdict}
          lines={[
            `停止线：${STOP.attendance}%。`,
            `该来 ${a.expected} 人：确认到了 ${a.came}，没到 ${a.absent}，不知道 ${a.unknown}。`,
            "交过局后选择、写过收获，或有人想再见 TA，才算确认到了。",
            ...few(a.expected, MIN_SAMPLE.attendance, "人"),
          ]}
        />
        <Row
          title="两周内回来"
          big={c.eligible < MIN_SAMPLE.comeback ? `${c.back} / ${c.eligible} 人` : `${pct(c.back, c.eligible)}%`}
          state={c.verdict}
          lines={[
            `停止线：${STOP.comeback}%。`,
            `${c.eligible} 人第一次参加后已满 ${RETURN_DAYS} 天，${c.back} 人在这期间又加入、发起或参加了别的局，其中 ${c.again} 人已经又参加了一次。`,
            ...(c.waiting ? [`${c.waiting} 人还没满 ${RETURN_DAYS} 天，先不算。`] : []),
            ...few(c.eligible, MIN_SAMPLE.comeback, "人"),
          ]}
        />
        </div>
        <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">
          只算公开局，管理员自己不算在人数里。取消的，和 {STALE_DAYS} 天还没定时间的，都算没凑成。“还分不清”是说按现在的人数，真实比例在停止线上下都有可能。
          {scene && " 求职局只包括用求职模板发起的局。"}
        </p>
      </div>
    </Section>
  );
}
