const express = require("express");
const { authenticate } = require("../middleware/authenticate");
const { authorizeRoles } = require("../middleware/authorizeRoles");
const { asyncHandler } = require("../middleware/asyncHandler");
const { validate, validateParams } = require("../middleware/validate");
const { applicationIdParamSchema, stageSchema } = require("../validation/applicationValidation");
const applicationController = require("../controllers/applicationController");

const router = express.Router();
const manageApplication = [authenticate, authorizeRoles("ADMIN", "HR")];

router.patch(
  "/:applicationId/stage",
  ...manageApplication,
  validateParams(applicationIdParamSchema),
  validate(stageSchema),
  asyncHandler(applicationController.moveStage)
);
router.post(
  "/:applicationId/offer",
  ...manageApplication,
  validateParams(applicationIdParamSchema),
  asyncHandler(applicationController.issueOffer)
);
router.post(
  "/:applicationId/offer/accept",
  authenticate,
  authorizeRoles("CANDIDATE"),
  validateParams(applicationIdParamSchema),
  asyncHandler(applicationController.acceptOffer)
);
router.post(
  "/:applicationId/offer/decline",
  authenticate,
  authorizeRoles("CANDIDATE"),
  validateParams(applicationIdParamSchema),
  asyncHandler(applicationController.declineOffer)
);

module.exports = router;
