const express = require("express");
const { authenticate } = require("../middleware/authenticate");
const { authorizeRoles } = require("../middleware/authorizeRoles");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../middleware/asyncHandler");
const {
  createInterviewSchema,
  rescheduleInterviewSchema,
} = require("../validation/interviewValidation");
const interviewController = require("../controllers/interviewController");

const router = express.Router();
const manageInterview = [authenticate, authorizeRoles("ADMIN", "HR")];

router.post(
  "/",
  ...manageInterview,
  validate(createInterviewSchema),
  asyncHandler(interviewController.create)
);

router.patch(
  "/:interviewId",
  ...manageInterview,
  validate(rescheduleInterviewSchema),
  asyncHandler(interviewController.reschedule)
);

router.delete(
  "/:interviewId",
  ...manageInterview,
  asyncHandler(interviewController.cancel)
);

module.exports = router;
