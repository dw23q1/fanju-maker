-- AlterTable
ALTER TABLE "Meetup" ADD COLUMN     "departedAt" TIMESTAMP(3),
ALTER COLUMN "maxSize" DROP NOT NULL,
ALTER COLUMN "maxSize" DROP DEFAULT;

-- AlterTable
ALTER TABLE "MeetupMember" ADD COLUMN     "removedAt" TIMESTAMP(3);
