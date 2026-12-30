import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowRight, Ticket, Bell } from "lucide-react";
import Navbar from "../components/Navbar";
import "./PasswordRecovery.css";

const API_URL = "http://localhost:5000/api/auth";

function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("secretary@tcetmumbai.in");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!("Notification" in window)) {
      setMessage("Your browser does not support desktop notifications.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      let permission = Notification.permission;

      if (permission === "default") {
        permission = await Notification.requestPermission();
      }

      if (permission !== "granted") {
        throw new Error(
          "Please allow browser notifications to receive your OTP."
        );
      }

      const response = await fetch(`${API_URL}/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to generate OTP.");
      }

      if (!data.developmentOTP) {
        throw new Error(
          "OTP was not returned by the server. Check that development OTP mode is enabled."
        );
      }

      new Notification("PassEntry – Password Reset", {
        body: `Your password reset OTP is ${data.developmentOTP}. It expires in 2 minutes.`,
        icon: "/favicon.ico",
        tag: "passentry-password-reset",
      });

      navigate("/reset-password", {
        state: { email: email.trim().toLowerCase() },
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

          <span className="recovery-eyebrow">ACCOUNT RECOVERY</span>
          <h1>Forgot Password<span>.</span></h1>
          <p className="recovery-description">
            Enter your registered college email. We'll send your reset OTP
            as a desktop notification.
          </p>

          <div className="notification-note">
            <Bell size={19} />
            <span>
              Allow notifications in your browser when prompted. Keep this
              PassEntry tab open.
            </span>
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor="recovery-email">College Email ID</label>

            <div className="recovery-input-wrapper">
              <Mail size={18} />
              <input
                id="recovery-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setMessage("");
                }}
                placeholder="yourname@tcetmumbai.in"
                required
              />
            </div>

            {message && (
              <p className="recovery-message" role="alert">{message}</p>
            )}

            <button
              type="submit"
              className="recovery-submit"
              disabled={loading}
            >
              {loading ? "Generating OTP..." : "Get OTP Notification"}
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

export default ForgotPassword;
