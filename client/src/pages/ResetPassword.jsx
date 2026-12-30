import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LockKeyhole, Eye, EyeOff, Ticket, ArrowRight } from "lucide-react";
import Navbar from "../components/Navbar";
import "./PasswordRecovery.css";

const API_URL = "http://localhost:5000/api/auth";

function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(
    location.state?.email || "secretary@tcetmumbai.in"
  );
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (otp.length !== 6) {
      setMessage("Please enter the 6-digit OTP from your notification.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to reset password.");
      }

      navigate("/login", {
        replace: true,
        state: {
          email: email.trim().toLowerCase(),
          message: "Password reset successfully! Please log in with your new password.",
        },
      });
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="recovery-page">
      <Navbar />

      <main className="recovery-container">
        <div className="recovery-card">
          <div className="recovery-icon">
            <Ticket size={30} />
          </div>

          <span className="recovery-eyebrow">SECURE YOUR ACCOUNT</span>
          <h1>Reset Password<span>.</span></h1>
          <p className="recovery-description">
            Enter the OTP from your desktop notification and choose a new password.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="reset-email">College Email ID</label>
            <div className="recovery-input-wrapper">
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label htmlFor="reset-otp">6-digit OTP</label>
            <div className="recovery-input-wrapper">
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter OTP"
                required
              />
            </div>

            <label htmlFor="reset-password">New Password</label>
            <div className="recovery-input-wrapper">
              <LockKeyhole size={18} />
              <input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="recovery-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label htmlFor="confirm-password">Confirm New Password</label>
            <div className="recovery-input-wrapper">
              <LockKeyhole size={18} />
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                required
              />
            </div>

            <p className="recovery-hint">
              Use at least 8 characters, including uppercase, lowercase, and a number.
            </p>

            {message && (
              <p className="recovery-message" role="alert">{message}</p>
            )}

            <button
              type="submit"
              className="recovery-submit"
              disabled={loading}
            >
              {loading ? "Resetting Password..." : "Reset Password"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <Link className="recovery-back-link" to="/login">
            Back to Login
          </Link>
        </div>
      </main>
    </div>
  );
}

export default ResetPassword;