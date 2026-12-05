const { prisma } = require("../config/prisma");

const MAX_ATTEMPTS = 3;

async function simulateDelivery(_payload) {
  const forcedFailures = process.env.SIMULATED_EMAIL_FAILURES;
  if (forcedFailures && Number(forcedFailures) > 0) {
    const remaining = Number(forcedFailures);
    return { success: false, error: `Simulated delivery failure (${remaining})` };
  }
  return { success: true };
}

async function sendNotificationEmail(notification) {
  if (!notification?.recipient?.email) {
    return null;
  }

  const payload = {
    to: notification.recipient.email,
    subject: notification.title,
    body: notification.message,
  };

  let email = await prisma.emailDelivery.findUnique({
    where: { notificationId: notification.id },
  });

  if (!email) {
    email = await prisma.emailDelivery.create({
      data: {
        notificationId: notification.id,
        recipientEmail: payload.to,
        subject: payload.subject,
        body: payload.body,
        status: "PENDING",
        attemptCount: 0,
        maxAttempts: MAX_ATTEMPTS,
      },
    });
  } else if (email.status === "SENT") {
    return email;
  }

  for (let attempt = email.attemptCount + 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const result = await simulateDelivery(payload);
      if (result.success) {
        return prisma.emailDelivery.update({
          where: { id: email.id },
          data: {
            status: "SENT",
            attemptCount: attempt,
            lastError: null,
            sentAt: new Date(),
          },
        });
      }

      email = await prisma.emailDelivery.update({
        where: { id: email.id },
        data: {
          status: attempt === MAX_ATTEMPTS ? "FAILED" : "PENDING",
          attemptCount: attempt,
          lastError: result.error || "Simulated delivery failure",
        },
      });
    } catch (error) {
      email = await prisma.emailDelivery.update({
        where: { id: email.id },
        data: {
          status: attempt === MAX_ATTEMPTS ? "FAILED" : "PENDING",
          attemptCount: attempt,
          lastError: error instanceof Error ? error.message : "Unexpected delivery error",
        },
      });
    }
  }

  return email;
}

module.exports = { MAX_ATTEMPTS, simulateDelivery, sendNotificationEmail };
