const express = require("express");
const router = express.Router();

const {
  registerStudent,
} = require("../controllers/authController");

// POST /api/auth/register
router.post("/register", registerStudent);

module.exports = router;