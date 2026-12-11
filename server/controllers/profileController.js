
const Student = require("../models/Student");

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

const getProfile = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id).select(
      "name email rollNumber academicYear branch role isVerified"
    );

    if (!student) {
      return res.status(404).json({ message: "Account not found." });
    }

    return res.status(200).json({ student });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch profile." });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, rollNumber, academicYear, branch } = req.body;

    if (
      typeof name !== "string" ||
      typeof rollNumber !== "string" ||
      !name.trim() ||
      !rollNumber.trim() ||
      !academicYears.includes(academicYear) ||
      !branches.includes(branch)
    ) {
      return res.status(400).json({
        message: "Please provide valid profile details.",
      });
    }

    const student = await Student.findById(req.student._id);

    if (!student) {
      return res.status(404).json({ message: "Account not found." });
    }

    // Email and role are deliberately not editable here.
    student.name = name.trim();
    student.rollNumber = rollNumber.trim();
    student.academicYear = academicYear;
    student.branch = branch;

    await student.save();

    return res.status(200).json({
      message: "Profile updated successfully.",
      student: {
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        academicYear: student.academicYear,
        branch: student.branch,
        role: student.role,
      },
    });
  } catch (error) {
    console.error("Profile update error:", error.message);
    return res.status(500).json({ message: "Unable to update profile." });
  }
};

module.exports = { getProfile, updateProfile };
