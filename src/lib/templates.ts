// 开局模板：选了就填好标题、分类、人数和流程，发起人可以再改。
// 加模板：在下面加一项。去掉模板：删掉那一项就行，旧局照常显示，也照常算进后台数据。
// key 写成“场景-名字”，后台按“-”前面的场景分组（见 sceneOf）。换场景时加新前缀，不要改旧 key。
import type { CategoryKey } from "./constants";

type Text = { name: string; hint: string; title: string; note: string };
type Template = { key: `${string}-${string}`; category: CategoryKey; maxSize: number; zh: Text; en: Text };

export const TITLE_MAX = 40;
/** 补充说明的字数上限：要放得下流程 */
export const NOTE_MAX = 500;

export const TEMPLATES = [
  {
    key: "job-interview",
    category: "STUDY",
    maxSize: 4,
    zh: {
      name: "模拟面试",
      hint: "3–4 人 · 90 分钟",
      title: "模拟面试，轮流当面试官",
      note: "什么方向都可以，第一次练也欢迎。\n\n流程：\n1. 每人 1 分钟：在找什么工作、最怕哪类问题\n2. 轮流上场，每人 15 分钟：一人回答，一人提问，其他人记录\n3. 每轮留 5 分钟反馈：一个做得好的地方，一个要改的地方\n\n请带：一份你想投的职位描述，和 3 个想被问到的问题",
    },
    en: {
      name: "Mock interviews",
      hint: "3–4 people · 90 min",
      title: "Mock interviews, take turns asking",
      note: "Any field is fine, and so is a first try.\n\nPlan:\n1. One minute each: what you're looking for and the questions you dread\n2. 15 minutes each: one answers, one asks, the rest take notes\n3. End each turn with 5 minutes of feedback: one thing that worked, one thing to change\n\nBring: a job ad you want to apply for, and 3 questions you'd like to be asked",
    },
  },
  {
    key: "job-resume",
    category: "STUDY",
    maxSize: 4,
    zh: {
      name: "简历互改",
      hint: "3–4 人 · 60 分钟",
      title: "简历互改，每人拿到两份意见",
      note: "写到一半的简历也可以带来。\n\n流程：\n1. 每人 1 分钟：想投什么岗位\n2. 交换简历，每人看两份，每份安静看 5 分钟并写下意见\n3. 每份讨论 10 分钟：哪里看不懂、哪里没有结果、哪里可以删\n4. 最后每人说一处今天就改的地方\n\n请带：简历（打印或电脑都行，可以先遮住电话和住址），和一份目标职位描述",
    },
    en: {
      name: "Resume swap",
      hint: "3–4 people · 60 min",
      title: "Resume swap, get two sets of notes",
      note: "Half-finished resumes are welcome.\n\nPlan:\n1. One minute each: the role you're after\n2. Swap resumes: everyone reads two, 5 quiet minutes each, and writes notes\n3. 10 minutes on each: what's unclear, what has no result, what can go\n4. Everyone names one thing they'll fix today\n\nBring: your resume, printed or on a laptop (cover your phone number and address if you like), and a job ad you're aiming for",
    },
  },
  {
    key: "job-apply",
    category: "STUDY",
    maxSize: 6,
    zh: {
      name: "一起投简历",
      hint: "3–6 人 · 2 小时",
      title: "一起投简历，每人当场投出一份",
      note: "目标很小：结束前每人投出一份。\n\n流程：\n1. 每人说今天要投哪一家\n2. 各自写 45 分钟，不聊天\n3. 休息 10 分钟，卡住的地方问大家\n4. 再写 45 分钟，投出去\n5. 每人说投了什么，下一份是哪家\n\n请带：电脑、简历，和一个已经选好的职位",
    },
    en: {
      name: "Apply together",
      hint: "3–6 people · 2 hours",
      title: "Apply together, send one each",
      note: "A small goal: everyone sends one application before we leave.\n\nPlan:\n1. Say which job you're applying for today\n2. 45 minutes of quiet writing\n3. 10-minute break, ask the group where you're stuck\n4. Another 45 minutes, then send it\n5. Share what you sent and which one is next\n\nBring: a laptop, your resume and a job you've already picked",
    },
  },
  {
    key: "job-group",
    category: "STUDY",
    maxSize: 6,
    zh: {
      name: "群面模拟",
      hint: "4–6 人 · 90 分钟",
      title: "群面模拟，练一次小组讨论",
      note: "给要参加群面或 assessment centre 的人，没经验也可以。\n\n流程：\n1. 每人 1 分钟自我介绍，当作正式面试\n2. 小组讨论一道题：5 分钟读题，20 分钟讨论，5 分钟总结\n3. 互相反馈 15 分钟：谁推进了讨论，谁没机会说话\n4. 换一道题再来一次\n\n题目由发起人准备两道，也欢迎带你遇到过的题型",
    },
    en: {
      name: "Group interview",
      hint: "4–6 people · 90 min",
      title: "Practise a group interview together",
      note: "For anyone with a group interview or assessment centre coming up. No experience needed.\n\nPlan:\n1. One-minute introductions, as if it were the real thing\n2. One group exercise: 5 minutes to read, 20 to discuss, 5 to sum up\n3. 15 minutes of feedback: who moved things forward, who didn't get to speak\n4. Try again with a second exercise\n\nThe host brings two exercises. You can bring a type of question you've had before",
    },
  },
  {
    key: "job-weekly",
    category: "STUDY",
    maxSize: 5,
    zh: {
      name: "每周求职进度",
      hint: "3–5 人 · 45 分钟",
      title: "每周求职进度，互相盯着往前走",
      note: "想找几个人固定每周见一次，先试一次，合适再继续。\n\n流程：\n1. 每人 5 分钟：上周投了什么、有什么回复、卡在哪里\n2. 大家一起帮每个人想一个办法\n3. 每人定下这周要做的一件小事，下次见面先说做没做\n\n请带：你最近投过的职位列表，没有也没关系",
    },
    en: {
      name: "Weekly check-in",
      hint: "3–5 people · 45 min",
      title: "Weekly job hunt check-in",
      note: "Looking for a few people to meet every week. We'll try it once and carry on if it works.\n\nPlan:\n1. 5 minutes each: what you applied for, what came back, where you're stuck\n2. The group helps each person find one way forward\n3. Everyone picks one small task for the week, and we start with it next time\n\nBring: a list of jobs you've applied for lately, if you have one",
    },
  },
] as const satisfies readonly Template[];

export type TemplateKey = (typeof TEMPLATES)[number]["key"];
export const templateOf = (key?: string | null) => TEMPLATES.find((x) => x.key === key);

/** 模板属于哪个场景，如 job-interview → job。只看 key，所以模板删掉以后旧局仍能归到原来的场景。 */
export const sceneOf = (templateKey?: string | null) => templateKey?.split("-")[0] ?? null;
/** 后台可以单独看的场景 */
export const SCENES: Record<string, string> = { job: "求职局" };
