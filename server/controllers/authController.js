
const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const MAX_OTP_ATTEMPTS = 3;
const OTP_EXPIRY = 2 * 60 * 1000;
const RESEND_COOLDOWN = 60 * 1000;
const SECRETARY_EMAIL = "secretary@tcetmumbai.in";

const branches = [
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

const academicYears = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
];

const generateOTP = () =>
  crypto.randomInt(100000, 1000000).toString();

const isStrongPassword = (password) =>
  typeof password === "string" &&
  password.length >= 8 &&
  /[A-Z]/.test(password) &&
  /[a-z]/.test(password) &&
  /\d/.test(password);


// REGISTER STUDENT OR SECRETARY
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

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof rollNumber !== "string" ||
      typeof academicYear !== "string" ||
      typeof branch !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !rollNumber.trim() ||
      !academicYear ||
      !branch ||
      !password
    ) {
      return res.status(400).json({
        message: "Please provide all required registration details.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const isSecretaryEmail = normalizedEmail === SECRETARY_EMAIL;
    const isStudentEmail =
      /^\d{10}@tcetmumbai\.in$/.test(normalizedEmail);

    if (!isSecretaryEmail && !isStudentEmail) {
      return res.status(400).json({
        message: "Please use your valid college email address.",
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message:
          "Password must contain at least 8 characters, one uppercase letter, one lowercase letter, and one number.",
      });
    }

    if (!academicYears.includes(academicYear)) {
      return res.status(400).json({
        message: "Invalid academic year.",
      });
    }

    if (!branches.includes(branch)) {
      return res.status(400).json({
        message: "Invalid programme or department.",
      });
    }

    const existingStudent = await Student.findOne({
      email: normalizedEmail,
    });

    if (existingStudent) {
      return res.status(409).json({
        message: "An account with this college email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = generateOTP();

    const student = new Student({
      name: name.trim(),
      email: normalizedEmail,
      rollNumber: rollNumber.trim(),
      academicYear,
      branch,
      password: hashedPassword,

      // Assign role automatically using the reserved email.
      role: isSecretaryEmail ? "secretary" : "student",

      isVerified: false,
      otpHash: await bcrypt.hash(otp, 10),
      otpExpiresAt: new Date(Date.now() + OTP_EXPIRY),
      otpAttempts: 0,
      otpLastSentAt: new Date(),
      otpPurpose: "email_verification",
    });

    await student.save();

    const response = {
      message: "Registration successful. Please verify your college email.",
    };

    if (
      process.env.NODE_ENV !== "production" &&
      process.env.OTP_MODE === "development"
    ) {
      response.developmentOTP = otp;
    }

    return res.status(201).json(response);

  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      message: "Unable to complete registration.",
    });
  }
};


// VERIFY EMAIL OTP
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        message: "Please provide a valid email and 6-digit OTP.",
      });
    }

    const student = await Student.findOne({
      email: email.trim().toLowerCase(),
    }).select("+otpHash +otpExpiresAt +otpAttempts +otpPurpose");

    if (!student || student.isVerified) {
      return res.status(400).json({
        message: "Invalid verification request.",
      });
    }

    if (
      !student.otpHash ||
      student.otpPurpose !== "email_verification"
    ) {
      return res.status(400).json({
        message: "Please request a new verification OTP.",
      });
    }

    if (
      !student.otpExpiresAt ||
      student.otpExpiresAt.getTime() < Date.now()
    ) {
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

    student.isVerified = true;
    student.otpHash = undefined;
    student.otpExpiresAt = undefined;
    student.otpAttempts = 0;
    student.otpLastSentAt = undefined;
    student.otpPurpose = undefined;

    await student.save();

    return res.status(200).json({
      message: "Email verified successfully! You can now log in.",
    });

  } catch (error) {
    console.error("OTP verification error:", error.message);

    return res.status(500).json({
      message: "Unable to verify OTP.",
    });
  }
};


// RESEND EMAIL VERIFICATION OTP
const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== "string") {
      return res.status(400).json({
        message: "Please provide a valid college email.",
      });
    }

    const student = await Student.findOne({
      email: email.trim().toLowerCase(),
    }).select(
      "+otpHash +otpExpiresAt +otpAttempts +otpLastSentAt +otpPurpose"
    );

    if (!student) {
      return res.status(404).json({
        message: "Account not found. Please register first.",
      });
    }

    if (student.isVerified) {
      return res.status(400).json({
        message: "This email has already been verified.",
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
    student.otpPurpose = "email_verification";

    await student.save();

    const response = {
      message: "A new verification OTP has been generated.",
    };

    if (
      process.env.NODE_ENV !== "production" &&
      process.env.OTP_MODE === "development"
    ) {
      response.developmentOTP = otp;
    }

    return res.status(200).json(response);

  } catch (error) {
    console.error("Resend OTP error:", error.message);

    return res.status(500).json({
      message: "Unable to resend OTP.",
    });
  }
};


// LOGIN STUDENT OR SECRETARY
const loginStudent = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Please provide your email and password.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const isSecretaryEmail = normalizedEmail === SECRETARY_EMAIL;
    const isStudentEmail =
      /^\d{10}@tcetmumbai\.in$/.test(normalizedEmail);

    if (!isSecretaryEmail && !isStudentEmail) {
      return res.status(400).json({
        message: "Please use your valid college email address.",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Authentication configuration error.",
      });
    }

    const student = await Student.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!student) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    if (
      (isSecretaryEmail && student.role !== "secretary") ||
      (!isSecretaryEmail && student.role === "secretary")
    ) {
      return res.status(403).json({
        message: "Account role configuration is invalid. Please contact support.",
      });
    }

    if (!student.isVerified) {
      return res.status(403).json({
        message: "Please verify your college email before logging in.",
      });
    }

    const isMatch = await bcrypt.compare(password, student.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      {
        userId: student._id.toString(),
        role: student.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "Login successful!",
      token,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        academicYear: student.academicYear,
        branch: student.branch,
        role: student.role,
      },
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Unable to log in.",
    });
  }
};


module.exports = {
  registerStudent,
  verifyOTP,
  resendOTP,
  loginStudent,
};
