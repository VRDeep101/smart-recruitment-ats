const express = require("express");
const { authenticate } = require("../middleware/authenticate");
const { authorizeRoles } = require("../middleware/authorizeRoles");
const { resumeUpload } = require("../middleware/resumeUpload");
const { asyncHandler } = require("../middleware/asyncHandler");
const candidateController = require("../controllers/candidateController");

const router = express.Router();

router.post(
  "/resume",
  authenticate,
  authorizeRoles("CANDIDATE"),
  resumeUpload,
  asyncHandler(candidateController.uploadResume)
);

module.exports = router;
