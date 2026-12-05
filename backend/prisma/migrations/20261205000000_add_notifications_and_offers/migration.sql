CREATE TYPE "NotificationType" AS ENUM (
    'INTERVIEW_SCHEDULED',
    'INTERVIEW_RESCHEDULED',
    'INTERVIEW_CANCELLED',
    'APPLICATION_STAGE_CHANGED',
    'OFFER_ISSUED',
    'OFFER_ACCEPTED',
    'OFFER_DECLINED'
);
CREATE TYPE "NotificationStatus" AS ENUM ('UNREAD', 'READ');
CREATE TYPE "EmailDeliveryStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');
CREATE TYPE "OfferStatus" AS ENUM ('NONE', 'ISSUED', 'ACCEPTED', 'DECLINED');

ALTER TABLE "applications"
ADD COLUMN "offerStatus" "OfferStatus" NOT NULL DEFAULT 'NONE',
ADD COLUMN "offerIssuedAt" TIMESTAMP(3),
ADD COLUMN "offerRespondedAt" TIMESTAMP(3);

CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "relatedEntityId" TEXT,
    "status" "NotificationStatus" NOT NULL DEFAULT 'UNREAD',
    "dedupeKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "notifications_dedupeKey_key" ON "notifications"("dedupeKey");
CREATE INDEX "notifications_recipientId_status_createdAt_idx"
ON "notifications"("recipientId", "status", "createdAt");
CREATE INDEX "notifications_recipientId_createdAt_idx"
ON "notifications"("recipientId", "createdAt");

ALTER TABLE "notifications"
ADD CONSTRAINT "notifications_recipientId_fkey"
FOREIGN KEY ("recipientId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "email_deliveries" (
    "id" TEXT NOT NULL,
    "notificationId" TEXT NOT NULL,
    "recipientEmail" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "EmailDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "lastError" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_deliveries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "email_deliveries_notificationId_key"
ON "email_deliveries"("notificationId");
CREATE INDEX "email_deliveries_status_createdAt_idx"
ON "email_deliveries"("status", "createdAt");

ALTER TABLE "email_deliveries"
ADD CONSTRAINT "email_deliveries_notificationId_fkey"
FOREIGN KEY ("notificationId") REFERENCES "notifications"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
