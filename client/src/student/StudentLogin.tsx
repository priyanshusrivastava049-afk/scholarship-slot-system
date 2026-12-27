import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./StudentLogin.css";
import API_URL from "../config";

export default function StudentLogin() {
  const navigate = useNavigate();

  const [stage, setStage] = useState<"details" | "otp">("details");

  const [admissionNo, setAdmissionNo] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [resendCooldown]);

  async function requestOtpFor(
    normalizedAdmissionNo: string,
    normalizedEmail: string
  ) {
    const response = await fetch(`${API_URL}/api/student-auth/request-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        admissionNo: normalizedAdmissionNo,
        email: normalizedEmail,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not send OTP.");
    }

    return data;
  }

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

      const data = await requestOtpFor(normalizedAdmissionNo, normalizedEmail);

      setAdmissionNo(normalizedAdmissionNo);
      setEmail(normalizedEmail);
      setOtp("");
      setResendCooldown(
        typeof data.retryAfterSeconds === "number"
          ? data.retryAfterSeconds
          : 60
      );
      setMessage(
        data.message ||
          "Verification code sent successfully to your registered email."
      );
      setStage("otp");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (resendCooldown > 0 || loading || resending) {
      return;
    }

    setError("");
    setMessage("");

    try {
      setResending(true);

      const data = await requestOtpFor(admissionNo, email);

      setOtp("");
      setResendCooldown(
        typeof data.retryAfterSeconds === "number"
          ? data.retryAfterSeconds
          : 60
      );
      setMessage(
        data.message || "A new verification code has been sent to your email."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not resend OTP."
      );
    } finally {
      setResending(false);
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

      const response = await fetch(`${API_URL}/api/student-auth/verify-otp`, {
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
      });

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
    <main className="student-login-page">
      <div className="student-login-card">
        <div className="student-login-brand">
          <div className="student-login-mark" aria-hidden="true">
            S
          </div>
          <div>
            <p className="student-login-eyebrow">SCHOLARSHIP VERIFICATION</p>
            <h1>Student Portal</h1>
          </div>
        </div>
        <p className="student-login-subtitle">
          Sign in with your admission number and registered email to receive a
          one-time verification code.
        </p>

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
              {loading ? "Sending OTP..." : "Send Verification Code"}
            </button>
          </form>
        )}

        {stage === "otp" && (
          <form onSubmit={handleVerifyOtp}>
            <p className="login-otp-meta">
              Verification code sent to <strong>{email}</strong> ({admissionNo})
            </p>

            <div className="login-field">
              <label htmlFor="otp">Enter 6-Digit OTP</label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, ""))
                }
                placeholder="6-digit code"
                required
              />
            </div>

            <button type="submit" disabled={loading || resending}>
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>

            <div className="login-secondary-actions">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={loading || resending || resendCooldown > 0}
              >
                {resending
                  ? "Resending..."
                  : resendCooldown > 0
                    ? `Resend OTP in ${resendCooldown}s`
                    : "Resend OTP"}
              </button>

              <button
                type="button"
                disabled={loading || resending}
                onClick={() => {
                  setStage("details");
                  setOtp("");
                  setResendCooldown(0);
                  setError("");
                  setMessage("");
                }}
              >
                Change details
              </button>
            </div>
          </form>
        )}

        {error && (
          <p role="alert" className="login-error">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="login-message">
            {message}
          </p>
        )}

        <div className="student-login-footer">
          <span>Need help? Contact the scholarship office.</span>
          <Link to="/admin/login" className="student-login-admin-link">
            Admin sign in →
          </Link>
        </div>
      </div>
    </main>
  );
}