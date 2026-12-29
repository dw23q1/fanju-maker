// 试点该不该继续：成桌、到场、两周内回来。纯函数，不碰数据库，口径都写在这里。
// 只看用户自己发起的公开局。数据里分不清的情况单独数出来，不悄悄算成好的或坏的。
import { MEAL_DURATION_HOURS, MIN_TO_DEPART } from "./constants";
import { departureTime } from "./rules";
import { parseSlots, slotOf } from "./slots";

/** 怎么加入的：发起人 | 自己在广场看到 | 被发起人点名邀请 | 拿着邀请链接 */
export type JoinVia = "HOST" | "FEED" | "INVITE" | "LINK";

export type PilotMember = { userId: string; via: string | null; joinedAt: Date; cancelledAt: Date | null; removedAt: Date | null; slots: string | null };
export type PilotMeetup = {
  id: string;
  hostId: string;
  mode: string;
  isPublic: boolean;
  createdAt: Date;
  startsAt: Date | null;
  departedAt: Date | null;
  cancelled: boolean;
  flexSlots: string | null;
  members: PilotMember[];
};
type Input = {
  meetups: PilotMeetup[];
  /** 只统计这些局（如求职局）；“回来”看的是所有局。不传就是全部 */
  inScope?: (id: string) => boolean;
  ratings: { meetupId: string; raterId: string; rateeId: string; value: string }[];
  noShows: { meetupId: string; reportedId: string }[];
  /** 局后写过收获的人（只要知道写没写，不读内容） */
  wrote: { meetupId: string; userId: string }[];
  /** 管理员：占座位，但不算陌生人，也不算进到场和回访 */
  staff?: Set<string>;
};

const HOUR = 3600000;
const DAY = 24 * HOUR;
/** 一桌至少几个人（含发起人） */
export const TABLE_SIZE = 3;
/** “人齐再定”的局过了这么多天还没定时间，算没凑成 */
export const STALE_DAYS = 14;
export const RETURN_DAYS = 14;
/** 停止线（%）：到场低于 40、两周内回来低于 15 就该停下来重想 */
export const STOP = { attendance: 40, comeback: 15 } as const;
/** 样本少于这个数，只给人数，不给百分比 */
export const MIN_SAMPLE = { tables: 10, attendance: 20, comeback: 20 } as const;

/** 比例的 95% 区间（Wilson），0–100。样本小时区间很宽，用来避免太早下结论。 */
export function interval(hit: number, n: number): [number, number] {
  if (!n) return [0, 100];
  const z = 1.96;
  const p = hit / n;
  const mid = (p + (z * z) / (2 * n)) / (1 + (z * z) / n);
  const half = (z / (1 + (z * z) / n)) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, mid - half) * 100, Math.min(1, mid + half) * 100];
}

export type Verdict = "FEW" | "STOP" | "GO" | "UNSURE";

/** hit 是确定的，maybe 是还不知道的：全都算没有、全都算有，两头都越过停止线才下结论。 */
export function verdict(hit: number, maybe: number, n: number, line: number, min: number): Verdict {
  if (n < min) return "FEW";
  if (interval(hit + maybe, n)[1] < line) return "STOP";
  if (interval(hit, n)[0] >= line) return "GO";
  return "UNSURE";
}

const endOf = (startsAt: Date) => startsAt.getTime() + MEAL_DURATION_HOURS * HOUR;

/** 发车时在名单上的人。发车后才退出的也在，和缺席规则一致（时间不在 TA 勾过的时段里，退出不算）。 */
function roster(m: PilotMeetup) {
  const left = departureTime(m);
  if (!left) return [];
  const on = m.members.filter((x) => !x.removedAt && (!x.cancelledAt || x.cancelledAt >= left));
  if (on.length < MIN_TO_DEPART) return [];
  const excused = (x: PilotMember) => Boolean(x.cancelledAt && m.flexSlots && m.startsAt && !parseSlots(x.slots).includes(slotOf(m.startsAt)));
  return on.filter((x) => !excused(x));
}

export function pilot({ meetups, inScope = () => true, ratings, noShows, wrote, staff = new Set() }: Input, now = new Date()) {
  const scoped = meetups.filter((m) => m.mode === "USER" && m.isPublic && inScope(m.id));
  const key = (meetupId: string, userId: string) => `${meetupId}:${userId}`;
  const reported = new Set(noShows.map((r) => key(r.meetupId, r.reportedId)));
  // 只认主动的动作：自己交过局后选择、写过收获，或有人想再见 TA。
  // 表单默认选“无所谓”，“不想再见”也可能是因为没来，所以这两种不能证明对方到了。
  const seen = new Set([
    ...ratings.map((r) => key(r.meetupId, r.raterId)),
    ...ratings.filter((r) => r.value === "AGAIN").map((r) => key(r.meetupId, r.rateeId)),
    ...wrote.map((w) => key(w.meetupId, w.userId)),
  ]);
  const isAbsent = (m: PilotMeetup, x: PilotMember) => Boolean(x.cancelledAt) || reported.has(key(m.id, x.userId));

  /** 每个人实际参加过的局（没被报缺席），按时间排；所有类型的局都算 */
  const attended = new Map<string, PilotMeetup[]>();
  const over = meetups.filter((m) => !m.cancelled && m.startsAt && endOf(m.startsAt) <= now.getTime());
  for (const m of [...over].sort((a, b) => a.startsAt!.getTime() - b.startsAt!.getTime()))
    for (const x of roster(m)) if (!isAbsent(m, x)) attended.set(x.userId, [...(attended.get(x.userId) ?? []), m]);

  // 1. 成桌：有结果的局里，几个凑到了 3 人；其中几个靠陌生人就够
  const tables = { settled: 0, full: 0, strangers: 0, unknown: 0, waiting: 0 };
  for (const m of scoped) {
    const settled = m.cancelled || (m.startsAt ? m.startsAt <= now : now.getTime() - m.createdAt.getTime() >= STALE_DAYS * DAY);
    if (!settled) {
      tables.waiting++;
      continue;
    }
    tables.settled++;
    const there = m.members.filter((x) => !x.cancelledAt);
    if (m.cancelled || !m.startsAt || there.length < TABLE_SIZE) continue;
    tables.full++;
    const metHost = (id: string) => (attended.get(id) ?? []).some((e) => e.startsAt! < m.startsAt! && attended.get(m.hostId)?.includes(e));
    const others = there.filter((x) => x.userId !== m.hostId && !staff.has(x.userId) && !metHost(x.userId));
    const fromFeed = others.filter((x) => x.via === "FEED").length;
    const noRecord = others.filter((x) => x.via == null).length;
    if (fromFeed >= TABLE_SIZE - 1) tables.strangers++;
    else if (fromFeed + noRecord >= TABLE_SIZE - 1) tables.unknown++;
  }

  // 2. 到场：发车时名单上的人，分成确认到了、没到、不知道
  const attendance = { expected: 0, came: 0, absent: 0, unknown: 0 };
  for (const m of over.filter((x) => scoped.includes(x)))
    for (const x of roster(m)) {
      if (staff.has(x.userId)) continue;
      attendance.expected++;
      if (isAbsent(m, x)) attendance.absent++;
      else if (seen.has(key(m.id, x.userId))) attendance.came++;
      else attendance.unknown++;
    }

  // 3. 回来：第一次参加后满两周的人里，两周内又加入、发起或参加了另一个局的
  const comeback = { eligible: 0, back: 0, again: 0, waiting: 0 };
  const scopedIds = new Set(scoped.map((m) => m.id));
  for (const [userId, list] of attended) {
    const first = list.find((m) => scopedIds.has(m.id));
    if (staff.has(userId) || !first) continue;
    const from = first.startsAt!.getTime();
    const until = from + RETURN_DAYS * DAY;
    // 窗口最后一刻开始的局也要等它结束才知道
    if (now.getTime() < until + MEAL_DURATION_HOURS * HOUR) {
      comeback.waiting++;
      continue;
    }
    comeback.eligible++;
    const within = (d: Date) => d.getTime() > from && d.getTime() <= until;
    const again = list.some((m) => m.id !== first.id && within(m.startsAt!));
    // 自己退出的、自己发起又取消的不算
    const signedUp = meetups.some((m) => m.id !== first.id && !(m.cancelled && m.hostId === userId) && m.members.some((x) => x.userId === userId && !x.cancelledAt && within(x.joinedAt)));
    if (again) comeback.again++;
    if (again || signedUp) comeback.back++;
  }

  return {
    tables,
    attendance: { ...attendance, verdict: verdict(attendance.came, attendance.unknown, attendance.expected, STOP.attendance, MIN_SAMPLE.attendance) },
    comeback: { ...comeback, verdict: verdict(comeback.back, 0, comeback.eligible, STOP.comeback, MIN_SAMPLE.comeback) },
  };
}
