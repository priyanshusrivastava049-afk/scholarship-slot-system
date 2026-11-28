
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./AdminLayout.css";

const API_URL = "http://localhost:5000";

type Admin = {
  id: number;
  fullName: string;
  email: string;
  isActive: boolean;
};

const navigation = [
  { label: "Overview", path: "/admin", icon: "OV" },
  { label: "Venues", path: "/admin/venues", icon: "VN" },
  { label: "Faculty", path: "/admin/faculty", icon: "FC" },
  { label: "Students", path: "/admin/students", icon: "ST" },
  { label: "Schedules", path: "/admin/schedules", icon: "SC" },
  { label: "Bookings", path: "/admin/bookings", icon: "BK" },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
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
          setError("Unable to connect to the server.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    checkSession();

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
    return <div className="admin-status">Verifying your session…</div>;
  }

  if (error) {
    return <div className="admin-status">{error}</div>;
  }

  if (!admin) {
    return <div className="admin-status">Redirecting to sign in…</div>;
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-mark">S</div>
          <div>
            <strong>Scholarship</strong>
            <span>ADMINISTRATION</span>
          </div>
        </div>

        <div className="admin-nav-heading">WORKSPACE</div>

        <nav className="admin-navigation" aria-label="Admin navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                `admin-nav-link${isActive ? " active" : ""}`
              }
            >
              <span className="admin-nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
              {item.path === "/admin/venues" && (
                <span className="admin-nav-arrow" aria-hidden="true">
                  →
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-avatar">
            {admin.fullName.trim().charAt(0).toUpperCase()}
          </div>
          <div className="admin-user-info">
            <strong>{admin.fullName}</strong>
            <span>Administrator</span>
          </div>
          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
          >
            ↗
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">COLLEGE PORTAL</span>
            <span className="admin-topbar-divider">/</span>
            <span className="admin-topbar-current">
              Scholarship verification
            </span>
          </div>
          <div className="admin-session">
            <span className="admin-session-dot" />
            Secure admin session
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>

        <footer className="admin-footer">
          Scholarship Slot Allocation System
          <span>Administration Portal</span>
        </footer>
      </div>
    </div>
  );
}
