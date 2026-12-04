
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

const protect = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required. Please log in.",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    // Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Find the student associated with the token
    const student = await Student.findById(decoded.userId);

    if (!student) {
      return res.status(401).json({
        message: "Account not found. Please log in again.",
      });
    }

    // Ensure the account is verified
    if (!student.isVerified) {
      return res.status(403).json({
        message: "Please verify your college email first.",
      });
    }

    // Attach student information to the request
    req.student = student;

    next();

  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        message: "Invalid or expired token. Please log in again.",
      });
    }

    console.error("Authentication error:", error.message);

    return res.status(500).json({
      message: "Authentication failed due to a server error.",
    });
  }
};


// ==========================================
// SECRETARY AUTHORIZATION MIDDLEWARE
// ==========================================

const secretaryOnly = (req, res, next) => {
  if (!req.student) {
    return res.status(401).json({
      message: "Authentication required.",
    });
  }

  if (req.student.role !== "secretary") {
    return res.status(403).json({
      message: "Access denied. Secretary permission required.",
    });
  }

  next();
};


module.exports = {
  protect,
  secretaryOnly,
};
