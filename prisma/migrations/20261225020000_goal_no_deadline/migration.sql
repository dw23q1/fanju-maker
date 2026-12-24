-- 目标不再要求截止日期（Daniel 2026-12-25：太麻烦）
ALTER TABLE "Goal" ALTER COLUMN "deadline" DROP NOT NULL;
