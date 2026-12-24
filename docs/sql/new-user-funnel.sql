-- New-user funnel for PostgreSQL. Read-only. Same definitions as src/lib/funnel.ts (shown in /admin).
-- Each step only counts people who also passed the step before it.
WITH profile_done AS (
  SELECT id AS user_id FROM "User"
  WHERE "avatarUrl" LIKE 'data:image/%' AND nickname <> '' AND bio <> '' AND "ageRange" IS NOT NULL
    AND jsonb_array_length(tags::jsonb) >= 3
),
joined AS (
  SELECT DISTINCT "userId" AS user_id FROM "MeetupMember"
),
happened AS (          -- at least 2 people still in, and the 3-hour slot is over
  SELECT m.id
  FROM "Meetup" m
  JOIN "MeetupMember" mm ON mm."meetupId" = m.id AND mm."cancelledAt" IS NULL
  WHERE NOT m.cancelled AND m."startsAt" + INTERVAL '3 hours' <= NOW()
  GROUP BY m.id
  HAVING COUNT(*) >= 2
),
showed_up AS (         -- leave out anyone reported as a no-show (unless the report was dismissed)
  SELECT DISTINCT mm."userId" AS user_id
  FROM "MeetupMember" mm
  JOIN happened h ON h.id = mm."meetupId"
  LEFT JOIN "Report" r ON r."meetupId" = mm."meetupId" AND r."reportedId" = mm."userId"
                      AND r.kind = 'NO_SHOW' AND r.status <> 'DISMISSED'
  WHERE mm."cancelledAt" IS NULL AND r.id IS NULL
),
mutual AS (            -- both people said they would meet again
  SELECT DISTINCT a."raterId" AS user_id
  FROM "Rating" a
  JOIN "Rating" b ON b."raterId" = a."rateeId" AND b."rateeId" = a."raterId"
  WHERE a.value = 'AGAIN' AND b.value = 'AGAIN'
),
steps AS (
  SELECT 1 AS n, 'signed up' AS step, COUNT(*) AS users FROM "User"
  UNION ALL SELECT 2, 'finished profile', COUNT(*) FROM profile_done
  UNION ALL SELECT 3, 'joined a plan',    COUNT(*) FROM profile_done JOIN joined USING (user_id)
  UNION ALL SELECT 4, 'met in person',    COUNT(*) FROM profile_done JOIN joined USING (user_id) JOIN showed_up USING (user_id)
  UNION ALL SELECT 5, 'mutual "again"',   COUNT(*) FROM profile_done JOIN joined USING (user_id) JOIN showed_up USING (user_id) JOIN mutual USING (user_id)
)
SELECT step, users, ROUND(100.0 * users / NULLIF(LAG(users) OVER (ORDER BY n), 0)) AS pct_of_previous
FROM steps ORDER BY n;
