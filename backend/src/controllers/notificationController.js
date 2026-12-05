const notificationService = require("../services/notificationService");
const { AppError } = require("../errors/AppError");

async function list(request, response) {
  const notifications = await notificationService.listNotifications(request.user.id);
  response.status(200).json({
    success: true,
    data: { notifications },
  });
}

async function unreadCount(request, response) {
  const count = await notificationService.unreadCount(request.user.id);
  response.status(200).json({
    success: true,
    data: { unreadCount: count },
  });
}

async function markRead(request, response) {
  const notification = await notificationService.markNotificationRead(
    request.user.id,
    request.params.notificationId
  );

  if (!notification) {
    throw new AppError(404, "Notification not found", "NOTIFICATION_NOT_FOUND");
  }

  response.status(200).json({
    success: true,
    message: "Notification marked as read",
    data: { notification },
  });
}

async function markAllRead(request, response) {
  const result = await notificationService.markAllNotificationsRead(request.user.id);
  response.status(200).json({
    success: true,
    message: "All notifications marked as read",
    data: { updatedCount: result.count },
  });
}

module.exports = { list, unreadCount, markRead, markAllRead };
