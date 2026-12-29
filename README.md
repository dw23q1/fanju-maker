# Smalltable

Small, semi-formal meetups in Sydney for careers, study and shared goals, such as swapping resumes, mock interviews and industry talks.

The first version was a casual dining app. In a ten-person test it only worked as an acquaintance network: friends used it to plan with friends, which a group chat already does. The product is now about meeting people outside your circle. That usually takes more effort, because you don't know who they are or what they do, so everyone has a profile the others can read before they meet.

**Try it:** [fanju-maker.vercel.app/meetups?lang=en](https://fanju-maker.vercel.app/meetups?lang=en) (you can look around without an account)

The site is new. When there are few real plans, it shows made-up ones in a separate section, each labelled "Example". Pages are in English and Chinese; the admin page is still Chinese only. The repository is called `fanju-maker` because the first version was a dinner planner ("fanju" is a meal with friends).

## How it works

1. **Find or post a plan.** Say what it's for: a resume swap, a study group, a talk. In person or online.
2. **Agree on a time.** Set one, or let the group vote. Friends can vote from an invite link without signing up.
3. **See who's coming.** A plan closes to new people two hours before it starts, or earlier if the host decides. From then on, the people going can open each other's profiles: what they study, where they are now, such as looking for work, and the goal they're working towards. It needs at least two people to go ahead.
4. **Meet, then choose who to see again.** Everyone picks "Again", "Either way" or "Not again" for each person.

## Product decisions

- **Two people are linked only if both choose "Again".** One-sided answers are never shown.
- **"Not again" and blocking work both ways.** Neither person sees plans the other has joined.
- **You can delete your account yourself.** Your details are wiped straight away. Plans you went to stay in other people's history under a deleted name.
- **No-shows count.** Leaving after a plan has closed, or being reported absent, goes on your record. You can appeal.
- **The main number is pairs who both choose "Again".** The admin page also shows where new users stop between signing up and that point. The same funnel is written in SQL in [`docs/sql`](docs/sql).

## Run it locally

You need Node.js and PostgreSQL 16 or later. With Docker:

```bash
docker run -d --name smalltable-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=fanju -p 5432:5432 postgres:16
```

```bash
npm install                # also generates the Prisma client
cp .env.example .env
npx prisma migrate dev
npm run db:seed            # adds 8 made-up users and a few plans
npm run dev
```

Open http://localhost:3000 and sign in as `test1@example.com` with the development login. Without a `RESEND_API_KEY`, sign-in links and emails are printed in the terminal. To open `/admin`, set `ADMIN_EMAILS=test1@example.com` in `.env`.

```bash
npm test
npm run build
```

## Where things are

| Path | What it does |
| --- | --- |
| `src/app/meetups` | Home feed, plan page, voting, new plan form |
| `src/app/i/[token]` | Invite link and voting without an account |
| `src/app/admin` | Metrics, reports and appeals |
| `src/app/rules`, `privacy`, `feedback`, `account` | Community rules, privacy policy, feedback form, account deletion |
| `src/app/api/og` | Preview image for shared links |
| `src/app/me` | Your goal, timeline, past plans and friends |
| `src/app/u/[id]` | What people who have met you can see |
| `src/lib/goals.ts` | Goal, timeline and notes rules |
| `src/lib/rules.ts` | When a plan goes ahead, mutual "Again", who is kept apart |
| `src/lib/funnel.ts` | New-user funnel and weekly groups |
| `src/lib/templates.ts` | Ready-made plans such as mock interviews. Add or delete an entry to change the list |
| `src/lib/pilot.ts` | Should the pilot go on: full tables, attendance, coming back within two weeks |
| `src/lib/matching.ts` | Automatic dinner groups from the first version. The page still exists at `/match` but nothing links to it |
| `prisma/schema.prisma` | Database tables |
| `tests` | Unit tests |

Built with Next.js, TypeScript, Prisma, PostgreSQL and Tailwind CSS.

## Deploy

The live site runs on Vercel with a Neon database.

1. Create a Neon project and copy its connection string into `DATABASE_URL`.
2. Import the repository into Vercel and set the build command to `npm run build:deploy`, which runs database migrations first.
3. Create a second Neon project for previews and set its connection string as `PREVIEW_DATABASE_URL`, for the Preview environment only. Preview builds run migrations too, so they must not share the live database.
4. Set the variables listed in [`.env.example`](.env.example). `ENABLE_DEV_LOGIN` must be `false` in production.
5. For Google sign-in, add `${APP_URL}/api/auth/google/callback` as the callback address.
6. `vercel.json` runs `/api/cron` once a day for reminders and clean-up.

## Not done yet

- English version of the admin page
- Distance search (plans show an area instead)
- Account bans after a confirmed harassment report; today the two people are only blocked from each other
- Apple sign-in has not been tested with a real Apple developer account

Time voting was inspired by [Rallly](https://github.com/lukevella/rallly). None of its code is used here.
