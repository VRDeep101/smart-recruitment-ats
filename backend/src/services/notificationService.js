const { prisma } = require("../config/prisma");

const EVENT_TEMPLATES = {
  INTERVIEW_SCHEDULED: {
    title: "Interview scheduled",
    message: (details) => `Your interview is scheduled for ${details.scheduledAt}.`,
  },
  INTERVIEW_RESCHEDULED: {
    title: "Interview rescheduled",
    message: (details) => `Your interview has been rescheduled to ${details.scheduledAt}.`,
  },
  INTERVIEW_CANCELLED: {
    title: "Interview cancelled",
    message: () => "Your interview has been cancelled.",
  },
  APPLICATION_STAGE_CHANGED: {
    title: "Application stage updated",
    message: (details) => `Your application moved to ${details.stage}.`,
  },
  OFFER_ISSUED: {
    title: "Offer issued",
    message: () => "An offer has been issued for your application.",
  },
  OFFER_ACCEPTED: {
    title: "Offer accepted",
    message: () => "The offer for your application was accepted.",
  },
  OFFER_DECLINED: {
    title: "Offer declined",
    message: () => "The offer for your application was declined.",
  },
};

async function createNotification(tx, input) {
  if (!input.recipientId) {
    return null;
  }

  const recipient = await tx.user.findUnique({
    where: { id: input.recipientId },
    select: { id: true, email: true, role: true },
  });

  if (!recipient) {
    console.error(JSON.stringify({
      level: "error",
      timestamp: new Date().toISOString(),
      code: "NOTIFICATION_RECIPIENT_NOT_FOUND",
      recipientId: input.recipientId,
    }));
    return null;
  }

  const template = EVENT_TEMPLATES[input.type];
  if (!template) {
    throw new Error(`Unknown notification event type: ${input.type}`);
  }

  try {
    const notification = await tx.notification.create({
      data: {
        recipientId: recipient.id,
        type: input.type,
        title: input.title || template.title,
        message: input.message || template.message(input.details || {}),
        relatedEntityId: input.relatedEntityId,
        dedupeKey: input.dedupeKey,
      },
      include: {
        recipient: { select: { id: true, email: true, name: true } },
      },
    });
    return notification;
  } catch (error) {
    if (error.code === "P2002") {
      return null;
    }
    throw error;
  }
}

async function listNotifications(userId, { unreadOnly = false } = {}) {
  return prisma.notification.findMany({
    where: {
      recipientId: userId,
      ...(unreadOnly ? { status: "UNREAD" } : {}),
    },
    orderBy: { createdAt: "desc" },
  });
}

async function unreadCount(userId) {
  return prisma.notification.count({
    where: { recipientId: userId, status: "UNREAD" },
  });
}

async function markNotificationRead(userId, notificationId) {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, recipientId: userId },
  });

  if (!notification) {
    return null;
  }

  if (notification.status === "READ") {
    return notification;
  }

  return prisma.notification.update({
    where: { id: notification.id },
    data: { status: "READ", readAt: new Date() },
  });
}

async function markAllNotificationsRead(userId) {
  return prisma.notification.updateMany({
    where: { recipientId: userId, status: "UNREAD" },
    data: { status: "READ", readAt: new Date() },
  });
}

module.exports = {
  createNotification,
  listNotifications,
  unreadCount,
  markNotificationRead,
  markAllNotificationsRead,
};
