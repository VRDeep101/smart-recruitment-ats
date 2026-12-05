const express = require("express");
const { authenticate } = require("../middleware/authenticate");
const { authorizeRoles } = require("../middleware/authorizeRoles");
const { validate, validateParams } = require("../middleware/validate");
const { asyncHandler } = require("../middleware/asyncHandler");
const {
  createInterviewSchema,
  rescheduleInterviewSchema,
  interviewIdParamSchema,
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
  validateParams(interviewIdParamSchema),
  validate(rescheduleInterviewSchema),
  asyncHandler(interviewController.reschedule)
);

router.delete(
  "/:interviewId",
  ...manageInterview,
  validateParams(interviewIdParamSchema),
  asyncHandler(interviewController.cancel)
);

module.exports = router;
