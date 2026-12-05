const { prisma } = require("../config/prisma");
const { AppError } = require("../errors/AppError");
const { createNotification } = require("./notificationService");
const { sendNotificationEmail } = require("./simulatedEmailService");

function ensureOrganizationScope(user, application) {
  if (user.role === "ADMIN") return;
  if (user.role !== "HR") {
    throw new AppError(403, "You do not have permission to manage applications", "FORBIDDEN");
  }
  if (!user.organizationId || user.organizationId !== application.organizationId) {
    throw new AppError(403, "You do not have permission to manage this application", "FORBIDDEN");
  }
}

async function sendNotificationAfterTransaction(notification) {
  if (!notification) return;
  try {
    await sendNotificationEmail(notification);
  } catch (error) {
    console.error(JSON.stringify({
      level: "error",
      timestamp: new Date().toISOString(),
      code: "EMAIL_SERVICE_ERROR",
      notificationId: notification.id,
      message: error instanceof Error ? error.message : "Unexpected email service error",
    }));
  }
}

async function moveApplicationStage(user, applicationId, status) {
  const result = await prisma.$transaction(async (tx) => {
    const application = await tx.application.findUnique({
      where: { id: applicationId },
      select: { id: true, candidateId: true, organizationId: true, status: true },
    });
    if (!application) {
      throw new AppError(404, "Application not found", "APPLICATION_NOT_FOUND");
    }
    ensureOrganizationScope(user, application);
    if (application.status === status) {
      throw new AppError(409, "The application is already in this stage", "APPLICATION_STAGE_UNCHANGED");
    }

    const updated = await tx.application.update({
      where: { id: application.id },
      data: { status },
    });
    const notification = await createNotification(tx, {
      recipientId: application.candidateId,
      type: "APPLICATION_STAGE_CHANGED",
      relatedEntityId: application.id,
      dedupeKey: `APPLICATION_STAGE_CHANGED:${application.id}:${status}`,
      details: { stage: status },
    });
    return { application: updated, notification };
  }, { isolationLevel: "Serializable" });

  await sendNotificationAfterTransaction(result.notification);
  return result.application;
}

async function issueOffer(user, applicationId) {
  return respondToOffer(user, applicationId, "ISSUED");
}

async function respondToOffer(user, applicationId, offerStatus) {
  const result = await prisma.$transaction(async (tx) => {
    const application = await tx.application.findUnique({
      where: { id: applicationId },
      select: { id: true, candidateId: true, organizationId: true, status: true, offerStatus: true },
    });
    if (!application) {
      throw new AppError(404, "Application not found", "APPLICATION_NOT_FOUND");
    }

    if (offerStatus === "ISSUED") {
      ensureOrganizationScope(user, application);
      if (application.offerStatus === "ISSUED" || application.offerStatus === "ACCEPTED") {
        throw new AppError(409, "This application already has an active or accepted offer", "OFFER_ALREADY_EXISTS");
      }
    } else {
      if (user.role !== "CANDIDATE" || user.id !== application.candidateId) {
        throw new AppError(403, "You can only respond to an offer for your own application", "FORBIDDEN");
      }
      if (application.offerStatus !== "ISSUED") {
        throw new AppError(409, "There is no issued offer awaiting your response", "OFFER_NOT_ISSUED");
      }
    }

    const now = new Date();
    const data = offerStatus === "ISSUED"
      ? { offerStatus: "ISSUED", offerIssuedAt: now, status: "OFFERED" }
      : { offerStatus, offerRespondedAt: now };

    const updated = await tx.application.update({
      where: { id: application.id },
      data,
    });

    const type = offerStatus === "ISSUED"
      ? "OFFER_ISSUED"
      : offerStatus === "ACCEPTED"
        ? "OFFER_ACCEPTED"
        : "OFFER_DECLINED";

    const notification = await createNotification(tx, {
      recipientId: application.candidateId,
      type,
      relatedEntityId: application.id,
      dedupeKey: `${type}:${application.id}`,
    });

    return { application: updated, notification };
  }, { isolationLevel: "Serializable" });

  await sendNotificationAfterTransaction(result.notification);
  return result.application;
}

module.exports = { moveApplicationStage, issueOffer, respondToOffer };
