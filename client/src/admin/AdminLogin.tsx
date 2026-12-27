import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import API_URL from "../config";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      navigate("/admin");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <form onSubmit={handleSubmit} className="auth-card" noValidate>
        <div className="auth-brand">
          <div className="auth-brand-mark" aria-hidden="true">
            S
          </div>
          <div>
            <p className="auth-eyebrow">COLLEGE ADMINISTRATION</p>
            <h1 className="auth-heading">Admin sign in</h1>
          </div>
        </div>

        <p className="auth-description">
          Sign in to manage scholarship verification schedules, venues,
          faculty, and student bookings.
        </p>

        <div className="auth-field">
          <label htmlFor="admin-email">Email address</label>
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            placeholder="admin@college.edu"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="auth-submit-btn">
          {loading ? "Signing in..." : "Sign in securely"}
        </button>

        <div className="auth-footer">
          <span>Restricted to authorized college staff.</span>
          <Link to="/student/login" className="auth-switch-link">
            Student portal →
          </Link>
        </div>
      </form>
    </main>
  );
}
