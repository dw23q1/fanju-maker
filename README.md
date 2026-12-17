# 搭子饭局 · 悉尼（fanju-maker）

按口味、区域和预算把人凑成 4–6 人的小饭局；吃完互相“想再见”的人成为饭友，之后一键复约。也可以当朋友之间的约饭工具：发一个投票链接到微信，大家不用注册就能选时间。

需求见 PRD v0.3（Claude Doc）。“搭子饭局”是临时名字。

## 本地运行

```bash
npm install          # 会自动 prisma generate
cp .env.example .env
npx prisma migrate dev
npm run db:seed      # 写入 8 个演示用户和几场饭局
npm run dev
```

打开 http://localhost:3000 ，在登录页底部的“开发模式”输入 `test1@example.com`，就能以“小林”的身份体验：有饭友邀请、可报名的已成局饭局、已结束可选“想再见”的饭局，系统凑局时段里已经有 3 人在等。

```bash
npm test             # 单元测试：成局判定、饭友互选、屏蔽、缺席、凑局算法、悉尼时区
npm run build
```

## MVP 功能对照 PRD

| 编号 | 功能 | 实现位置 |
| --- | --- | --- |
| F1 | Google / Apple / 邮箱链接登录，不用手机号；资料必填才能报名 | `/login`、`/profile`、`src/app/api/auth/*` |
| F2 | 菜系多选、忌口、收藏餐厅 | `/profile` |
| F3 | 区域 + 人均预算；冷启动期只排序不硬过滤（`MATCH_HARD_FILTER`） | `/meetups` 排序、`src/lib/matching.ts` |
| F4 | 用户发起（默认）+ 报名固定时段系统凑局，4–6 人 | `/meetups/new`、`/match` |
| F5 | 成局且确认出席后显示成员卡片、共同点；饭前留言板（饭后关闭） | `/meetups/[id]` |
| F6 | 饭后对每人选“想再见 / 无所谓 / 不想再见”，不公开 | `/meetups/[id]` |
| F7 | 双方都选“想再见”才成为饭友 | `/friends` |
| F8 | “不想再见”或拉黑的人不会再同桌（凑局和报名都拦截） | `src/lib/social.ts` |
| F9 | 确认出席；同桌举报缺席 + 开饭前 24 小时内退出记缺席；2 次后限制报名陌生人局；可申诉 | `/meetups/[id]`、`/me` |
| F10 | 自己的汇总数据（吃过几次、多少人想再见你、饭友数），不显示谁选了什么 | `/me` |
| F11 | 饭局日志，只自己可见 | `/me` |
| F12 | 主题饭局 + 按主题筛选 | `/meetups/new`、`/meetups` |
| F13 | 从饭友列表勾人复约、“和这桌人再约一次”、熟人局可再开放空位 | `/friends`、`/meetups/new` |
| F14 | 约时间投票：候选时间、成员勾选、发起人定时间；访客免注册投票 | `/meetups/[id]#poll`、`/i/[token]` |

信任与安全：成局前只显示人数、年龄段和口味；饭局只能在餐厅；卡片上可举报 / 拉黑；默认 AA。

## 上线前要做的事

- 关闭 `ENABLE_DEV_LOGIN`，配置 Google（和可选的 Apple）OAuth、`RESEND_API_KEY`。
- 数据库换成 Postgres：`prisma/schema.prisma` 的 provider 改为 `postgresql`，`src/lib/db.ts` 换成 `@prisma/adapter-pg`。
- `src/lib/restaurants.ts` 里系统凑局用的餐厅是占位示例，要换成真实餐厅。
- 目前没有邮件或推送通知：成局、定时间、饭后选择都只在站内显示。
- 举报和申诉只入库，还没有管理后台，需要先直接查数据库人工处理。
- 头像只支持填图片链接，还没做上传。
- “最大距离”没有做：MVP 用区域代替定位。

约时间投票只参考了 Rallly 的交互，没有使用它的代码（Rallly 是 AGPLv3）。
