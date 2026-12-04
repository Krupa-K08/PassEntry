
const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    rollNumber: {
      type: String,
      required: true,
      trim: true,
    },

    academicYear: {
      type: String,
      required: true,
      enum: ["1st Year", "2nd Year", "3rd Year", "4th Year"],
    },

    branch: {
      type: String,
      required: true,
      enum: [
        "B.E. Computer Engineering",
        "B.E. Information Technology",
        "B.E. Electronics & Tele-Communication",
        "B.E. Electronics and Computer Science",
        "B.E. Mechanical Engineering",
        "B.E. Civil Engineering",
        "B.E. Computer Science and Engineering (Cyber Security)",
        "B.E. Mechanical and Mechatronics Engineering (Additive Manufacturing)",
        "B.Tech – Artificial Intelligence & Machine Learning",
        "B.Tech – Artificial Intelligence & Data Science",
        "BBA",
      ],
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    otpHash: {
      type: String,
      select: false,
    },

    otpExpiresAt: {
      type: Date,
      select: false,
    },

    // OTP security fields
    otpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    otpLastSentAt: {
      type: Date,
      select: false,
    },

    otpPurpose: {
      type: String,
      enum: ["email_verification", "password_reset"],
      select: false,
    },

    role: {
      type: String,
      enum: ["student", "secretary"],
      default: "student",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Student", studentSchema);
