jest.mock("../src/config/prisma", () => ({
  prisma: {
    notification: {
      count: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  },
}));

const { prisma } = require("../src/config/prisma");
const notificationService = require("../src/services/notificationService");

describe("notification ownership", () => {
  beforeEach(() => jest.clearAllMocks());

  test("returns unread count only for the supplied recipient", async () => {
    prisma.notification.count.mockResolvedValue(2);
    await expect(notificationService.unreadCount("candidate-1")).resolves.toBe(2);
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { recipientId: "candidate-1", status: "UNREAD" },
    });
  });

  test("does not allow marking another user's notification", async () => {
    prisma.notification.findFirst.mockResolvedValue(null);
    await expect(
      notificationService.markNotificationRead("candidate-1", "notification-2")
    ).resolves.toBeNull();
  });

  test("marks all notifications only for the supplied recipient", async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 3 });
    await notificationService.markAllNotificationsRead("candidate-1");
    expect(prisma.notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { recipientId: "candidate-1", status: "UNREAD" },
      })
    );
  });
});
