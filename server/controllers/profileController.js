
const Student = require("../models/Student");

// ==========================================
// GET STUDENT PROFILE
// ==========================================

const getProfile = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id);

    if (!student) {
      return res.status(404).json({
        message: "Student profile not found.",
      });
    }

    return res.status(200).json({
      message: "Profile fetched successfully.",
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
    console.error("Get profile error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch profile.",
    });
  }
};


// ==========================================
// UPDATE STUDENT PROFILE
// ==========================================

const updateProfile = async (req, res) => {
  try {
    const { name, rollNumber, academicYear, branch } = req.body;

    const allowedFields = [
      "name",
      "rollNumber",
      "academicYear",
      "branch",
    ];

    const hasUpdate = allowedFields.some(
      (field) => req.body[field] !== undefined
    );

    if (!hasUpdate) {
      return res.status(400).json({
        message: "Please provide at least one field to update.",
      });
    }

    // Update only permitted profile fields
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        req.student[field] = req.body[field];
      }
    });

    await req.student.save();

    return res.status(200).json({
      message: "Profile updated successfully!",
      student: {
        id: req.student._id,
        name: req.student.name,
        email: req.student.email,
        rollNumber: req.student.rollNumber,
        academicYear: req.student.academicYear,
        branch: req.student.branch,
        role: req.student.role,
      },
    });

  } catch (error) {
    console.error("Update profile error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Unable to update profile.",
    });
  }
};


module.exports = {
  getProfile,
  updateProfile,
};
