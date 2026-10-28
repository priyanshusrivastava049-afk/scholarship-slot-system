
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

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

      navigate("/admin/dashboard");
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
    <main style={styles.page}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <p style={styles.eyebrow}>COLLEGE ADMINISTRATION</p>
        <h1 style={styles.heading}>Admin sign in</h1>
        <p style={styles.description}>
          Sign in to manage scholarship verification appointments.
        </p>

        <label htmlFor="admin-email">Email address</label>
        <input
          id="admin-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          style={styles.input}
        />

        <label htmlFor="admin-password">Password</label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          style={styles.input}
        />

        {error && (
          <p role="alert" style={styles.error}>
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} style={styles.button}>
          {loading ? "Signing in..." : "Sign in securely"}
        </button>

        <p style={styles.footer}>
          Restricted to authorized college staff.
        </p>
      </form>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: 24,
    background: "#f3f5f9",
    fontFamily: "Arial, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: 12,
    padding: 32,
    borderRadius: 16,
    background: "#fff",
    boxShadow: "0 12px 40px rgba(20, 35, 60, 0.09)",
  },
  eyebrow: {
    color: "#5265a8",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.5,
  },
  heading: {
    margin: 0,
    color: "#18233b",
    fontSize: 28,
  },
  description: {
    marginTop: 0,
    marginBottom: 12,
    color: "#667085",
    lineHeight: 1.5,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 14px",
    border: "1px solid #d5dae5",
    borderRadius: 8,
    fontSize: 15,
    marginBottom: 8,
  },
  button: {
    padding: 13,
    marginTop: 8,
    border: 0,
    borderRadius: 8,
    background: "#304da8",
    color: "#fff",
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
  },
  error: {
    margin: 0,
    color: "#b42318",
    fontSize: 14,
  },
  footer: {
    marginTop: 8,
    color: "#667085",
    fontSize: 12,
    textAlign: "center",
  },
};
