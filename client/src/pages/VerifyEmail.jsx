
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, ShieldCheck, ArrowRight } from "lucide-react";

import Navbar from "../components/Navbar";
import "./VerifyEmail.css";

function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (otp.length !== 6) {
      setMessage("Please enter the complete 6-digit OTP.");
      return;
    }

    setMessage(
      "OTP verification will be activated when the backend is connected."
    );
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

          <h1>Verify your email<span>.</span></h1>

          <p className="verify-description">
            We've sent a 6-digit verification code to your
            college email address.
          </p>

          <div className="verify-email-display">
            <Mail size={17} />
            <span>{email || "Your college email address"}</span>
          </div>

          <form onSubmit={handleSubmit}>

            <label htmlFor="otp">Enter verification code</label>

            <input
              id="otp"
              className="verify-otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, ""));
                setMessage("");
              }}
              required
            />

            {message && (
              <p className="verify-message" role="alert">
                {message}
              </p>
            )}

            <button type="submit" className="verify-submit-btn">
              Verify Email
              <ArrowRight size={18} />
            </button>

          </form>

          <p className="verify-resend">
            Didn't receive the code?{" "}
            <button type="button" onClick={() => setMessage(
              "OTP resend will be available after backend integration."
            )}>
              Resend OTP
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