import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentLogin.css";
import API_URL from "../config";

export default function StudentLogin() {
  const navigate = useNavigate();

  const [stage, setStage] = useState<"details" | "otp">("details");

  const [admissionNo, setAdmissionNo] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

    async function handleRequestOtp(event: FormEvent) {
    event.preventDefault();

    setError("");
    setMessage("");

    const normalizedAdmissionNo = admissionNo.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();

    const admissionPattern = /^\d{4}[BM]\d{8}$/;

    if (!admissionPattern.test(normalizedAdmissionNo)) {
      setError("Enter a valid admission number.");
      return;
    }

    if (!normalizedEmail) {
      setError("Please enter your registered email.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/student-auth/request-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            admissionNo: normalizedAdmissionNo,
            email: normalizedEmail,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not send OTP.");
      }

      setAdmissionNo(normalizedAdmissionNo);
      setEmail(normalizedEmail);
      setMessage(data.message || "If your details match our records, an OTP will be sent.");
      setStage("otp");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

    async function handleVerifyOtp(event: FormEvent) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
       `${API_URL}/api/student-auth/verify-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            admissionNo,
            email,
            otp: otp.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      setMessage("Login successful. Redirecting...");

      navigate("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
  <div className="student-login-page">
    <div className="student-login-card">
      <h1>Scholarship Slot System</h1>
      <p>Student Portal Login</p>

            {stage === "details" && (
        <form onSubmit={handleRequestOtp}>
          <div className="login-field">
            <label htmlFor="admissionNo">Admission Number</label>
            <input
              id="admissionNo"
              type="text"
              value={admissionNo}
              onChange={(e) =>
                setAdmissionNo(e.target.value.toUpperCase())
              }
              placeholder="2026B12345678"
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="email">Registered Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : "Send OTP"}
          </button>
        </form>
      )}

      {stage === "otp" && (
        <form onSubmit={handleVerifyOtp}>
          <div className="login-field">
            <label htmlFor="otp">Enter 6-Digit OTP</label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, ""))
              }
              placeholder="Enter OTP received by email"
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Verifying..." : "Verify OTP"}
          </button>

          <button
            type="button"
            onClick={() => {
              setStage("details");
              setOtp("");
              setError("");
              setMessage("");
            }}
          >
            Back
          </button>
        </form>
      )}

      {error && <p className="login-error">{error}</p>}
      {message && <p className="login-message">{message}</p>}
    </div>
  </div>
);
}