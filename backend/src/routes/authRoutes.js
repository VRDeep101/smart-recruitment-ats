const express = require("express");
const rateLimit = require("express-rate-limit");
const { env } = require("../config/env");
const { validate } = require("../middleware/validate");
const { authenticate } = require("../middleware/authenticate");
const { registerSchema, loginSchema } = require("../validation/authValidation");
const authController = require("../controllers/authController");
const { asyncHandler } = require("../middleware/asyncHandler");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler(_request, response) {
    response.status(429).json({
      success: false,
      message: "Too many authentication attempts",
      error: { code: "AUTH_RATE_LIMITED" },
    });
  },
});

router.post("/register", validate(registerSchema), asyncHandler(authController.register));
router.post("/login", authLimiter, validate(loginSchema), asyncHandler(authController.login));
router.get("/me", authenticate, asyncHandler(authController.me));

module.exports = router;
