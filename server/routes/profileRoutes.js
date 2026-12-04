
const express = require("express");
const router = express.Router();

const {
  getProfile,
  updateProfile,
} = require("../controllers/profileController");

const {
  changePassword,
} = require("../controllers/passwordController");

const { protect } = require("../middleware/authMiddleware");

const {
  passwordLimiter,
} = require("../middleware/rateLimiters");

// Profile
router.get("/", protect, getProfile);
router.put("/", protect, updateProfile);

// Change password
router.put(
  "/change-password",
  protect,
  passwordLimiter,
  changePassword
);

module.exports = router;
