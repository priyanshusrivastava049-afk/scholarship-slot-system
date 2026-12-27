import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import AdminAnalytics from "./AdminAnalytics";
import type { AdminOutletContext } from "./AdminLayout";
import API_URL from "../config";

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
  const { admin } = useOutletContext<AdminOutletContext>();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      try {
        const response = await fetch(`${API_URL}/api/admin/overview`, {
          credentials: "include",
        });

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

  return (
    <div className="admin-overview-page">
      <header className="admin-overview-hero">
        <div>
          <p className="admin-overview-eyebrow">SCHOLARSHIP ADMINISTRATION</p>
          <h1>Welcome back, {admin.fullName}</h1>
          <p>
            Monitor student registrations, verification slot utilization, and
            upcoming schedules from one workspace.
          </p>
        </div>

        <div className="admin-quick-actions">
          <Link to="/admin/schedules" className="admin-hero-btn-primary">
            + Manage Schedules
          </Link>
          <Link to="/admin/students" className="admin-hero-btn-secondary">
            Students
          </Link>
          <Link to="/admin/bookings" className="admin-hero-btn-secondary">
            Bookings
          </Link>
        </div>
      </header>

      <section aria-labelledby="overview-heading">
        <div className="admin-section-heading">
          <h2 id="overview-heading">Overview</h2>
          <p>A real-time summary of scholarship verification activity.</p>
        </div>

        {overviewLoading ? (
          <div className="admin-skeleton-grid" aria-label="Loading analytics">
            <div className="admin-skeleton-card" />
            <div className="admin-skeleton-card" />
            <div className="admin-skeleton-card" />
            <div className="admin-skeleton-card" />
          </div>
        ) : overviewError ? (
          <p role="alert" className="admin-inline-error">
            {overviewError}
          </p>
        ) : overview ? (
          <div className="admin-kpi-grid">
            <article className="admin-kpi-card">
              <p className="admin-kpi-label">Total Students</p>
              <p className="admin-kpi-value">{overview.totalStudents}</p>
              <p className="admin-kpi-sub">Registered in portal</p>
            </article>

            <article className="admin-kpi-card">
              <p className="admin-kpi-label">Confirmed Bookings</p>
              <p className="admin-kpi-value">{overview.confirmedBookings}</p>
              <p className="admin-kpi-sub">
                {overview.slotUtilization.percentage}% seat utilization
              </p>
            </article>

            <article className="admin-kpi-card">
              <p className="admin-kpi-label">Upcoming Slots</p>
              <p className="admin-kpi-value">{overview.upcomingSlots}</p>
              <p className="admin-kpi-sub">Scheduled sessions</p>
            </article>

            <article className="admin-kpi-card">
              <p className="admin-kpi-label">Available Capacity</p>
              <p className="admin-kpi-value">{overview.availableCapacity}</p>
              <p className="admin-kpi-sub">
                of {overview.totalScheduledCapacity} total seats
              </p>
            </article>
          </div>
        ) : (
          <p>No analytics data available.</p>
        )}
      </section>

      {!overviewLoading && !overviewError && overview && (
        <AdminAnalytics overview={overview} />
      )}
    </div>
  );
}
