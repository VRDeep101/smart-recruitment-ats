CREATE TYPE "ApplicationStatus" AS ENUM ('APPLIED', 'SCREENING', 'INTERVIEW', 'SELECTED', 'OFFERED', 'REJECTED', 'WITHDRAWN');
CREATE TYPE "InterviewStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED');

ALTER TABLE "users"
ADD COLUMN "organizationId" TEXT;

CREATE INDEX "users_organizationId_idx" ON "users"("organizationId");

CREATE TABLE "applications" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "jobId" TEXT,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'APPLIED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "applications_candidateId_idx" ON "applications"("candidateId");
CREATE INDEX "applications_organizationId_idx" ON "applications"("organizationId");

ALTER TABLE "applications"
ADD CONSTRAINT "applications_candidateId_fkey"
FOREIGN KEY ("candidateId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "interviews" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "interviewerId" TEXT,
    "roomId" TEXT,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "status" "InterviewStatus" NOT NULL DEFAULT 'SCHEDULED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interviews_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "interviews_applicationId_idx" ON "interviews"("applicationId");
CREATE INDEX "interviews_candidateId_status_scheduledAt_idx" ON "interviews"("candidateId", "status", "scheduledAt");
CREATE INDEX "interviews_interviewerId_status_scheduledAt_idx" ON "interviews"("interviewerId", "status", "scheduledAt");
CREATE INDEX "interviews_roomId_status_scheduledAt_idx" ON "interviews"("roomId", "status", "scheduledAt");

ALTER TABLE "interviews"
ADD CONSTRAINT "interviews_applicationId_fkey"
FOREIGN KEY ("applicationId") REFERENCES "applications"("id")
ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "interviews_candidateId_fkey"
FOREIGN KEY ("candidateId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "interviews_interviewerId_fkey"
FOREIGN KEY ("interviewerId") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "interviews_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "users"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "interviews"
ADD CONSTRAINT "interviews_candidate_no_overlap"
EXCLUDE USING gist ("candidateId" WITH =, tsrange("scheduledAt", "endsAt", '[)') WITH &&)
WHERE ("status" = 'SCHEDULED');

ALTER TABLE "interviews"
ADD CONSTRAINT "interviews_interviewer_no_overlap"
EXCLUDE USING gist ("interviewerId" WITH =, tsrange("scheduledAt", "endsAt", '[)') WITH &&)
WHERE ("status" = 'SCHEDULED' AND "interviewerId" IS NOT NULL);

ALTER TABLE "interviews"
ADD CONSTRAINT "interviews_room_no_overlap"
EXCLUDE USING gist ("roomId" WITH =, tsrange("scheduledAt", "endsAt", '[)') WITH &&)
WHERE ("status" = 'SCHEDULED' AND "roomId" IS NOT NULL);
