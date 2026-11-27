
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminAnalytics from "./AdminAnalytics";

const API_URL = "http://localhost:5000";

type Admin = {
  id: number;
  fullName: string;
  email: string;
  isActive: boolean;
};

type Overview = {
  totalStudents: number;
  confirmedBookings: number;
  upcomingSlots: number;
  availableCapacity: number;
  totalScheduledCapacity: number;
  totalConfirmedBookings: number;
  utilizationPercentage: number;

  slotUtilization: {
    used: number;
    remaining: number;
    percentage: number;
  };

  scheduleStatus: {
    name: string;
    value: number;
  }[];
};
export default function AdminDashboard() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<Overview | null>(null);
const [overviewLoading, setOverviewLoading] = useState(true);
const [overviewError, setOverviewError] = useState("");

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


  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      try {
        const response = await fetch(
          `${API_URL}/api/admin/overview`,
          {
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Could not load dashboard analytics."
          );
        }

        if (!cancelled) {
          setOverview(data.overview);
        }
      } catch (error) {
        if (!cancelled) {
          setOverviewError(
            error instanceof Error
              ? error.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) {
          setOverviewLoading(false);
        }
      }
    }

    loadOverview();

    return () => {
      cancelled = true;
    };
  }, []);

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


<section style={styles.analytics}>
  <h2>Overview</h2>
  <p style={styles.analyticsDescription}>
    A summary of scholarship verification activity.
  </p>

  {overviewLoading ? (
    <p>Loading analytics...</p>
  ) : overviewError ? (
    <p style={{ color: "#b42318" }}>{overviewError}</p>
  ) : overview ? (
    <div style={styles.overviewGrid}>
      <div style={styles.statCard}>
        <p style={styles.statLabel}>Total Students</p>
        <h2 style={styles.statValue}>{overview.totalStudents}</h2>
      </div>

      <div style={styles.statCard}>
        <p style={styles.statLabel}>Confirmed Bookings</p>
        <h2 style={styles.statValue}>
          {overview.confirmedBookings}
        </h2>
      </div>

      <div style={styles.statCard}>
        <p style={styles.statLabel}>Upcoming Slots</p>
        <h2 style={styles.statValue}>{overview.upcomingSlots}</h2>
      </div>

      <div style={styles.statCard}>
        <p style={styles.statLabel}>Available Capacity</p>
        <h2 style={styles.statValue}>
          {overview.availableCapacity}
        </h2>
      </div>
    </div>
  ) : (
    <p>No analytics data available.</p>
  )}
</section>

{!overviewLoading && !overviewError && overview && (
  <AdminAnalytics overview={overview} />
)}
      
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

  analytics: {
    marginBottom: 28,
  },
  analyticsDescription: {
    color: "#68736d",
    marginTop: -8,
    marginBottom: 20,
  },
  overviewGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 18,
  },
  statCard: {
    padding: 22,
    background: "#ffffff",
    border: "1px solid #dce4dd",
    borderRadius: 6,
    boxShadow: "0 2px 8px rgba(20, 35, 30, 0.04)",
  },
  statLabel: {
    color: "#68736d",
    fontSize: 14,
    margin: 0,
  },
  statValue: {
    color: "#245b3c",
    fontSize: 32,
    margin: "12px 0 0",
  },

};
