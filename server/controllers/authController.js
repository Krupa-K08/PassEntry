const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

// Register a new student
const registerStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      rollNumber,
      academicYear,
      branch,
      password,
    } = req.body;

    // 1. Check required fields
    if (
      !name ||
      !email ||
      !rollNumber ||
      !academicYear ||
      !branch ||
      !password
    ) {
      return res.status(400).json({
        message: "Please fill in all required fields.",
      });
    }

    // 2. Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // 3. Validate college email format
    const emailRegex = /^\d{10}@tcetmumbai\.in$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please use your valid college email address.",
      });
    }

    // 4. Validate password
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          "Password must contain at least 8 characters, one uppercase letter, one lowercase letter, and one number.",
      });
    }

    // 5. Check academic year
    const validYears = [
      "1st Year",
      "2nd Year",
      "3rd Year",
      "4th Year",
    ];

    if (!validYears.includes(academicYear)) {
      return res.status(400).json({
        message: "Invalid academic year.",
      });
    }

    // 6. Check programme
    const validBranches = [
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
    ];

    if (!validBranches.includes(branch)) {
      return res.status(400).json({
        message: "Invalid programme selected.",
      });
    }

    // 7. Check if email already exists
    const existingStudent = await Student.findOne({
      email: normalizedEmail,
    });

    if (existingStudent) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    // 8. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 9. Generate a 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    // 10. Hash OTP before storing it
    const otpHash = await bcrypt.hash(otp, 10);

    // 11. Set OTP expiry to 5 minutes
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // 12. Create student
    const student = new Student({
      name: name.trim(),
      email: normalizedEmail,
      rollNumber: rollNumber.trim(),
      academicYear,
      branch,
      password: hashedPassword,
      otpHash,
      otpExpiresAt,
      isVerified: false,
    });

    await student.save();

    // 13. Send response
    const response = {
      message: "Registration successful. Please verify your email.",
      email: student.email,
    };

    // Development mode only: return OTP for testing
    if (
      process.env.NODE_ENV !== "production" &&
      process.env.OTP_MODE === "development"
    ) {
      response.developmentOTP = otp;
    }

    return res.status(201).json(response);
  } catch (error) {
    // Handle duplicate email index errors
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      message: "Something went wrong during registration.",
    });
  }
};

module.exports = {
  registerStudent,
};