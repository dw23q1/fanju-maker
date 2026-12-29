import "server-only";
import { db } from "./db";
import { active, loadMeetup, phaseOf } from "./meetups";
import { notifyCancelled } from "./notify";

export const DELETED_NAME = "已注销 / Deleted";

/**
 * 注销账号。还没结束的局：自己发起的取消并通知大家，加入的退出。
 * 个人信息和内容全部清掉；用户行留成空壳（没有任何个人信息），
 * 因为别人的局履历和到场统计要靠它对上人数。举报记录保留，用来处理安全问题。
 */
export async function deleteAccount(userId: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true, hosted: { select: { id: true } }, memberships: { select: { meetupId: true } } } });

  const hosted = (await Promise.all(user.hosted.map((h) => loadMeetup(h.id)))).filter((m) => m !== null);
  const toCancel = hosted.filter((m) => !["ENDED", "CANCELLED", "FAILED"].includes(phaseOf(m)));
  // 没有别人参加过的局，留着没有意义
  const alone = hosted.filter((m) => m.members.every((x) => x.userId === userId)).map((m) => m.id);
  const joined = (await Promise.all(user.memberships.map((x) => loadMeetup(x.meetupId)))).filter((m) => m !== null && m.hostId !== userId);
  const toLeave = joined.filter((m) => phaseOf(m!) !== "ENDED").map((m) => m!.id);

  // 先通知再清资料，邮件里才不会出现“已注销”
  for (const m of toCancel) {
    await db.meetup.update({ where: { id: m.id }, data: { cancelled: true } });
    if (active(m.members).length > 1) await notifyCancelled(m.id);
  }

  await db.$transaction([
    db.meetup.deleteMany({ where: { id: { in: alone } } }),
    db.meetupCover.deleteMany({ where: { meetup: { hostId: userId } } }),
    db.meetup.updateMany({ where: { hostId: userId }, data: { note: null, coverAt: null } }),
    db.meetupMember.deleteMany({ where: { userId, meetupId: { in: toLeave } } }),
    db.meetupMember.updateMany({ where: { userId }, data: { takeaway: null, goalId: null, slots: null } }),
    db.goal.deleteMany({ where: { userId } }),
    db.meetupMessage.deleteMany({ where: { userId } }),
    db.pollVote.deleteMany({ where: { OR: [{ userId }, { voterKey: `u:${userId}` }] } }),
    db.rating.deleteMany({ where: { OR: [{ raterId: userId }, { rateeId: userId }] } }),
    db.block.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } }),
    db.meetupInvite.deleteMany({ where: { userId } }),
    db.matchRequest.deleteMany({ where: { userId } }),
    db.notification.deleteMany({ where: { userId } }),
    db.feedback.updateMany({ where: { userId }, data: { userId: null, contact: null } }),
    db.loginToken.deleteMany({ where: { email: user.email ?? "" } }),
    db.session.deleteMany({ where: { userId } }),
    db.user.update({
      where: { id: userId },
      data: {
        deletedAt: new Date(), nickname: DELETED_NAME, email: null, googleId: null, appleId: null, avatarUrl: null, ageRange: null, bio: null, tags: "[]",
        school: null, major: null, cuisines: "[]", dietary: null, favRestaurants: "[]", areas: "[]", maxDistanceKm: null, budgetMin: null, budgetMax: null,
        prefSlots: null, lang: null, emailNotify: false, showRecord: false,
      },
    }),
  ]);
}
