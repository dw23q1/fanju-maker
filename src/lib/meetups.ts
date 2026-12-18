import "server-only";
import { db } from "./db";
import { meetupPhase, type Phase } from "./rules";

export async function loadMeetup(id: string) {
  return db.meetup.findUnique({
    where: { id },
    include: {
      host: true,
      members: { include: { user: true }, orderBy: { joinedAt: "asc" } },
      pollOptions: { include: { votes: true }, orderBy: { startsAt: "asc" } },
      invites: true,
    },
  });
}

export type LoadedMeetup = NonNullable<Awaited<ReturnType<typeof loadMeetup>>>;

export function active<M extends { cancelledAt: Date | null }>(members: M[]) {
  return members.filter((m) => !m.cancelledAt);
}

export function phaseOf(m: LoadedMeetup, now = new Date()): Phase {
  return meetupPhase(m, active(m.members).length, now);
}

export function membershipOf(m: LoadedMeetup, userId?: string | null) {
  if (!userId) return null;
  return active(m.members).find((x) => x.userId === userId) ?? null;
}

/** 谁能看到这个饭局：公开饭局所有人；熟人局只有发起人、成员、被邀请的人、持邀请链接的人。 */
export function canSee(m: LoadedMeetup, userId: string | null, token?: string | null) {
  if (m.isPublic) return true;
  if (token && token === m.inviteToken) return true;
  if (!userId) return false;
  return m.hostId === userId || m.members.some((x) => x.userId === userId) || m.invites.some((i) => i.userId === userId);
}

/** 成员完整资料卡：发车后成员互相可见（结束后也要选想不想再见）。 */
export function canSeeCards(m: LoadedMeetup, userId: string | null, now = new Date()) {
  if (!membershipOf(m, userId)) return false;
  const phase = phaseOf(m, now);
  return phase === "FORMED" || phase === "ENDED";
}

/** 还有没有空位：人数上限可不填。 */
export const hasRoom = (m: { maxSize: number | null }, count: number) => m.maxSize == null || count < m.maxSize;
