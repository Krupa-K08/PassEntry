
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  Hash,
  GraduationCap,
  GitBranch,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import Navbar from "../components/Navbar";
import "./Register.css";

const API_URL = "http://localhost:5000/api/auth";
const SECRETARY_EMAIL = "secretary@tcetmumbai.in";

const programmes = [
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

function Register() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    rollNumber: "",
    academicYear: "",
    branch: "",
    password: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const password = formData.password;
    const email = formData.email.trim().toLowerCase();

    const isSecretaryEmail = email === SECRETARY_EMAIL;
    const isStudentEmail =
      /^\d{10}@tcetmumbai\.in$/.test(email);

    if (!isSecretaryEmail && !isStudentEmail) {
      setMessage(
        "Enter your valid TCET college email address."
      );
      return;
    }

    if (!password || password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      setMessage("Password must contain at least one uppercase letter.");
      return;
    }

    if (!/[a-z]/.test(password)) {
      setMessage("Password must contain at least one lowercase letter.");
      return;
    }

    if (!/[0-9]/.test(password)) {
      setMessage("Password must contain at least one number.");
      return;
    }

    if (password !== formData.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email,
          rollNumber: formData.rollNumber.trim(),
          academicYear: formData.academicYear,
          branch: formData.branch,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Registration failed. Please try again."
        );
      }

      navigate("/verify-email", {
        state: {
          email,
          developmentOTP: data.developmentOTP || null,
          message: data.message || "Registration successful.",
        },
      });

    } catch (error) {
      setMessage(
        error.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <Navbar />

      <main className="register-container">
        <div className="register-card">
          <div className="register-heading">
            <span className="register-eyebrow">
              JOIN THE CAMPUS EXPERIENCE
            </span>

            <h1>
              Create your account<span>.</span>
            </h1>

            <p>
              Sign up with your college details to discover,
              register and participate in campus events.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="register-form-grid">

              <div className="register-field">
                <label>Full Name</label>

                <div className="register-input-wrapper">
                  <UserRound size={18} />

                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>College Email ID</label>

                <div className="register-input-wrapper">
                  <Mail size={18} />

                  <input
                    type="email"
                    name="email"
                    placeholder="Your college email address"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Roll Number</label>

                <div className="register-input-wrapper">
                  <Hash size={18} />

                  <input
                    type="text"
                    name="rollNumber"
                    placeholder="Enter your roll number"
                    value={formData.rollNumber}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Academic Year</label>

                <div className="register-input-wrapper">
                  <GraduationCap size={18} />

                  <select
                    name="academicYear"
                    value={formData.academicYear}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select your year</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
              </div>

              <div className="register-field full-width">
                <label>Programme / Department</label>

                <div className="register-input-wrapper">
                  <GitBranch size={18} />

                  <select
                    name="branch"
                    value={formData.branch}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select your programme</option>

                    {programmes.map((programme) => (
                      <option key={programme} value={programme}>
                        {programme}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="register-field">
                <label>Password</label>

                <div className="register-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Create a password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              <div className="register-field">
                <label>Confirm Password</label>

                <div className="register-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword((prev) => !prev)
                    }
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

            </div>

            <p className="register-password-hint">
              Password must have at least 8 characters, including
              uppercase, lowercase and a number.
            </p>

            {message && (
              <p
                className="register-message"
                role="alert"
                aria-live="polite"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              className="register-submit-btn"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Create Account"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="register-login-link">
            Already have an account?
            <Link to="/login">Log in</Link>
          </div>

          <p className="register-terms">
            Your college email will be used for account verification.
          </p>
        </div>
      </main>
    </div>
  );
}

export default Register;
