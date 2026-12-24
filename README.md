# 小桌 Smalltable · 悉尼（fanju-maker）

按口味、区域和预算把人凑成 4–6 人的小饭局；吃完互相“想再见”的人成为搭子，之后一键复约。也可以当朋友之间的约饭工具：发一个投票链接到微信，大家不用注册就能选时间。

需求见 PRD v0.3（Claude Doc）。产品名：小桌 / Smalltable（2026-12-24 起，之前叫“有局 / Upfor”）。

## 本地运行

需要本地 PostgreSQL（16 或以上）。没装的话可以用 Docker：

```bash
docker run -d --name fanju-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=fanju -p 5432:5432 postgres:16
```

```bash
npm install          # 会自动 prisma generate
cp .env.example .env
npx prisma migrate dev
npm run db:seed      # 写入 8 个演示用户和几场饭局
npm run dev
```

没配置 `RESEND_API_KEY` 时，登录链接和通知邮件都打印在终端里。`.env` 里把 `ADMIN_EMAILS` 设为 `test1@example.com` 就能用小林进入 `/admin`。

打开 http://localhost:3000 ，在登录页底部的“开发模式”输入 `test1@example.com`，就能以“小林”的身份体验：有搭子邀请、可报名的已成局饭局、已结束可选“想再见”的饭局，系统凑局时段里已经有 3 人在等。

```bash
npm test             # 单元测试：成局判定、搭子互选、屏蔽、缺席、凑局算法、悉尼时区
npm run build
```

## MVP 功能对照 PRD

| 编号 | 功能 | 实现位置 |
| --- | --- | --- |
| F1 | Google / Apple / 邮箱链接登录，不用手机号；资料必填才能报名；头像上传 | `/login`、`/profile`、`src/app/api/auth/*` |
| F2 | 菜系多选、忌口、收藏餐厅 | `/profile` |
| F3 | 区域 + 人均预算；冷启动期只排序不硬过滤（`MATCH_HARD_FILTER`） | `/meetups` 排序、`src/lib/matching.ts` |
| F4 | 用户发起（默认）+ 报名固定时段系统凑局，4–6 人 | `/meetups/new`、`/match` |
| F5 | 成局且确认出席后显示成员卡片、共同点；饭前留言板（饭后关闭） | `/meetups/[id]` |
| F6 | 饭后对每人选“想再见 / 无所谓 / 不想再见”，不公开 | `/meetups/[id]` |
| F7 | 双方都选“想再见”才成为搭子 | `/friends` |
| F8 | “不想再见”或拉黑的人不会再同桌（凑局和报名都拦截） | `src/lib/social.ts` |
| F9 | 确认出席；同桌举报缺席 + 开饭前 24 小时内退出记缺席；2 次后限制报名陌生人局；可申诉 | `/meetups/[id]`、`/me` |
| F10 | “我”页：目标卡（状态 + 想做成的事）、时间轴和路上的局；局数、搭子数、几人想再见你（至少 3 人选过才显示） | `/me`、`src/lib/goals.ts` |
| F10b | 同局的人看到的资料页：目标可隐藏，局履历次数默认不公开 | `/u/[id]` |
| F11 | 饭局日志，只自己可见 | `/me` |
| F12 | 主题饭局 + 按主题筛选 | `/meetups/new`、`/meetups` |
| F13 | 从搭子列表勾人复约、“和这桌人再约一次”、熟人局可再开放空位 | `/friends`、`/meetups/new` |
| F14 | 约时间投票：候选时间、成员勾选、发起人定时间；访客免注册投票 | `/meetups/[id]#poll`、`/i/[token]` |

信任与安全：成局前只显示人数、年龄段和口味；饭局只能在餐厅；卡片上可举报 / 拉黑；默认 AA。

## 上线（Vercel + Neon）

1. **数据库**：在 [Neon](https://neon.tech) 新建一个项目，区域选 Sydney（`aws-ap-southeast-2`），复制连接串。
2. **部署**：在 Vercel 导入这个 GitHub 仓库，Build Command 改成 `npm run build:deploy`（会先执行数据库迁移），然后填环境变量：
   - `DATABASE_URL`：Neon 的连接串
   - `APP_URL`：站点地址，例如 `https://xxx.vercel.app`
   - `ENABLE_DEV_LOGIN=false`
   - `ADMIN_EMAILS`：你自己的邮箱
   - `CRON_SECRET`：随便一串长随机字符
   - `MATCH_HARD_FILTER=false`（用户多了再改成 true）
3. **邮件**：在 [Resend](https://resend.com) 验证一个你拥有的域名，填 `RESEND_API_KEY` 和 `EMAIL_FROM`（例如 `小桌 <noreply@你的域名>`）。没有域名时只能发给自己的邮箱，可以先只用 Google 登录。
4. **Google 登录**：在 Google Cloud Console 建 OAuth 客户端（Web 应用），回调地址填 `${APP_URL}/api/auth/google/callback`，把 ID 和密钥填进 `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`。Apple 登录需要付费的 Apple Developer 账号，可以晚点再加。
5. **餐厅**：用管理员账号登录，在 `/admin` 停用示例餐厅，添加真实餐厅（系统凑局会从这里选）。
6. **定时任务**：`vercel.json` 已配置每天 01:00 UTC（悉尼中午前后）调用 `/api/cron`：补发饭后提醒、重跑凑局、清理过期登录。Vercel 免费版定时任务每天最多一次；另外每次有人打开饭局广场也会顺带补发饭后提醒。

## 通知

只发邮件，不做站内私聊。会发邮件的时刻：成局（请确认出席）、发起人定了时间、搭子邀请你、饭局结束后提醒选“想再见”。用户可以在资料页关闭。

## 管理后台（/admin）

- PRD 里的核心指标：本周 / 累计互相想再见对数、成局率、到场率、饭后选择完成率、30 天复约率
- 新用户漏斗（注册 → 资料填完 → 加入 → 吃过 → 互相想再见）和按注册周的留存，在 `/admin`，口径见 `src/lib/funnel.ts`
- 处理举报和缺席申诉：判“成立”或“撤销”，撤销后不计缺席
- 维护系统凑局用的餐厅

## 还没做

- “最大距离”：MVP 用区域代替定位
- 骚扰举报成立后的封号：目前只自动拉黑双方，需要人工处理
- Apple 登录还没在真实环境验证过（需要 Apple Developer 账号）

约时间投票只参考了 Rallly 的交互，没有使用它的代码（Rallly 是 AGPLv3）。
