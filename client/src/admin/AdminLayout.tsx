import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState, type ReactNode } from "react";
import "./AdminLayout.css";
import API_URL from "../config";

export type AdminUser = {
  id: number;
  fullName: string;
  email: string;
  isActive: boolean;
};

export type AdminOutletContext = {
  admin: AdminUser;
};

type NavItem = {
  label: string;
  path: string;
  icon: ReactNode;
};

const navigation: NavItem[] = [
  {
    label: "Overview",
    path: "/admin",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    label: "Venues",
    path: "/admin/venues",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 21h18" />
        <path d="M5 21V7l7-4 7 4v14" />
        <path d="M9 21v-6h6v6" />
      </svg>
    ),
  },
  {
    label: "Faculty",
    path: "/admin/faculty",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    label: "Students",
    path: "/admin/students",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 10v6" />
        <path d="M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    ),
  },
  {
    label: "Schedules",
    path: "/admin/schedules",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
  },
  {
    label: "Bookings",
    path: "/admin/bookings",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
];

function getSectionTitle(pathname: string): string {
  const match = navigation.find((item) =>
    item.path === "/admin"
      ? pathname === "/admin" || pathname === "/admin/"
      : pathname.startsWith(item.path)
  );
  return match ? match.label : "Scholarship Verification";
}

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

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
    return (
      <div className="admin-status" role="status" aria-live="polite">
        <div className="admin-status-card">
          <div className="admin-status-spinner" aria-hidden="true" />
          <p>Verifying your administrator session…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-status" role="alert">
        <div className="admin-status-card">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="admin-status" role="status">
        <div className="admin-status-card">
          <p>Redirecting to sign in…</p>
        </div>
      </div>
    );
  }

  const currentSection = getSectionTitle(location.pathname);

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#admin-main-content">
        Skip to main content
      </a>

      {mobileMenuOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="admin-sidebar"
        className={`admin-sidebar${mobileMenuOpen ? " open" : ""}`}
        aria-label="Administrator sidebar"
      >
        <div className="admin-brand">
          <div className="admin-brand-mark" aria-hidden="true">
            S
          </div>
          <div className="admin-brand-copy">
            <strong>Scholarship</strong>
            <span>ADMINISTRATION</span>
          </div>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            ×
          </button>
        </div>

        <div className="admin-nav-heading">WORKSPACE</div>

        <nav className="admin-navigation" aria-label="Admin navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `admin-nav-link${isActive ? " active" : ""}`
              }
            >
              <span className="admin-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-avatar" aria-hidden="true">
            {admin.fullName.trim().charAt(0).toUpperCase()}
          </div>
          <div className="admin-user-info">
            <strong title={admin.fullName}>{admin.fullName}</strong>
            <span>Administrator</span>
          </div>
          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="admin-sidebar"
              aria-label="Toggle navigation menu"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <div className="admin-breadcrumb">
              <span className="admin-topbar-label">COLLEGE PORTAL</span>
              <span className="admin-topbar-divider" aria-hidden="true">
                /
              </span>
              <span className="admin-topbar-current">{currentSection}</span>
            </div>
          </div>

          <div className="admin-session">
            <span className="admin-session-dot" aria-hidden="true" />
            <span>Secure admin session</span>
          </div>
        </header>

        <main id="admin-main-content" className="admin-content" tabIndex={-1}>
          <Outlet context={{ admin } satisfies AdminOutletContext} />
        </main>

        <footer className="admin-footer">
          <span>Scholarship Slot Allocation System</span>
          <span>Administration Portal</span>
        </footer>
      </div>
    </div>
  );
}
