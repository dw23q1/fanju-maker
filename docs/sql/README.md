# New-user funnel in SQL

[`new-user-funnel.sql`](new-user-funnel.sql) answers one question: where do new users stop before they meet someone they want to see again?

The admin page calculates the same funnel in TypeScript (`src/lib/funnel.ts`). I ran both on the same local demo database on 25 December 2026 and all five steps matched:

| Step | Users | % of previous step |
|---|---|---|
| Signed up | 8 | |
| Finished profile | 7 | 88% |
| Joined a plan | 7 | 100% |
| Met in person | 6 | 86% |
| Mutual "again" | 2 | 33% |

**These eight users are made up.** The table checks that the query is right. It says nothing about how real people use Smalltable.

The example posts on the home page are not in the database, so they never enter this funnel.
