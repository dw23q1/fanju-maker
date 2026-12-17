// F4 系统凑局：把同一时段的报名者按偏好凑成 4–6 人的饭局。
// 冷启动期（hardFilter=false）偏好只用来排序，不做硬过滤（PRD F3）。
import { GROUP_MAX, GROUP_MIN } from "./constants";
import { budgetOverlap } from "./rules";

export type Candidate = {
  requestId: string;
  userId: string;
  area: string;
  cuisines: string[];
  budgetMin: number | null;
  budgetMax: number | null;
  ageRange: string | null;
  createdAt: Date;
};

export type ExistingGroup = {
  meetupId: string;
  area: string;
  memberIds: string[];
  cuisine: string | null;
};

export type MatchPlan = {
  fills: { meetupId: string; requestId: string; userId: string }[];
  newGroups: Candidate[][];
};

type Opts = {
  hardFilter: boolean;
  /** 返回 true 表示这两个人不能同桌（不想再见 / 拉黑）。 */
  avoid: (a: string, b: string) => boolean;
  min?: number;
  max?: number;
};

export function pairScore(a: Candidate, b: Candidate): number {
  let s = 0;
  if (a.area === b.area) s += 3;
  s += a.cuisines.filter((c) => b.cuisines.includes(c)).length;
  if (budgetOverlap({ min: a.budgetMin, max: a.budgetMax }, { min: b.budgetMin, max: b.budgetMax })) s += 2;
  if (a.ageRange && a.ageRange === b.ageRange) s += 1;
  return s;
}

function compatible(a: Candidate, b: Candidate, opts: Opts) {
  if (opts.avoid(a.userId, b.userId)) return false;
  if (!opts.hardFilter) return true;
  return a.area === b.area && budgetOverlap({ min: a.budgetMin, max: a.budgetMax }, { min: b.budgetMin, max: b.budgetMax });
}

export function planMatches(candidates: Candidate[], existing: ExistingGroup[], opts: Opts): MatchPlan {
  const min = opts.min ?? GROUP_MIN;
  const max = opts.max ?? GROUP_MAX;
  const pool = [...candidates].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const fills: MatchPlan["fills"] = [];

  // 1. 先把人补进同时段还有空位的系统饭局
  const groups = existing.map((g) => ({ ...g, memberIds: [...g.memberIds] }));
  for (const c of [...pool]) {
    const options = groups
      .filter((g) => g.memberIds.length < max)
      .filter((g) => !g.memberIds.some((id) => opts.avoid(id, c.userId)))
      .filter((g) => !opts.hardFilter || g.area === c.area)
      .sort((x, y) => Number(y.area === c.area) - Number(x.area === c.area) || x.memberIds.length - y.memberIds.length);
    const g = options[0];
    if (g) {
      g.memberIds.push(c.userId);
      fills.push({ meetupId: g.meetupId, requestId: c.requestId, userId: c.userId });
      pool.splice(pool.indexOf(c), 1);
    }
  }

  // 2. 剩下的人贪心成组：最早报名的人做种子，依次加入与全组最合拍的人
  const newGroups: Candidate[][] = [];
  const remaining = [...pool];
  while (remaining.length >= min) {
    const seed = remaining.shift()!;
    const group = [seed];
    let added = true;
    while (group.length < max && added) {
      added = false;
      let best: Candidate | null = null;
      let bestScore = -Infinity;
      for (const c of remaining) {
        if (!group.every((m) => compatible(m, c, opts))) continue;
        const score = group.reduce((s, m) => s + pairScore(m, c), 0);
        if (score > bestScore) {
          best = c;
          bestScore = score;
        }
      }
      if (best) {
        group.push(best);
        remaining.splice(remaining.indexOf(best), 1);
        added = true;
      }
    }
    if (group.length >= min) {
      newGroups.push(group);
    } else {
      // 种子凑不齐一桌：其余人放回池子，种子这一轮先不排，等更多人报名
      remaining.push(...group.slice(1));
    }
  }
  return { fills, newGroups };
}

/** 选一个最多人喜欢、且在大家共同区域的菜系。 */
export function pickCuisine(group: Candidate[]): string | null {
  const count = new Map<string, number>();
  for (const m of group) for (const c of m.cuisines) count.set(c, (count.get(c) ?? 0) + 1);
  let best: string | null = null;
  let n = 0;
  for (const [c, k] of count) if (k > n) [best, n] = [c, k];
  return best;
}

export function pickArea(group: Candidate[]): string {
  const count = new Map<string, number>();
  for (const m of group) count.set(m.area, (count.get(m.area) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
}
