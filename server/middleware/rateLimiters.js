
const rateLimit = require("express-rate-limit");

// Registration: maximum 5 attempts per hour
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many registration attempts. Please try again later.",
  },
});

// Login: maximum 10 attempts every 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});

// OTP operations: maximum 10 requests every 15 minutes
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many OTP requests. Please try again later.",
  },
});

// Password changes and recovery: maximum 5 attempts every 15 minutes
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many password requests. Please try again later.",
  },
});

module.exports = {
  registrationLimiter,
  loginLimiter,
  otpLimiter,
  passwordLimiter,
};
