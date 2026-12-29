-- 只加两个可为空的列，不改动旧数据
ALTER TABLE "Meetup" ADD COLUMN "templateKey" TEXT;
ALTER TABLE "MeetupMember" ADD COLUMN "via" TEXT;
