const { prisma } = require("../config/prisma");
const { AppError } = require("../errors/AppError");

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
    return await prisma.$transaction(async (tx) => {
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

      return interview;
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (isConflictDatabaseError(error)) {
      throw overlapError();
    }
    throw error;
  }
}

async function rescheduleInterview(user, interviewId, input) {
  try {
    return await prisma.$transaction(async (tx) => {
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

      return tx.interview.update({
        where: { id: interview.id },
        data: { scheduledAt, endsAt, durationMinutes },
      });
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (isConflictDatabaseError(error)) {
      throw overlapError();
    }
    throw error;
  }
}

async function cancelInterview(user, interviewId) {
  return prisma.$transaction(async (tx) => {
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

    return tx.interview.update({
      where: { id: interview.id },
      data: { status: "CANCELLED" },
    });
  }, { isolationLevel: "Serializable" });
}

module.exports = { createInterview, rescheduleInterview, cancelInterview };
