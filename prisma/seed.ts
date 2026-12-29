// 本地演示数据：npm run db:seed。用开发登录输入 test1@example.com 就能以“小林”的身份体验。
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { upcomingSlots } from "../src/lib/time";

// 下面会先清空所有表，所以只允许对本机数据库运行
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  throw new Error("db:seed deletes all data first, so it only runs against a database on localhost.");
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const j = (x: string[]) => JSON.stringify(x);
const H = 3600000;

const people = [
  { nickname: "小林", ageRange: "22-25", bio: "UNSW 商科大二，刚来半年，想找人一起探店", tags: ["桌游", "摄影", "徒步"], school: "UNSW", major: "Commerce", cuisines: ["川菜", "火锅", "日料"], areas: ["CBD", "Kensington / UNSW"], budget: [20, 45] },
  { nickname: "阿杰", ageRange: "22-25", bio: "USYD 读 IT 硕士，火锅重度爱好者", tags: ["编程", "篮球", "桌游"], school: "USYD", major: "IT", cuisines: ["火锅", "烧烤", "川菜"], areas: ["CBD", "Camperdown / USYD"], budget: [25, 50] },
  { nickname: "Mia", ageRange: "18-21", bio: "UTS 设计专业，喜欢甜品和看展", tags: ["看展", "摄影", "咖啡"], school: "UTS", major: "Design", cuisines: ["甜品", "日料", "早午餐"], areas: ["Ultimo / UTS", "CBD"], budget: [15, 35] },
  { nickname: "老周", ageRange: "26-30", bio: "工作两年了，周末想认识点新朋友", tags: ["徒步", "投资", "读书"], school: null, major: null, cuisines: ["湘菜", "川菜", "东北菜"], areas: ["Chatswood", "CBD"], budget: [30, 60] },
  { nickname: "可乐", ageRange: "22-25", bio: "MQ 会计，社恐但想改变一下", tags: ["动漫", "游戏", "猫"], school: "MQ", major: "Accounting", cuisines: ["韩餐", "火锅", "甜品"], areas: ["Macquarie Park / MQ", "Chatswood"], budget: [20, 40] },
  { nickname: "Kevin", ageRange: "22-25", bio: "UNSW 工程，健身后必须吃顿好的", tags: ["健身", "篮球", "电影"], school: "UNSW", major: "Engineering", cuisines: ["烧烤", "西餐", "火锅"], areas: ["Kensington / UNSW"], budget: [25, 50] },
  { nickname: "糖糖", ageRange: "18-21", bio: "USYD 新生，想吃遍唐人街", tags: ["音乐", "旅行", "咖啡"], school: "USYD", major: "Arts", cuisines: ["粤菜", "甜品", "泰餐"], areas: ["Haymarket / Chinatown"], budget: [15, 30] },
  { nickname: "大卫", ageRange: "26-30", bio: "博士在读，研究累了出来吃饭", tags: ["读书", "羽毛球", "电影"], school: "UNSW", major: "Physics", cuisines: ["西北菜", "川菜", "越南菜"], areas: ["Kensington / UNSW", "CBD"], budget: [20, 40] },
];

async function main() {
  await db.$transaction([
    db.pollVote.deleteMany(), db.pollOption.deleteMany(), db.report.deleteMany(), db.block.deleteMany(),
    db.rating.deleteMany(), db.matchRequest.deleteMany(), db.meetupMessage.deleteMany(), db.meetupInvite.deleteMany(),
    db.meetupMember.deleteMany(), db.meetup.deleteMany(), db.session.deleteMany(), db.user.deleteMany(), db.restaurant.deleteMany(),
  ]);
  // 占位餐厅，上线前在管理后台换成真实餐厅
  await db.restaurant.createMany({
    data: [
      { name: "示例川菜馆", address: "请替换为真实地址", area: "CBD", cuisine: "川菜", budgetMin: 25, budgetMax: 40 },
      { name: "示例火锅店", address: "请替换为真实地址", area: "Haymarket / Chinatown", cuisine: "火锅", budgetMin: 35, budgetMax: 55 },
      { name: "示例粤式茶餐厅", address: "请替换为真实地址", area: "Ultimo / UTS", cuisine: "粤菜", budgetMin: 20, budgetMax: 35 },
      { name: "示例日料", address: "请替换为真实地址", area: "Kensington / UNSW", cuisine: "日料", budgetMin: 25, budgetMax: 45 },
    ],
  });
  const u: Awaited<ReturnType<typeof db.user.create>>[] = [];
  for (const [i, p] of people.entries()) {
    u.push(
      await db.user.create({
        data: {
          email: `test${i + 1}@example.com`, nickname: p.nickname, ageRange: p.ageRange, bio: p.bio, tags: j(p.tags),
          school: p.school, major: p.major, cuisines: j(p.cuisines), areas: j(p.areas), budgetMin: p.budget[0], budgetMax: p.budget[1],
          createdAt: new Date(Date.now() - 90 * 24 * H),
        },
      }),
    );
  }
  const now = Date.now();
  const at = (h: number) => new Date(Math.round((now + h * H) / (15 * 60000)) * 15 * 60000);

  // 1. 招募中的公开饭局
  await db.meetup.create({
    data: {
      hostId: u[1].id, title: "周五 CBD 重庆火锅，能吃辣的来", theme: "菜系探店", cuisine: "火锅", restaurant: "示例火锅店",
      address: "George St（示例地址）", area: "CBD", budgetMin: 35, budgetMax: 50, startsAt: at(72),
      note: "已订 6 人位，鸳鸯锅照顾不吃辣的", members: { create: [{ userId: u[1].id, confirmedAt: new Date() }, { userId: u[5].id }] },
    },
  });
  await db.meetup.create({
    data: {
      hostId: u[2].id, title: "UTS 附近早午餐 + 逛 Paddy's", theme: "周末早午餐", cuisine: "早午餐", restaurant: "示例咖啡馆",
      address: "Harris St（示例地址）", area: "Ultimo / UTS", budgetMin: 15, budgetMax: 30, startsAt: at(96), maxSize: 5,
      members: { create: [{ userId: u[2].id, confirmedAt: new Date() }, { userId: u[6].id }, { userId: u[4].id }] },
    },
  });
  // 2. 已成局（4 人），小林可以报名成为第 5 人
  await db.meetup.create({
    data: {
      hostId: u[3].id, title: "Chatswood 湘菜，下饭神器", cuisine: "湘菜", restaurant: "示例湘菜馆", address: "Victoria Ave（示例地址）",
      area: "Chatswood", budgetMin: 30, budgetMax: 45, startsAt: at(50),
      members: { create: [u[3], u[4], u[5], u[7]].map((x, i) => ({ userId: x.id, confirmedAt: i < 2 ? new Date() : null })) },
    },
  });
  // 3. 已结束：小林、阿杰、Mia、大卫。小林和阿杰互选“想再见”→ 搭子
  const ended = await db.meetup.create({
    data: {
      hostId: u[1].id, title: "上周川菜局", theme: "新生局", cuisine: "川菜", restaurant: "示例川菜馆", address: "Pitt St（示例地址）",
      area: "CBD", budgetMin: 25, budgetMax: 40, startsAt: at(-26),
      members: { create: [u[0], u[1], u[2], u[7]].map((x) => ({ userId: x.id, confirmedAt: new Date(now - 30 * H) })) },
    },
  });
  await db.rating.createMany({
    data: [
      { meetupId: ended.id, raterId: u[1].id, rateeId: u[0].id, value: "AGAIN" },
      { meetupId: ended.id, raterId: u[0].id, rateeId: u[1].id, value: "AGAIN" },
      { meetupId: ended.id, raterId: u[2].id, rateeId: u[0].id, value: "AGAIN" },
      { meetupId: ended.id, raterId: u[7].id, rateeId: u[0].id, value: "NEUTRAL" },
    ],
  });
  // 4. 阿杰发起的熟人局，邀请小林，时间投票中
  await db.meetup.create({
    data: {
      hostId: u[1].id, title: "老地方再聚一次", cuisine: "川菜", restaurant: "示例川菜馆", address: "Pitt St（示例地址）", area: "CBD",
      isPublic: false, members: { create: [{ userId: u[1].id, confirmedAt: new Date() }] }, invites: { create: [{ userId: u[0].id }] },
      pollOptions: {
        create: [{ startsAt: at(5 * 24) }, { startsAt: at(6 * 24) }, { startsAt: at(7 * 24) }],
      },
    },
  });
  // 5. 系统凑局：下一个时段已有 3 人在等，小林报名后凑满 4 人自动成局
  const slot = upcomingSlots()[0];
  if (slot) {
    for (const x of [u[2], u[5], u[6]]) await db.matchRequest.create({ data: { userId: x.id, slot, area: "CBD" } });
  }
  // 6. 不只是吃饭：学习、运动、线上、英文帖（英文帖只出现在英文界面）
  const more: { host: number; title: string; category: string; place: string; area: string; hours: number; max: number; joined: number[]; online?: boolean; note?: string }[] = [
    { host: 2, title: "期末周图书馆互相监督，学到闭馆", category: "STUDY", place: "Fisher Library", area: "Camperdown / USYD", hours: 40, max: 5, joined: [6] },
    { host: 3, title: "Bondi 走到 Coogee，走完一起吃早午餐", category: "SPORTS", place: "Bondi Beach", area: "CBD", hours: 60, max: 6, joined: [5, 7] },
    { host: 4, title: "第一次玩剧本杀，有没有老玩家带一带", category: "GAMES", place: "示例剧本杀店", area: "Haymarket / Chinatown", hours: 80, max: 6, joined: [] },
    { host: 6, title: "一起去 Art Gallery 看新展，看完喝咖啡", category: "SHOWS", place: "Art Gallery NSW", area: "CBD", hours: 100, max: 4, joined: [2] },
    { host: 7, title: "四大实习经验分享会，学长学姐来答疑", category: "TALK", place: "Zoom", area: "线上", hours: 30, max: 6, joined: [1, 3, 4], online: true },
    { host: 5, title: "Weekly badminton, looking for regulars", category: "SPORTS", place: "Olympic Park", area: "Parramatta", hours: 54, max: 6, joined: [7] },
    { host: 2, title: "Board game night, beginners welcome", category: "GAMES", place: "Board game cafe", area: "CBD", hours: 76, max: 6, joined: [] },
  ];
  for (const m of more) {
    await db.meetup.create({
      data: {
        hostId: u[m.host].id, title: m.title, category: m.category, isOnline: Boolean(m.online), restaurant: m.place,
        address: m.online ? "线上" : "示例地址", area: m.area, startsAt: at(m.hours), maxSize: m.max, note: m.note,
        members: { create: [m.host, ...m.joined].map((i, k) => ({ userId: u[i].id, confirmedAt: k === 0 ? new Date() : null })) },
      },
    });
  }
  // 7. 小林的个人页：一个达成的目标、一个进行中的目标，和围绕它们的局
  const doneGoal = await db.goal.create({
    data: { userId: u[0].id, stage: "UNI", title: "认识 5 个同专业的人", status: "DONE", createdAt: at(-70 * 24), closedAt: at(-25 * 24) },
  });
  const goal = await db.goal.create({ data: { userId: u[0].id, stage: "UNI", title: "拿到 Big4 审计暑期实习", createdAt: at(-23 * 24) } });
  await db.goalStep.createMany({
    data: [
      { goalId: goal.id, title: "选出想投的 5 家公司", createdAt: at(-23 * 24 + 1), doneAt: at(-21 * 24) },
      { goalId: goal.id, title: "改好英文简历", subtitle: "阿杰帮我看了两遍", createdAt: at(-23 * 24 + 2), doneAt: at(-15 * 24) },
      { goalId: goal.id, title: "交完三家网申", subtitle: "Deloitte、KPMG、EY", createdAt: at(-23 * 24 + 3) },
      { goalId: goal.id, title: "练 3 次模拟面试", subtitle: "两次行为面，一次 case", createdAt: at(-23 * 24 + 4) },
      { goalId: goal.id, title: "去面试", createdAt: at(-23 * 24 + 5) },
    ],
  });
  await db.goal.create({ data: { userId: u[1].id, stage: "PG", title: "刷完 150 道 LeetCode", createdAt: at(-10 * 24) } });
  await db.user.update({ where: { id: u[0].id }, data: { showRecord: true } });
  const history: { title: string; category: string; place: string; days: number; who: number[]; goalId?: string; takeaway?: string }[] = [
    { title: "商科新生咖啡局", category: "FOOD", place: "Campus Coffee", days: -40, who: [4, 6], goalId: doneGoal.id, takeaway: "可乐也在 UNSW 附近住，约了下次一起自习" },
    { title: "Big4 网申一起填", category: "STUDY", place: "UNSW Law Library", days: -19, who: [1, 2], goalId: goal.id, takeaway: "Why audit 这题要写具体的经历，不要写公司介绍\n周日前把 Deloitte 的网申交掉\n阿杰说：先交三家，再慢慢改" },
    { title: "考完去吃烤鱼", category: "FOOD", place: "Haymarket", days: -13, who: [1, 6] },
    { title: "Case 练习，轮流当面试官", category: "STUDY", place: "Fisher Library", days: -8, who: [1, 2, 7], goalId: goal.id, takeaway: "先说结构再说数字，面试官才跟得上\n下次练 market sizing" },
  ];
  for (const h of history) {
    const m = await db.meetup.create({
      data: {
        hostId: u[0].id, title: h.title, category: h.category, restaurant: h.place, address: "示例地址", area: "CBD", startsAt: at(h.days * 24),
        members: { create: [{ userId: u[0].id, goalId: h.goalId, takeaway: h.takeaway }, ...h.who.map((i) => ({ userId: u[i].id }))] },
      },
    });
    await db.rating.createMany({ data: h.who.slice(0, 2).flatMap((i) => [{ meetupId: m.id, raterId: u[0].id, rateeId: u[i].id, value: "AGAIN" }, { meetupId: m.id, raterId: u[i].id, rateeId: u[0].id, value: "AGAIN" }]) });
  }
  for (const n of [
    { title: "群面模拟，每人说 3 分钟", place: "UTS Building 2", hours: 70, host: 0, who: [0, 1, 2] },
    { title: "Mock interview，互相录像", place: "Fisher Library", hours: 170, host: 1, who: [1, 0, 4, 7] },
  ]) {
    await db.meetup.create({
      data: {
        hostId: u[n.host].id, title: n.title, category: "STUDY", restaurant: n.place, address: "示例地址", area: "Ultimo / UTS", startsAt: at(n.hours),
        members: { create: n.who.map((i) => ({ userId: u[i].id })) },
      },
    });
  }
  console.log("演示数据已写入。开发登录输入 test1@example.com 以“小林”身份体验。");
}

main().finally(() => db.$disconnect());
