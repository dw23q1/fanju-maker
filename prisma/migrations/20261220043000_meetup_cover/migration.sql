ALTER TABLE "Meetup" ADD COLUMN "coverAt" TIMESTAMP(3);

CREATE TABLE "MeetupCover" (
    "meetupId" TEXT NOT NULL,
    "data" TEXT NOT NULL,

    CONSTRAINT "MeetupCover_pkey" PRIMARY KEY ("meetupId")
);

ALTER TABLE "MeetupCover" ADD CONSTRAINT "MeetupCover_meetupId_fkey" FOREIGN KEY ("meetupId") REFERENCES "Meetup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
