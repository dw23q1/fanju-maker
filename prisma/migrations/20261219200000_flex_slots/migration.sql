-- “人齐再定”：发起人方便的时段、成员加入时勾的时段（只加列，不影响已有数据）
ALTER TABLE "Meetup" ADD COLUMN "flexSlots" TEXT;
ALTER TABLE "MeetupMember" ADD COLUMN "slots" TEXT;
