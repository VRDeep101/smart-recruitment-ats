const express = require("express");
const { authenticate } = require("../middleware/authenticate");
const { asyncHandler } = require("../middleware/asyncHandler");
const notificationController = require("../controllers/notificationController");
const { validateParams } = require("../middleware/validate");
const { z } = require("zod");

const router = express.Router();

router.use(authenticate);
router.get("/", asyncHandler(notificationController.list));
router.get("/unread-count", asyncHandler(notificationController.unreadCount));
router.patch("/read-all", asyncHandler(notificationController.markAllRead));
router.patch(
  "/:notificationId/read",
  validateParams(z.object({ notificationId: z.string().trim().min(1).max(191) }).strict()),
  asyncHandler(notificationController.markRead)
);

module.exports = router;
