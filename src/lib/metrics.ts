// PRD“目标与成功指标”的口径，纯函数方便测试。
import { MEAL_DURATION_HOURS } from "./constants";

type Rating = { meetupId: string; raterId: string; rateeId: string; value: string; createdAt: Date };
type Meetup = {
  id: string;
  startsAt: Date | null;
  cancelled: boolean;
  minSize: number;
  members: { userId: string; cancelledAt: Date | null }[];
};

/** 互相想再见的配对数（北极星）。since 给定时只算较晚一方的选择发生在 since 之后的配对。 */
export function mutualPairs(ratings: Rating[], since?: Date) {
  const again = ratings.filter((r) => r.value === "AGAIN");
  const byKey = new Map(again.map((r) => [`${r.raterId}>${r.rateeId}`, r]));
  const seen = new Set<string>();
  let n = 0;
  for (const r of again) {
    const back = byKey.get(`${r.rateeId}>${r.raterId}`);
    if (!back) continue;
    const key = [r.raterId, r.rateeId].sort().join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const completedAt = r.createdAt > back.createdAt ? r.createdAt : back.createdAt;
    if (!since || completedAt >= since) n++;
  }
  return n;
}

export function computeMetrics(meetups: Meetup[], ratings: Rating[], noShowPairs: { meetupId: string; reportedId: string }[], now = new Date()) {
  const activeOf = (m: Meetup) => m.members.filter((x) => !x.cancelledAt);
  const past = meetups.filter((m) => !m.cancelled && m.startsAt && m.startsAt < now);
  const formed = past.filter((m) => activeOf(m).length >= m.minSize);
  const ended = formed.filter((m) => m.startsAt!.getTime() + MEAL_DURATION_HOURS * 3600000 <= now.getTime());

  const expected = ended.reduce((s, m) => s + activeOf(m).length, 0);
  const absent = new Set(noShowPairs.map((p) => `${p.meetupId}:${p.reportedId}`)).size;

  const raters = new Set(ratings.map((r) => `${r.meetupId}:${r.raterId}`));
  const rated = ended.reduce((s, m) => s + activeOf(m).filter((x) => raters.has(`${m.id}:${x.userId}`)).length, 0);

  // 30 天复约率：首次饭局在 30 天前以上的用户里，30 天内又吃了一次的比例
  const byUser = new Map<string, number[]>();
  for (const m of ended) for (const x of activeOf(m)) byUser.set(x.userId, [...(byUser.get(x.userId) ?? []), m.startsAt!.getTime()]);
  let eligible = 0;
  let repeated = 0;
  const day = 86400000;
  for (const times of byUser.values()) {
    times.sort((a, b) => a - b);
    if (now.getTime() - times[0] < 30 * day) continue;
    eligible++;
    if (times.some((t) => t > times[0] && t - times[0] <= 30 * day)) repeated++;
  }

  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);
  return {
    mutualThisWeek: mutualPairs(ratings, new Date(now.getTime() - 7 * day)),
    mutualTotal: mutualPairs(ratings),
    formRate: pct(formed.length, past.length),
    formedCount: formed.length,
    pastCount: past.length,
    attendanceRate: pct(expected - absent, expected),
    ratingRate: pct(rated, expected),
    repeat30Rate: pct(repeated, eligible),
    repeatEligible: eligible,
  };
}
