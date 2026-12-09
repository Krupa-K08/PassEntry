
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Ticket,
} from "lucide-react";

import Navbar from "../components/Navbar";
import "./Login.css";

const API_URL = "http://localhost:5000/api/auth";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: location.state?.email || "",
    password: "",
  });

  const [message, setMessage] = useState(
    location.state?.message || ""
  );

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

    const email = formData.email.trim().toLowerCase();

    if (!email || !formData.password) {
      setMessage("Please enter your college email and password.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to log in.");
      }

      if (!data.token || !data.student) {
        throw new Error("Invalid login response from server.");
      }

      const { student } = data;

      if (
        student.role !== "student" &&
        student.role !== "secretary"
      ) {
        throw new Error(
          "Your account has an invalid role. Please contact support."
        );
      }

      // Save authentication details.
      localStorage.setItem("token", data.token);
      localStorage.setItem("student", JSON.stringify(student));

      // Redirect based on the role stored in MongoDB.
      if (student.role === "secretary") {
        navigate("/secretary", { replace: true });
      } else {
        navigate("/events", { replace: true });
      }
    } catch (error) {
      console.error("Login error:", error);
      setMessage(
        error.message || "Unable to connect to PassEntry server."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setMessage("Password reset will be available soon.");
  };

  return (
    <div className="login-page">
      <Navbar />

      <main className="login-container">
        <div className="login-card">

          <div className="login-icon">
            <Ticket size={30} />
          </div>

          <div className="login-heading">
            <span className="login-eyebrow">
              WELCOME BACK
            </span>

            <h1>
              Login to PassEntry<span>.</span>
            </h1>

            <p>
              Sign in with your college credentials to explore
              and participate in campus events.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="login-email">
                College Email ID
              </label>

              <div className="login-input-wrapper">
                <Mail size={18} />

                <input
                  id="login-email"
                  type="email"
                  name="email"
                  placeholder="yourname@tcetmumbai.in"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <div className="login-password-heading">
                <label htmlFor="login-password">
                  Password
                </label>

                <button
                  type="button"
                  className="forgot-password-link"
                  onClick={handleForgotPassword}
                >
                  Forgot password?
                </button>
              </div>

              <div className="login-input-wrapper">
                <LockKeyhole size={18} />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-password-toggle"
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

            {message && (
              <p className="login-message" role="alert">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="login-submit-btn"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login to Account"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="login-register-link">
            Don't have a PassEntry account?
            <Link to="/register">Create Account</Link>
          </div>

          <p className="login-terms">
            Your college email is your identity on PassEntry.
          </p>

        </div>
      </main>
    </div>
  );
}

export default Login;
