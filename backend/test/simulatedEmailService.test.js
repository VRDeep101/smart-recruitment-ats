jest.mock("../src/config/prisma", () => ({
  prisma: {
    emailDelivery: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

const { prisma } = require("../src/config/prisma");
const { sendNotificationEmail, MAX_ATTEMPTS } = require("../src/services/simulatedEmailService");

describe("simulated email delivery", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.SIMULATED_EMAIL_FAILURES;
  });

  test("delivers successfully and records SENT status", async () => {
    prisma.emailDelivery.findUnique.mockResolvedValue(null);
    prisma.emailDelivery.create.mockResolvedValue({
      id: "email-1",
      notificationId: "notification-1",
      attemptCount: 0,
      status: "PENDING",
    });
    prisma.emailDelivery.update.mockResolvedValue({
      id: "email-1",
      status: "SENT",
      attemptCount: 1,
    });

    const result = await sendNotificationEmail({
      id: "notification-1",
      title: "Interview scheduled",
      message: "Your interview was scheduled.",
      recipient: { email: "candidate@example.com" },
    });

    expect(result.status).toBe("SENT");
    expect(result.attemptCount).toBe(1);
  });

  test("retries at most three times and ends in FAILED", async () => {
    process.env.SIMULATED_EMAIL_FAILURES = "1";
    prisma.emailDelivery.findUnique.mockResolvedValue(null);
    prisma.emailDelivery.create.mockResolvedValue({
      id: "email-2",
      notificationId: "notification-2",
      attemptCount: 0,
      status: "PENDING",
    });
    prisma.emailDelivery.update.mockImplementation(async ({ data }) => ({
      id: "email-2",
      ...data,
    }));

    const result = await sendNotificationEmail({
      id: "notification-2",
      title: "Offer issued",
      message: "An offer was issued.",
      recipient: { email: "candidate@example.com" },
    });

    expect(MAX_ATTEMPTS).toBe(3);
    expect(result.status).toBe("FAILED");
    expect(result.attemptCount).toBe(3);
    expect(prisma.emailDelivery.update).toHaveBeenCalledTimes(3);
  });
});
