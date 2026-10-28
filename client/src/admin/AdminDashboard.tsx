
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

type Admin = {
  id: number;
  fullName: string;
  email: string;
  isActive: boolean;
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAdmin() {
      try {
        const response = await fetch(`${API_URL}/api/admin/me`, {
          credentials: "include",
        });

        if (!response.ok) {
          navigate("/admin/login", { replace: true });
          return;
        }

        const data = await response.json();

        if (!cancelled) {
          setAdmin(data.admin);
        }
      } catch {
        if (!cancelled) {
          setError("Cannot connect to the backend server.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAdmin();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function handleLogout() {
    try {
      await fetch(`${API_URL}/api/admin/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      navigate("/admin/login", { replace: true });
    }
  }

  if (loading) {
    return <main style={styles.page}>Checking admin session...</main>;
  }

  if (error) {
    return <main style={styles.page}>{error}</main>;
  }

  if (!admin) {
    return <main style={styles.page}>Redirecting to sign in...</main>;
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>SCHOLARSHIP ADMINISTRATION</p>
          <h1>Admin dashboard</h1>
          <p>Welcome, {admin.fullName}</p>
        </div>
        <button onClick={handleLogout} style={styles.logout}>
          Log out
        </button>
      </header>

      <section style={styles.card}>
        <h2>Account verified</h2>
        <p>Your admin session is active.</p>
        <p>
          <strong>Email:</strong> {admin.email}
        </p>
        <p>
          <strong>Account status:</strong>{" "}
          {admin.isActive ? "Active" : "Inactive"}
        </p>
      </section>

      <section style={styles.card}>
        <h2>Management modules</h2>
        <p>These are the next modules we will build:</p>
        <ul>
          <li>Verification schedules and slot capacity</li>
          <li>Venues and venue availability</li>
          <li>Faculty assignments</li>
          <li>Student bookings and schedule changes</li>
        </ul>
      </section>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    padding: "32px max(20px, 6vw)",
    boxSizing: "border-box",
    background: "#f3f5f9",
    color: "#18233b",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 28,
  },
  eyebrow: {
    color: "#5265a8",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.5,
  },
  card: {
    maxWidth: 760,
    marginBottom: 20,
    padding: 24,
    borderRadius: 14,
    background: "#fff",
    boxShadow: "0 6px 24px rgba(20, 35, 60, 0.05)",
  },
  logout: {
    padding: "10px 16px",
    border: "1px solid #d5dae5",
    borderRadius: 8,
    background: "#fff",
    cursor: "pointer",
  },
};
