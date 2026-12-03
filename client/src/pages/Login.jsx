
import { useState } from "react";
import { Link } from "react-router-dom";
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

function Login() {
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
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

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.email.trim() || !formData.password) {
      setMessage("Please enter your college email and password.");
      return;
    }

    setMessage(
      "Login will be available once authentication is connected."
    );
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

            <h1>Login to PassEntry<span>.</span></h1>

            <p>
              Sign in with your college credentials to explore
              and participate in campus events.
            </p>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="login-field">
              <label>College Email ID</label>

              <div className="login-input-wrapper">
                <Mail size={18} />

                <input
                  type="email"
                  name="email"
                  placeholder="yourname@college.edu"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <div className="login-password-heading">
                <label>Password</label>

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
                  onClick={() => setShowPassword(!showPassword)}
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

            <button type="submit" className="login-submit-btn">
              Login to Account
              <ArrowRight size={18} />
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
