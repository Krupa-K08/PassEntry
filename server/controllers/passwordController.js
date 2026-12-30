const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const MAX_OTP_ATTEMPTS = 3;
const OTP_EXPIRY = 2 * 60 * 1000;
const RESEND_COOLDOWN = 60 * 1000;
const SECRETARY_EMAIL = "secretary@tcetmumbai.in";

const generateOTP = () => crypto.randomInt(100000, 1000000).toString();

const isValidCollegeEmail = (email) =>
  typeof email === "string" &&
  (
    /^\d{10}@tcetmumbai\.in$/i.test(email.trim()) ||
    email.trim().toLowerCase() === SECRETARY_EMAIL
  );

const isStrongPassword = (password) =>
  typeof password === "string" &&
  password.length >= 8 &&
  /[A-Z]/.test(password) &&
  /[a-z]/.test(password) &&
  /\d/.test(password);

// CHANGE PASSWORD - logged-in users
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      !currentPassword ||
      !isStrongPassword(newPassword)
    ) {
      return res.status(400).json({
        message:
          "New password must contain at least 8 characters, one uppercase letter, one lowercase letter, and one number.",
      });
    }

    const student = await Student.findById(req.student._id).select("+password");

    if (!student) {
      return res.status(404).json({ message: "Account not found." });
    }

    const isMatch = await bcrypt.compare(currentPassword, student.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Your current password is incorrect.",
      });
    }

    if (await bcrypt.compare(newPassword, student.password)) {
      return res.status(400).json({
        message: "Your new password must be different.",
      });
    }

    student.password = await bcrypt.hash(newPassword, 12);
    await student.save();

    return res.status(200).json({
      message: "Password changed successfully!",
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    return res.status(500).json({
      message: "Unable to change password.",
    });
  }
};

// FORGOT PASSWORD - GENERATE OTP
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!isValidCollegeEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid TCET college email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const student = await Student.findOne({
      email: normalizedEmail,
    }).select("+otpLastSentAt +otpHash +otpExpiresAt +otpAttempts +otpPurpose");

    if (!student || !student.isVerified) {
      return res.status(200).json({
        message: "If a verified account exists, a reset OTP will be generated.",
      });
    }

    if (
      student.otpLastSentAt &&
      Date.now() - student.otpLastSentAt.getTime() < RESEND_COOLDOWN
    ) {
      const secondsRemaining = Math.ceil(
        (RESEND_COOLDOWN -
          (Date.now() - student.otpLastSentAt.getTime())) / 1000
      );

      return res.status(429).json({
        message: `Please wait ${secondsRemaining} seconds before requesting another OTP.`,
        secondsRemaining,
      });
    }

    const otp = generateOTP();

    student.otpHash = await bcrypt.hash(otp, 10);
    student.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY);
    student.otpAttempts = 0;
    student.otpLastSentAt = new Date();
    student.otpPurpose = "password_reset";

    await student.save();

    const response = {
      message: "Password reset OTP generated.",
    };

    // Development only: frontend uses this to show a browser notification.
    if (
      process.env.NODE_ENV !== "production" &&
      process.env.OTP_MODE === "development"
    ) {
      response.developmentOTP = otp;
    }

    return res.status(200).json(response);
  } catch (error) {
    console.error("Forgot password error:", error.message);
    return res.status(500).json({
      message: "Unable to process password reset request.",
    });
  }
};

// RESET PASSWORD - VERIFY OTP
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!isValidCollegeEmail(email) || typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: "Please provide a valid college email and 6-digit OTP.",
      });
    }

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        message:
          "Password must contain at least 8 characters, one uppercase letter, one lowercase letter, and one number.",
      });
    }

    const student = await Student.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password +otpHash +otpExpiresAt +otpAttempts +otpPurpose");

    if (
      !student ||
      !student.isVerified ||
      !student.otpHash ||
      student.otpPurpose !== "password_reset"
    ) {
      return res.status(400).json({
        message: "Invalid or expired password reset OTP.",
      });
    }

    if (!student.otpExpiresAt || student.otpExpiresAt.getTime() < Date.now()) {
      student.otpHash = undefined;
      student.otpExpiresAt = undefined;
      student.otpAttempts = 0;
      student.otpPurpose = undefined;
      await student.save();

      return res.status(400).json({
        message: "OTP has expired. Please request a new one.",
      });
    }

    if (student.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        message: "Maximum OTP attempts reached. Please request a new OTP.",
      });
    }

    const isValid = await bcrypt.compare(otp, student.otpHash);

    if (!isValid) {
      student.otpAttempts += 1;
      const remaining = MAX_OTP_ATTEMPTS - student.otpAttempts;

      if (remaining === 0) {
        student.otpHash = undefined;
        student.otpExpiresAt = undefined;
        student.otpPurpose = undefined;
      }

      await student.save();

      return res.status(400).json({
        message:
          remaining === 0
            ? "Maximum attempts reached. Please request a new OTP."
            : `Incorrect OTP. ${remaining} attempt(s) remaining.`,
        attemptsRemaining: remaining,
      });
    }

    if (await bcrypt.compare(newPassword, student.password)) {
      return res.status(400).json({
        message: "Your new password must be different from your current password.",
      });
    }

    student.password = await bcrypt.hash(newPassword, 12);
    student.otpHash = undefined;
    student.otpExpiresAt = undefined;
    student.otpAttempts = 0;
    student.otpLastSentAt = undefined;
    student.otpPurpose = undefined;

    await student.save();

    return res.status(200).json({
      message: "Password reset successfully! You can now log in.",
    });
  } catch (error) {
    console.error("Reset password error:", error.message);
    return res.status(500).json({
      message: "Unable to reset password.",
    });
  }
};

module.exports = {
  changePassword,
  forgotPassword,
  resetPassword,
};