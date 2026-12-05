const { prisma } = require("../config/prisma");
const { AppError } = require("../errors/AppError");
const { createNotification } = require("./notificationService");
const { sendNotificationEmail } = require("./simulatedEmailService");

const ACTIVE_STATUSES = ["SCHEDULED"];

function overlapError() {
  return new AppError(
    409,
    "The interview time conflicts with another active interview",
    "INTERVIEW_CONFLICT"
  );
}

function ensureOrganizationScope(user, application) {
  if (user.role === "ADMIN") {
    return;
  }

  if (user.role !== "HR") {
    throw new AppError(403, "You do not have permission to manage interviews", "FORBIDDEN");
  }

  if (!user.organizationId || user.organizationId !== application.organizationId) {
    throw new AppError(403, "You do not have permission to manage this application", "FORBIDDEN");
  }
}

async function assertNoConflict(tx, { candidateId, interviewerId, roomId, scheduledAt, endsAt, excludeId }) {
  const or = [{ candidateId }];

  if (interviewerId) {
    or.push({ interviewerId });
  }

  if (roomId) {
    or.push({ roomId });
  }

  const conflicts = await tx.interview.findFirst({
    where: {
      status: { in: ACTIVE_STATUSES },
      id: excludeId ? { not: excludeId } : undefined,
      OR: or,
      scheduledAt: { lt: endsAt },
      endsAt: { gt: scheduledAt },
    },
    select: { id: true },
  });

  if (conflicts) {
    throw overlapError();
  }
}

function isConflictDatabaseError(error) {
  return (
    error &&
    (
      error.code === "P2004" ||
      error.code === "P2010" ||
      error.code === "P2034" ||
      error.code === "23P01"
    )
  );
}

async function createInterview(user, input) {
  const scheduledAt = new Date(input.scheduledAt);
  const endsAt = new Date(scheduledAt.getTime() + input.durationMinutes * 60 * 1000);

  if (scheduledAt.getTime() <= Date.now()) {
    throw new AppError(400, "The interview start time must be in the future", "INVALID_INTERVIEW_TIME");
  }

  if (endsAt <= scheduledAt) {
    throw new AppError(400, "The interview end time must be after the start time", "INVALID_INTERVIEW_TIME");
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const application = await tx.application.findUnique({
        where: { id: input.applicationId },
        include: { candidate: { select: { id: true, role: true } } },
      });

      if (!application) {
        throw new AppError(404, "Application not found", "APPLICATION_NOT_FOUND");
      }

      if (application.candidate.role !== "CANDIDATE") {
        throw new AppError(400, "The application candidate reference is invalid", "INVALID_APPLICATION_CANDIDATE");
      }

      ensureOrganizationScope(user, application);

      let interviewer = null;
      if (input.interviewerId) {
        interviewer = await tx.user.findUnique({
          where: { id: input.interviewerId },
          select: { id: true, role: true, organizationId: true },
        });

        if (!interviewer || !["HR", "ADMIN"].includes(interviewer.role)) {
          throw new AppError(400, "Interviewer not found or invalid", "INVALID_INTERVIEWER");
        }

        if (user.role === "HR" && interviewer.organizationId !== application.organizationId) {
          throw new AppError(403, "The interviewer is outside your organization", "FORBIDDEN");
        }
      }

      await assertNoConflict(tx, {
        candidateId: application.candidateId,
        interviewerId: interviewer?.id,
        roomId: input.roomId,
        scheduledAt,
        endsAt,
      });

      const interview = await tx.interview.create({
        data: {
          applicationId: application.id,
          candidateId: application.candidateId,
          interviewerId: interviewer?.id,
          roomId: input.roomId,
          scheduledAt,
          endsAt,
          durationMinutes: input.durationMinutes,
          status: "SCHEDULED",
          createdById: user.id,
        },
      });

      await tx.application.update({
        where: { id: application.id },
        data: { status: "INTERVIEW" },
      });

      const notifications = [];
      const candidateNotification = await createNotification(tx, {
        recipientId: application.candidateId,
        type: "INTERVIEW_SCHEDULED",
        relatedEntityId: interview.id,
        dedupeKey: `INTERVIEW_SCHEDULED:${interview.id}:${application.candidateId}`,
        details: { scheduledAt: scheduledAt.toISOString() },
      });
      if (candidateNotification) notifications.push(candidateNotification);

      if (interviewer?.id) {
        const interviewerNotification = await createNotification(tx, {
          recipientId: interviewer.id,
          type: "INTERVIEW_SCHEDULED",
          relatedEntityId: interview.id,
          dedupeKey: `INTERVIEW_SCHEDULED:${interview.id}:${interviewer.id}`,
          details: { scheduledAt: scheduledAt.toISOString() },
        });
        if (interviewerNotification) notifications.push(interviewerNotification);
      }

      return { interview, notifications };
    }, { isolationLevel: "Serializable" });
    await triggerEmails(result.notifications);
    return result.interview;
  } catch (error) {
    if (isConflictDatabaseError(error)) {
      throw overlapError();
    }
    throw error;
  }
}

async function rescheduleInterview(user, interviewId, input) {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const interview = await tx.interview.findUnique({
        where: { id: interviewId },
        include: { application: true },
      });

      if (!interview) {
        throw new AppError(404, "Interview not found", "INTERVIEW_NOT_FOUND");
      }

      ensureOrganizationScope(user, interview.application);

      if (interview.status === "CANCELLED") {
        throw new AppError(409, "A cancelled interview cannot be rescheduled", "INTERVIEW_CANCELLED");
      }
      if (interview.status === "COMPLETED") {
        throw new AppError(409, "A completed interview cannot be rescheduled", "INTERVIEW_COMPLETED");
      }

      const scheduledAt = new Date(input.scheduledAt);
      const durationMinutes = input.durationMinutes ?? interview.durationMinutes;
      const endsAt = new Date(scheduledAt.getTime() + durationMinutes * 60 * 1000);

      if (scheduledAt.getTime() <= Date.now()) {
        throw new AppError(400, "The interview start time must be in the future", "INVALID_INTERVIEW_TIME");
      }
      if (endsAt <= scheduledAt) {
        throw new AppError(400, "The interview end time must be after the start time", "INVALID_INTERVIEW_TIME");
      }

      await assertNoConflict(tx, {
        candidateId: interview.candidateId,
        interviewerId: interview.interviewerId,
        roomId: interview.roomId,
        scheduledAt,
        endsAt,
        excludeId: interview.id,
      });

      const updated = await tx.interview.update({
        where: { id: interview.id },
        data: { scheduledAt, endsAt, durationMinutes },
      });

      const notifications = [];
      const candidateNotification = await createNotification(tx, {
        recipientId: interview.candidateId,
        type: "INTERVIEW_RESCHEDULED",
        relatedEntityId: interview.id,
        dedupeKey: `INTERVIEW_RESCHEDULED:${interview.id}:${scheduledAt.toISOString()}:${interview.candidateId}`,
        details: { scheduledAt: scheduledAt.toISOString() },
      });
      if (candidateNotification) notifications.push(candidateNotification);

      if (interview.interviewerId) {
        const interviewerNotification = await createNotification(tx, {
          recipientId: interview.interviewerId,
          type: "INTERVIEW_RESCHEDULED",
          relatedEntityId: interview.id,
          dedupeKey: `INTERVIEW_RESCHEDULED:${interview.id}:${scheduledAt.toISOString()}:${interview.interviewerId}`,
          details: { scheduledAt: scheduledAt.toISOString() },
        });
        if (interviewerNotification) notifications.push(interviewerNotification);
      }

      return { interview: updated, notifications };
    }, { isolationLevel: "Serializable" });
    await triggerEmails(result.notifications);
    return result.interview;
  } catch (error) {
    if (isConflictDatabaseError(error)) {
      throw overlapError();
    }
    throw error;
  }
}

async function cancelInterview(user, interviewId) {
  const result = await prisma.$transaction(async (tx) => {
    const interview = await tx.interview.findUnique({
      where: { id: interviewId },
      include: { application: true },
    });

    if (!interview) {
      throw new AppError(404, "Interview not found", "INTERVIEW_NOT_FOUND");
    }

    ensureOrganizationScope(user, interview.application);

    if (interview.status === "COMPLETED") {
      throw new AppError(409, "A completed interview cannot be cancelled", "INTERVIEW_COMPLETED");
    }
    if (interview.status === "CANCELLED") {
      throw new AppError(409, "The interview is already cancelled", "INTERVIEW_ALREADY_CANCELLED");
    }

    const cancelled = await tx.interview.update({
      where: { id: interview.id },
      data: { status: "CANCELLED" },
    });

    const notifications = [];
    const candidateNotification = await createNotification(tx, {
      recipientId: interview.candidateId,
      type: "INTERVIEW_CANCELLED",
      relatedEntityId: interview.id,
      dedupeKey: `INTERVIEW_CANCELLED:${interview.id}:${interview.candidateId}`,
    });
    if (candidateNotification) notifications.push(candidateNotification);

    if (interview.interviewerId) {
      const interviewerNotification = await createNotification(tx, {
        recipientId: interview.interviewerId,
        type: "INTERVIEW_CANCELLED",
        relatedEntityId: interview.id,
        dedupeKey: `INTERVIEW_CANCELLED:${interview.id}:${interview.interviewerId}`,
      });
      if (interviewerNotification) notifications.push(interviewerNotification);
    }

    return { interview: cancelled, notifications };
  }, { isolationLevel: "Serializable" });
  await triggerEmails(result.notifications);
  return result.interview;
}

async function triggerEmails(notifications) {
  for (const notification of notifications) {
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
}

module.exports = { createInterview, rescheduleInterview, cancelInterview };
