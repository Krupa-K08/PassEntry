
const express = require("express");
const router = express.Router();

const {
  registerStudent,
  verifyOTP,
  resendOTP,
  loginStudent,
} = require("../controllers/authController");

const {
  forgotPassword,
  resetPassword,
} = require("../controllers/passwordController");

const {
  registrationLimiter,
  loginLimiter,
  otpLimiter,
  passwordLimiter,
} = require("../middleware/rateLimiters");

// Registration
router.post("/register", registrationLimiter, registerStudent);

// Email verification
router.post("/verify-otp", otpLimiter, verifyOTP);
router.post("/resend-otp", otpLimiter, resendOTP);

// Login
router.post("/login", loginLimiter, loginStudent);

// Password recovery
router.post("/forgot-password", passwordLimiter, forgotPassword);
router.post("/reset-password", passwordLimiter, resetPassword);

module.exports = router;
