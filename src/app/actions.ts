"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  appUrl,
  createSession,
  destroySession,
  devLoginEnabled,
  findOrCreateUser,
  getCurrentUser,
  hashToken,
  randomToken,
  requireProfile,
  requireUser,
} from "@/lib/auth";
import { AGE_RANGES, AREAS, CATEGORIES, MAX_SIZE_RANGE, MAX_TAGS, MIN_TO_DEPART, ONLINE_AREA } from "@/lib/constants";
import { db } from "@/lib/db";
import { toList } from "@/lib/json";
import { active, canSee, hasRoom, loadMeetup, membershipOf, phaseOf } from "@/lib/meetups";
import { afterLogin, hasOwnPhoto, isProfileComplete } from "@/lib/profile";
import { hasStarted } from "@/lib/rules";
import { runMatching } from "@/lib/runMatching";
import { getAvoidSet, getFriendIds, isRestricted } from "@/lib/social";
import { parseLocal, upcomingSlots } from "@/lib/time";
import { sendLoginEmail } from "@/lib/email";
import { areaFromAddress } from "@/lib/places";
import { cleanTakeaway, GOAL_TITLE_MAX, isStage, parseDeadline } from "@/lib/goals";
import { parseSlots, slotsFromForm } from "@/lib/slots";
import { getLang } from "@/lib/i18n";
import { notifyIfFormed, notifyInvited, notifyTimePicked, pushInApp } from "@/lib/notify";
import { LANG_COOKIE, parseLang } from "@/lib/lang";

const fail = (path: string, msg: string): never => {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}error=${encodeURIComponent(msg)}`);
};

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/meetups";
};

/** 切换界面语言（中文 / EN），一年有效。 */
export async function setLang(formData: FormData) {
  const lang = parseLang(String(formData.get("lang") ?? ""));
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", sameSite: "lax", maxAge: 365 * 86400 });
  redirect(safeNext(formData.get("back")));
}

/* ---------------- 登录 ---------------- */

export async function devLogin(formData: FormData) {
  if (!devLoginEnabled()) fail("/login", "开发登录未开启");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!z.email().safeParse(email).success) fail("/login", "邮箱格式不对");
  const user = await findOrCreateUser({ email });
  await createSession(user.id);
  redirect(afterLogin(user, safeNext(formData.get("next"))));
}

export async function emailLogin(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = safeNext(formData.get("next"));
  if (!z.email().safeParse(email).success) fail("/login", "邮箱格式不对");
  const token = randomToken();
  await db.loginToken.create({
    data: { tokenHash: hashToken(token), email, expiresAt: new Date(Date.now() + 15 * 60000) },
  });
  const link = `${appUrl()}/api/auth/email?token=${token}&next=${encodeURIComponent(next)}`;
  let sent = true;
  try {
    await sendLoginEmail(email, link);
  } catch (e) {
    console.error(e);
    sent = false;
  }
  if (!sent) fail("/login", "登录邮件暂时发不出去，请先用 Google 登录");
  redirect(`/login?sent=1`);
}

export async function logout() {
  await destroySession();
  redirect("/");
}

/* ---------------- F1–F3 资料与偏好 ---------------- */

export async function saveProfile(formData: FormData) {
  const user = await requireUser("/profile");
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max) || null;
  const tags = String(formData.get("tags") ?? "")
    .split(/[,，、\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, MAX_TAGS);
  const ageRange = text("ageRange", 10);
  const avatarRaw = String(formData.get("avatarUrl") ?? "");
  const avatarUrl = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(avatarRaw) && avatarRaw.length < 300_000 ? avatarRaw : avatarRaw ? undefined : null;
  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      nickname: text("nickname", 20),
      avatarUrl,
      ageRange: ageRange && (AGE_RANGES as readonly string[]).includes(ageRange) ? ageRange : null,
      bio: text("bio", 80),
      tags: toList(tags),
      school: text("school", 40),
      major: text("major", 40),
      // 菜系、区域、预算等偏好已从资料页去掉，保留数据库里原有的值不动
      emailNotify: formData.get("emailNotify") === "on",
      // 常有空的时间：发起“人齐再定”时默认填好（选填）
      prefSlots: (() => {
        const k = slotsFromForm(formData, "pref");
        return k.length ? JSON.stringify(k) : null;
      })(),
    },
  });
  const next = safeNext(formData.get("next"));
  if (!hasOwnPhoto(updated.avatarUrl)) fail(`/profile?next=${encodeURIComponent(next)}`, "请上传一张有你本人的真人照片");
  if (!isProfileComplete(updated)) fail(`/profile?next=${encodeURIComponent(next)}`, "资料还没填完：昵称、年龄段、一句话介绍和至少 3 个兴趣标签都是必填");
  redirect(`${next}${next.includes("?") ? "&" : "?"}saved=1`);
}

/* ---------------- 目标、收获、局履历 ---------------- */

/** 定目标或改目标：同一时间只有一个进行中的，有就改它，没有就新建。 */
export async function saveGoal(formData: FormData) {
  const user = await requireUser("/me");
  const en = (await getLang()) === "en";
  const active = await db.goal.findFirst({ where: { userId: user.id, status: "ACTIVE" }, orderBy: { createdAt: "desc" } });
  const back = active ? "/me?goal=edit" : "/me";
  const stage = String(formData.get("stage") ?? "");
  const title = String(formData.get("title") ?? "").trim().replace(/[。.]+$/, "").slice(0, GOAL_TITLE_MAX);
  const deadline = parseDeadline(String(formData.get("deadline") ?? ""));
  if (!isStage(stage) || !title) fail(back, en ? "Fill in your stage and goal" : "阶段和目标都要填");
  if (!deadline) fail(back, en ? "Pick a date from today to two years away" : "截止日期要在今天到两年之内");
  const data = { stage, title, deadline: deadline!, visible: formData.get("visible") === "on" };
  if (active) await db.goal.update({ where: { id: active.id }, data });
  else await db.goal.create({ data: { ...data, userId: user.id } });
  redirect("/me?saved=1");
}

/** 定下或修改现阶段这一步（一个目标同一时间只有一步没做完）。 */
export async function saveStep(formData: FormData) {
  const user = await requireUser("/me");
  const title = String(formData.get("title") ?? "").trim().slice(0, GOAL_TITLE_MAX);
  const goal = await db.goal.findFirst({ where: { userId: user.id, status: "ACTIVE" }, orderBy: { createdAt: "desc" }, include: { steps: { where: { doneAt: null } } } });
  if (!goal || !title) redirect("/me");
  if (goal.steps[0]) await db.goalStep.update({ where: { id: goal.steps[0].id }, data: { title } });
  else await db.goalStep.create({ data: { goalId: goal.id, title } });
  redirect("/me");
}

export async function finishStep(stepId: string) {
  const user = await requireUser("/me");
  await db.goalStep.updateMany({ where: { id: stepId, doneAt: null, goal: { userId: user.id } }, data: { doneAt: new Date() } });
  redirect("/me");
}

/** 结束当前目标：达成了 / 放下了。之后可以定下一个。 */
export async function closeGoal(status: "DONE" | "DROPPED") {
  const user = await requireUser("/me");
  if (status !== "DONE" && status !== "DROPPED") redirect("/me");
  await db.goal.updateMany({ where: { userId: user.id, status: "ACTIVE" }, data: { status, closedAt: new Date() } });
  redirect("/me");
}

/** 局后的三行收获，只有自己能看；可以勾“推进了目标”。 */
export async function saveTakeaway(meetupId: string, formData: FormData) {
  const user = await requireUser("/me?tab=log");
  const m = await loadMeetup(meetupId);
  if (!m || phaseOf(m) !== "ENDED" || !membershipOf(m, user.id)) fail("/me?tab=log", "局结束后才能写收获");
  const goalId = String(formData.get("goalId") ?? "") || null;
  const goal = goalId ? await db.goal.findFirst({ where: { id: goalId, userId: user.id } }) : null;
  await db.meetupMember.update({
    where: { meetupId_userId: { meetupId, userId: user.id } },
    data: { takeaway: cleanTakeaway(String(formData.get("takeaway") ?? "")), goalId: goal?.id ?? null },
  });
  redirect(`/me?tab=log&saved=1#log-${meetupId}`);
}

export async function setShowRecord(show: boolean) {
  const user = await requireUser("/me?tab=log");
  await db.user.update({ where: { id: user.id }, data: { showRecord: show === true } });
  redirect("/me?tab=log");
}

/* ---------------- F4 / F12 / F13 / F14 发起饭局 ---------------- */

export async function createMeetup(formData: FormData) {
  const user = await requireProfile("/meetups/new");
  const en = (await getLang()) === "en";
  const s = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const n = (k: string) => {
    const v = Number(formData.get(k));
    return Number.isFinite(v) && v > 0 ? Math.round(v) : null;
  };
  const title = s("title", 40);
  const isOnline = s("isOnline", 2) === "1";
  // 线下：优先用 Google 地图选中的地点；没选（或没配置地图）就用输入的文字，区域从地址里猜
  const typed = s("address", 160);
  const placeAddress = s("placeAddress", 160);
  const address = isOnline ? ONLINE_AREA : placeAddress || typed;
  const restaurant = isOnline ? s("restaurant", 60) : (s("placeName", 60) || typed.split(",")[0].trim()).slice(0, 60);
  const area = isOnline ? ONLINE_AREA : s("placeArea", 40) || areaFromAddress(address);
  const categoryRaw = s("category", 20);
  const category = CATEGORIES.some((c) => c.key === categoryRaw) ? categoryRaw : "OTHER";
  if (!title || !restaurant || !address) fail("/meetups/new", en ? (isOnline ? "Add a title and a platform" : "Add a title and an address") : isOnline ? "标题和平台都要填" : "标题和地址都要填");
  // 人数上限可不填 = 不限
  const rawMax = n("maxSize");
  const maxSize = rawMax ? Math.min(MAX_SIZE_RANGE[1], Math.max(MAX_SIZE_RANGE[0], rawMax)) : null;

  const timeMode = s("timeMode", 10);
  let startsAt: Date | null = null;
  let options: Date[] = [];
  let flexSlots: string[] = [];
  if (timeMode === "poll") {
    options = formData
      .getAll("option")
      .map((v) => parseLocal(String(v)))
      .filter((d): d is Date => Boolean(d && d > new Date()));
    options = [...new Map(options.map((d) => [d.getTime(), d])).values()];
    if (options.length < 2) fail("/meetups/new", "投票至少要 2 个将来的候选时间");
  } else if (timeMode === "flex") {
    flexSlots = slotsFromForm(formData);
    if (!flexSlots.length) fail("/meetups/new", en ? "Pick at least one day and one time of day" : "至少点亮一天，并选一个时段");
  } else {
    startsAt = parseLocal(s("startsAt", 20));
    if (!startsAt || startsAt <= new Date()) fail("/meetups/new", en ? "Pick a time in the future" : "请选一个将来的时间");
  }

  const friendIds = new Set(await getFriendIds(user.id));
  const invitees = formData.getAll("invite").map(String).filter((id) => friendIds.has(id));
  const isPublic = formData.get("isPublic") === "on";

  const coverRaw = String(formData.get("cover") ?? "");
  const cover = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(coverRaw) && coverRaw.length < 800_000 ? coverRaw : null;
  const meetup = await db.meetup.create({
    data: {
      hostId: user.id,
      title,
      category,
      isOnline,
      restaurant,
      address,
      area,
      maxSize,
      minSize: MIN_TO_DEPART,
      startsAt,
      flexSlots: flexSlots.length ? JSON.stringify(flexSlots) : null,
      note: s("note", 200) || null,
      isPublic,
      members: { create: { userId: user.id, confirmedAt: new Date(), slots: flexSlots.length ? JSON.stringify(flexSlots) : null } },
      invites: { create: invitees.map((userId) => ({ userId })) },
      pollOptions: { create: options.map((d) => ({ startsAt: d })) },
      // 封面图（选填）：只收浏览器压缩好的 JPEG，单独存一张表
      ...(cover ? { coverAt: new Date(), cover: { create: { data: cover } } } : {}),
    },
  });
  await notifyInvited(meetup.id, invitees);
  redirect(`/meetups/${meetup.id}?created=1`);
}

/** 报名规则：资料完整、没满、不和“不想再见”的人同桌、缺席过多不能报陌生人局。 */
async function joinError(meetupId: string, userId: string, token?: string | null) {
  const m = await loadMeetup(meetupId);
  if (!m) return "饭局不存在";
  if (!canSee(m, userId, token)) return "这是熟人局，需要邀请链接";
  const phase = phaseOf(m);
  if (!["PLANNING", "OPEN"].includes(phase)) return phase === "FORMED" ? "已经发车了，不能再加入" : "这个局已经不能加入了";
  if (m.members.some((x) => x.userId === userId && x.removedAt)) return "发起人已把你移出这个局";
  if (membershipOf(m, userId)) return null;
  if (!hasRoom(m, active(m.members).length)) return "人满了";
  const avoid = await getAvoidSet(userId);
  if (active(m.members).some((x) => avoid.has(x.userId))) return "这个饭局暂时无法加入";
  const invited = m.invites.some((i) => i.userId === userId) || token === m.inviteToken;
  if (!invited && (await isRestricted(userId))) return "缺席记录较多，暂时不能报名陌生人饭局（可以在“我的”里申诉）";
  return null;
}

export async function joinMeetup(meetupId: string, token: string | null, formData?: FormData) {
  const back = `/meetups/${meetupId}${token ? `?t=${token}` : ""}`;
  const user = await requireProfile(back);
  const err = await joinError(meetupId, user.id, token);
  if (err) fail(back, err);
  // “人齐再定”的局：加入时要在发起人的时段里勾至少一个
  const flex = await db.meetup.findUnique({ where: { id: meetupId }, select: { flexSlots: true } });
  const hostSlots = parseSlots(flex?.flexSlots);
  let slots: string | null = null;
  if (hostSlots.length) {
    // 加入时只点星期，时段跟发起人一致；旧表单直接提交 slot
    const days = (formData?.getAll("day") ?? []).map(Number);
    const legacy = parseSlots((formData?.getAll("slot") ?? []).map(String));
    const mine = hostSlots.filter((k) => days.includes(Number(k.split("-")[0])) || legacy.includes(k));
    if (!mine.length) fail(back, "至少选一个你方便的时段");
    slots = JSON.stringify(mine);
  }
  await db.meetupMember.upsert({
    where: { meetupId_userId: { meetupId, userId: user.id } },
    create: { meetupId, userId: user.id, slots },
    update: { cancelledAt: null, confirmedAt: null, joinedAt: new Date(), slots },
  });
  const host = await db.meetup.findUnique({ where: { id: meetupId }, select: { hostId: true } });
  if (host) await pushInApp([host.hostId], "JOINED", meetupId, user.id);
  await notifyIfFormed(meetupId);
  revalidatePath(`/meetups/${meetupId}`);
  redirect(back);
}

export async function leaveMeetup(meetupId: string) {
  const user = await requireUser(`/meetups/${meetupId}`);
  const m = await loadMeetup(meetupId);
  if (!m) fail("/meetups", "饭局不存在");
  if (m!.hostId === user.id && m!.mode === "USER") fail(`/meetups/${meetupId}`, "发起人请用“取消这个局”");
  if (hasStarted(m!.startsAt)) fail(`/meetups/${meetupId}`, "已经开始了，不能退出");
  await db.meetupMember.updateMany({
    where: { meetupId, userId: user.id, cancelledAt: null },
    data: { cancelledAt: new Date() },
  });
  if (m!.mode === "SYSTEM") {
    await db.matchRequest.deleteMany({ where: { userId: user.id, meetupId } });
  }
  redirect(`/meetups/${meetupId}`);
}

/** 发起人发车：人数够了就出发，帖子从广场消失，别人不能再加入。 */
export async function departMeetup(meetupId: string) {
  const back = `/meetups/${meetupId}`;
  const user = await requireUser(back);
  const m = await loadMeetup(meetupId);
  if (!m || m.hostId !== user.id) fail(back, "只有发起人能发车");
  if (phaseOf(m!) !== "OPEN") fail(back, "现在不能发车");
  if (active(m!.members).length < MIN_TO_DEPART) fail(back, "至少还要有 1 个人加入才能发车");
  await db.meetup.update({ where: { id: meetupId }, data: { departedAt: new Date() } });
  await notifyIfFormed(meetupId);
  revalidatePath(back);
  redirect(`${back}?departed=1`);
}

/** “人齐再定”的局发车：发起人选定具体时间，同时发车。这个时间没勾过的人退出不记缺席。 */
export async function departFlex(meetupId: string, formData: FormData) {
  const back = `/meetups/${meetupId}`;
  const user = await requireUser(back);
  const m = await loadMeetup(meetupId);
  if (!m || m.hostId !== user.id) fail(back, "只有发起人能发车");
  if (!m!.flexSlots || m!.startsAt || m!.departedAt || m!.cancelled) fail(back, "现在不能发车");
  if (active(m!.members).length < MIN_TO_DEPART) fail(back, "至少还要有 1 个人加入才能发车");
  // 圆圈发车面板提交 date + time；“自定义”提交 startsAt
  const raw = String(formData.get("startsAt") ?? "") || `${formData.get("date") ?? ""}T${formData.get("time") ?? ""}`;
  const startsAt = parseLocal(raw);
  if (!startsAt || startsAt <= new Date()) fail(back, "请选一个将来的时间");
  await db.meetup.update({ where: { id: meetupId }, data: { startsAt, departedAt: new Date() } });
  await notifyIfFormed(meetupId);
  revalidatePath(back);
  redirect(`${back}?departed=1`);
}

/** 拿不准时：发起人挑 2–3 个具体时间，让已加入的人再投一次票（之后按普通投票流程定时间、发车）。 */
export async function flexToPoll(meetupId: string, formData: FormData) {
  const back = `/meetups/${meetupId}`;
  const user = await requireUser(back);
  const m = await loadMeetup(meetupId);
  if (!m || m.hostId !== user.id || !m.flexSlots || m.startsAt) fail(back, "现在不能发起投票");
  let options = formData
    .getAll("option")
    .map((v) => parseLocal(String(v)))
    .filter((d): d is Date => Boolean(d && d > new Date()));
  options = [...new Map(options.map((d) => [d.getTime(), d])).values()].slice(0, 3);
  if (options.length < 2) fail(back, "投票至少要 2 个将来的时间");
  await db.pollOption.createMany({ data: options.map((d) => ({ meetupId, startsAt: d })) });
  await pushInApp(active(m!.members).map((x) => x.userId), "VOTE", meetupId, user.id);
  redirect(`${back}#poll`);
}

/** 发起人在发车前把某人移出；被移出的人不能再加入，也不计缺席。 */
export async function removeMember(meetupId: string, userId: string) {
  const back = `/meetups/${meetupId}`;
  const user = await requireUser(back);
  const m = await loadMeetup(meetupId);
  if (!m || m.hostId !== user.id || userId === user.id) fail(back, "只有发起人能移出成员");
  if (!["PLANNING", "OPEN"].includes(phaseOf(m!))) fail(back, "已经发车，不能再移出成员");
  const now = new Date();
  await db.meetupMember.updateMany({ where: { meetupId, userId, cancelledAt: null }, data: { cancelledAt: now, removedAt: now } });
  revalidatePath(back);
  redirect(back);
}

export async function confirmAttendance(meetupId: string) {
  const user = await requireUser(`/meetups/${meetupId}`);
  await db.meetupMember.updateMany({
    where: { meetupId, userId: user.id, cancelledAt: null },
    data: { confirmedAt: new Date() },
  });
  redirect(`/meetups/${meetupId}`);
}

export async function cancelMeetup(meetupId: string) {
  const user = await requireUser(`/meetups/${meetupId}`);
  const m = await db.meetup.findUnique({ where: { id: meetupId } });
  if (!m || m.hostId !== user.id) fail(`/meetups/${meetupId}`, "只有发起人能取消");
  await db.meetup.update({ where: { id: meetupId }, data: { cancelled: true } });
  const members = await db.meetupMember.findMany({ where: { meetupId, cancelledAt: null }, select: { userId: true } });
  await pushInApp(members.map((x) => x.userId), "CANCELLED", meetupId, user.id);
  redirect(`/meetups/${meetupId}`);
}

/* ---------------- F5 饭前留言板 ---------------- */

export async function postMessage(meetupId: string, formData: FormData) {
  const user = await requireUser(`/meetups/${meetupId}`);
  const m = await loadMeetup(meetupId);
  const body = String(formData.get("body") ?? "").trim().slice(0, 200);
  if (!m || !body) redirect(`/meetups/${meetupId}`);
  const phase = phaseOf(m!);
  if (!membershipOf(m!, user.id) || !["FORMED"].includes(phase)) fail(`/meetups/${meetupId}`, "留言板只在成局后、饭局结束前开放");
  await db.meetupMessage.create({ data: { meetupId, userId: user.id, body } });
  revalidatePath(`/meetups/${meetupId}`);
  redirect(`/meetups/${meetupId}?posted=1#board`);
}

/* ---------------- F6 饭后选择 ---------------- */

export async function submitRatings(meetupId: string, formData: FormData) {
  const user = await requireUser(`/meetups/${meetupId}`);
  const m = await loadMeetup(meetupId);
  if (!m || phaseOf(m) !== "ENDED" || !membershipOf(m, user.id)) fail(`/meetups/${meetupId}`, "饭局结束后才能选");
  const others = active(m!.members).filter((x) => x.userId !== user.id);
  for (const o of others) {
    const value = String(formData.get(`r_${o.userId}`) ?? "");
    if (!["AGAIN", "NEUTRAL", "NEVER"].includes(value)) continue;
    await db.rating.upsert({
      where: { meetupId_raterId_rateeId: { meetupId, raterId: user.id, rateeId: o.userId } },
      create: { meetupId, raterId: user.id, rateeId: o.userId, value },
      update: { value },
    });
  }
  redirect(`/meetups/${meetupId}?rated=1`);
}

/* ---------------- F9 缺席、举报、拉黑 ---------------- */

export async function reportNoShow(meetupId: string, reportedId: string) {
  const user = await requireUser(`/meetups/${meetupId}`);
  const m = await loadMeetup(meetupId);
  if (!m || !hasStarted(m.startsAt) || !membershipOf(m, user.id) || !membershipOf(m, reportedId) || reportedId === user.id)
    fail(`/meetups/${meetupId}`, "只能在饭局开始后举报同桌缺席");
  await db.report.upsert({
    where: { reporterId_reportedId_meetupId_kind: { reporterId: user.id, reportedId, meetupId, kind: "NO_SHOW" } },
    create: { reporterId: user.id, reportedId, meetupId, kind: "NO_SHOW" },
    update: {},
  });
  redirect(`/meetups/${meetupId}?reported=1`);
}

export async function reportUser(formData: FormData) {
  const user = await requireUser();
  const reportedId = String(formData.get("reportedId") ?? "");
  const meetupId = String(formData.get("meetupId") ?? "") || null;
  const note = String(formData.get("note") ?? "").trim().slice(0, 300) || null;
  const back = meetupId ? `/meetups/${meetupId}` : "/friends";
  if (!reportedId || reportedId === user.id) fail(back, "举报对象不对");
  await db.report.upsert({
    where: { reporterId_reportedId_meetupId_kind: { reporterId: user.id, reportedId, meetupId: meetupId as string, kind: "ABUSE" } },
    create: { reporterId: user.id, reportedId, meetupId, kind: "ABUSE", note },
    update: { note },
  });
  await db.block.upsert({
    where: { blockerId_blockedId: { blockerId: user.id, blockedId: reportedId } },
    create: { blockerId: user.id, blockedId: reportedId },
    update: {},
  });
  redirect(`${back}?reported=1`);
}

export async function blockUser(formData: FormData) {
  const user = await requireUser();
  const blockedId = String(formData.get("blockedId") ?? "");
  const back = safeNext(formData.get("back"));
  if (blockedId && blockedId !== user.id) {
    await db.block.upsert({
      where: { blockerId_blockedId: { blockerId: user.id, blockedId } },
      create: { blockerId: user.id, blockedId },
      update: {},
    });
  }
  redirect(`${back}${back.includes("?") ? "&" : "?"}blocked=1`);
}

export async function appealAbsence(formData: FormData) {
  const user = await requireUser("/me");
  const ids = formData.getAll("reportId").map(String);
  await db.report.updateMany({
    where: { id: { in: ids }, reportedId: user.id, kind: "NO_SHOW", status: "OPEN" },
    data: { status: "APPEALED", note: String(formData.get("note") ?? "").slice(0, 300) || null },
  });
  redirect("/me?appealed=1");
}

/* ---------------- F14 约时间投票（免注册） ---------------- */

const GUEST_COOKIE = "fj_guest";

export async function vote(meetupId: string, formData: FormData) {
  const token = String(formData.get("t") ?? "") || null;
  const back = `/meetups/${meetupId}${token ? `?t=${token}` : ""}#poll`;
  const m = await loadMeetup(meetupId);
  if (!m) fail("/", "饭局不存在");
  const user = await getCurrentUser();
  if (!canSee(m!, user?.id ?? null, token)) fail("/", "需要邀请链接");
  if (m!.startsAt) fail(back, "时间已经定了");

  let voterKey: string;
  let name: string;
  if (user) {
    voterKey = `u:${user.id}`;
    name = user.nickname ?? user.email ?? "我";
  } else {
    name = String(formData.get("name") ?? "").trim().slice(0, 20);
    if (!name) fail(back, "填个名字再投票");
    const jar = await cookies();
    let g = jar.get(GUEST_COOKIE)?.value;
    if (!g) {
      g = randomBytes(12).toString("base64url");
      jar.set(GUEST_COOKIE, g, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 180 });
    }
    voterKey = `g:${g}`;
  }

  for (const opt of m!.pollOptions) {
    const value = String(formData.get(`o_${opt.id}`) ?? "NO");
    if (!["YES", "MAYBE", "NO"].includes(value)) continue;
    await db.pollVote.upsert({
      where: { optionId_voterKey: { optionId: opt.id, voterKey } },
      create: { optionId: opt.id, voterKey, name, userId: user?.id ?? null, value },
      update: { value, name },
    });
  }
  redirect(back.replace("#poll", `${token ? "&" : "?"}voted=1#poll`));
}

export async function pickTime(meetupId: string, optionId: string) {
  const user = await requireUser(`/meetups/${meetupId}`);
  const m = await loadMeetup(meetupId);
  if (!m || m.hostId !== user.id) fail(`/meetups/${meetupId}`, "只有发起人能定时间");
  const opt = m!.pollOptions.find((o) => o.id === optionId);
  if (!opt) fail(`/meetups/${meetupId}`, "候选时间不存在");
  await db.meetup.update({ where: { id: meetupId }, data: { startsAt: opt!.startsAt } });
  await notifyTimePicked(meetupId);
  redirect(`/meetups/${meetupId}?picked=1`);
}

/* ---------------- F4 系统凑局 ---------------- */

export async function requestMatch(formData: FormData) {
  const user = await requireProfile("/match");
  const slotMs = Number(formData.get("slot"));
  const area = String(formData.get("area") ?? "");
  const slot = upcomingSlots().find((s) => s.getTime() === slotMs);
  if (!slot) fail("/match", "请选择一个可报名的时段");
  if (!(AREAS as readonly string[]).includes(area)) fail("/match", "请选择区域");
  if (await isRestricted(user.id)) fail("/match", "缺席记录较多，暂时不能报名（可以在“我的”里申诉）");
  await db.matchRequest.upsert({
    where: { userId_slot: { userId: user.id, slot: slot! } },
    create: { userId: user.id, slot: slot!, area },
    update: { area },
  });
  await runMatching(slot!);
  redirect("/match?requested=1");
}

export async function cancelMatch(requestId: string) {
  const user = await requireUser("/match");
  await db.matchRequest.deleteMany({ where: { id: requestId, userId: user.id, meetupId: null } });
  redirect("/match");
}

/** 管理用：重新跑一遍所有时段的凑局（之后可以挂到定时任务上）。 */
export async function rerunMatching() {
  await requireUser("/match");
  for (const slot of upcomingSlots()) await runMatching(slot);
  redirect("/match?rerun=1");
}
