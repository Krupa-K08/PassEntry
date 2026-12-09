
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, ShieldCheck, ArrowRight } from "lucide-react";

import Navbar from "../components/Navbar";
import "./VerifyEmail.css";

const API_URL = "http://localhost:5000/api/auth";

function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [developmentOTP, setDevelopmentOTP] = useState(
    location.state?.developmentOTP || ""
  );
  const [message, setMessage] = useState(
    location.state?.message || ""
  );
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  useEffect(() => {
    if (secondsRemaining <= 0) return;

    const timer = setTimeout(() => {
      setSecondsRemaining((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [secondsRemaining]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email) {
      setMessage("Registration email not found. Please register again.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setMessage("Please enter the complete 6-digit OTP.");
      return;
    }

    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      navigate("/login", {
        replace: true,
        state: {
          message:
            data.message ||
            "Email verified successfully. You can now log in.",
          email,
        },
      });
    } catch (error) {
      setMessage(
        error.message || "Unable to verify OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email || resending || secondsRemaining > 0) return;

    setResending(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/resend-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.secondsRemaining) {
          setSecondsRemaining(data.secondsRemaining);
        }

        throw new Error(data.message || "Unable to resend OTP.");
      }

      setDevelopmentOTP(data.developmentOTP || "");
      setOtp("");
      setSecondsRemaining(60);
      setMessage(data.message || "A new verification OTP has been generated.");
    } catch (error) {
      setMessage(
        error.message || "Unable to resend OTP. Please try again."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="verify-page">
      <Navbar />

      <main className="verify-container">
        <div className="verify-card">

          <div className="verify-icon">
            <ShieldCheck size={32} />
          </div>

          <span className="verify-eyebrow">
            ONE LAST STEP
          </span>

          <h1>
            Verify your email<span>.</span>
          </h1>

          <p className="verify-description">
            Enter the 6-digit verification code generated for
            your college account.
          </p>

          <div className="verify-email-display">
            <Mail size={17} />
            <span>{email || "Registration email not available"}</span>
          </div>

          {developmentOTP && (
            <div className="verify-development-otp">
              <p>Development OTP</p>
              <strong>{developmentOTP}</strong>
              <span>
                This code is visible because PassEntry is running
                in development mode.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <label htmlFor="otp">
              Enter verification code
            </label>

            <input
              id="otp"
              className="verify-otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="000000"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, ""));
                setMessage("");
              }}
              disabled={loading || !email}
              required
            />

            {message && (
              <p
                className="verify-message"
                role="alert"
                aria-live="polite"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              className="verify-submit-btn"
              disabled={loading || !email}
            >
              {loading ? "Verifying..." : "Verify Email"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="verify-resend">
            Didn't receive the code?{" "}
            <button
              type="button"
              onClick={handleResend}
              disabled={!email || resending || secondsRemaining > 0}
            >
              {resending
                ? "Generating..."
                : secondsRemaining > 0
                  ? `Resend in ${secondsRemaining}s`
                  : "Resend OTP"}
            </button>
          </p>

          <Link to="/register" className="verify-back-link">
            Back to registration
          </Link>

        </div>
      </main>
    </div>
  );
}

export default VerifyEmail;
