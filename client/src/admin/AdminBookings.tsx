import { useCallback, useEffect, useState } from "react";
import "./AdminBookings.css";

const API_URL = "http://localhost:5000";

type Booking = {
  id: number;
  bookingCode: string;
  status: string;
  createdAt: string;
  student: {
    id: number;
    admissionNo: string;
    fullName: string;
  };
  slot: {
    startAt: string;
    endAt: string;
    venue: {
      name: string;
    };
    faculty: {
      fullName: string;
    };
  };
};

export default function AdminBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
const [searchTerm, setSearchTerm] = useState("");
const [statusFilter, setStatusFilter] = useState("ALL");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/bookings`,
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not load bookings."
        );
      }

      setBookings(data.bookings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const totalBookings = bookings.length;

const confirmedBookings = bookings.filter(
  (booking) => booking.status === "CONFIRMED"
).length;

const cancelledBookings = bookings.filter(
  (booking) => booking.status === "CANCELLED"
).length;

 const filteredBookings = bookings.filter((booking) => {
  const search = searchTerm.toLowerCase().trim();

  const matchesSearch =
    booking.student.fullName.toLowerCase().includes(search) ||
    booking.student.admissionNo.toLowerCase().includes(search) ||
    booking.bookingCode.toLowerCase().includes(search);

  const matchesStatus =
    statusFilter === "ALL" || booking.status === statusFilter;

  return matchesSearch && matchesStatus;
});

  return (
    <div className="admin-bookings-page">
      <h1>Booking Management</h1>
      <div className="booking-stats">
  <div className="booking-stat-card">
    <span>Total Bookings</span>
    <h2>{totalBookings}</h2>
  </div>

  <div className="booking-stat-card">
    <span>Confirmed Bookings</span>
    <h2>{confirmedBookings}</h2>
  </div>

  <div className="booking-stat-card">
    <span>Cancelled Bookings</span>
    <h2>{cancelledBookings}</h2>
  </div>
</div>
        <div className="bookings-search">
  <input
    type="text"
    placeholder="Search by student name, admission number or booking reference..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
  />
</div>
<div className="bookings-filter">
  <label htmlFor="booking-status">Filter by status:</label>

  <select
    id="booking-status"
    value={statusFilter}
    onChange={(e) => setStatusFilter(e.target.value)}
  >
    <option value="ALL">All Bookings</option>
    <option value="CONFIRMED">Confirmed</option>
    <option value="CANCELLED">Cancelled</option>
  </select>
</div>

      {loading && <p>Loading bookings...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && (
  <div className="bookings-table-wrapper">
    <p className="booking-results-count">
  Showing {filteredBookings.length} of {totalBookings} bookings
</p>
    <table className="bookings-table">
      <thead>
        <tr>
          <th>Booking Reference</th>
          <th>Student</th>
          <th>Admission Number</th>
          <th>Verification Date</th>
          <th>Time</th>
          <th>Venue</th>
          <th>Faculty</th>
          <th>Status</th>
        </tr>
      </thead>

      <tbody>
       {filteredBookings.map((booking) => (
          <tr key={booking.id}>
            <td>{booking.bookingCode}</td>

            <td>{booking.student.fullName}</td>

            <td>{booking.student.admissionNo}</td>

            <td>
              {new Date(booking.slot.startAt).toLocaleDateString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}
            </td>

            <td>
              {new Date(booking.slot.startAt).toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Asia/Kolkata",
              })}
              {" – "}
              {new Date(booking.slot.endAt).toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Asia/Kolkata",
              })}
            </td>

            <td>{booking.slot.venue.name}</td>

            <td>{booking.slot.faculty.fullName}</td>

            <td>{booking.status}</td>
          </tr>
        ))}
        {filteredBookings.length === 0 && (
  <tr>
    <td colSpan={8} className="no-bookings">
      No matching bookings found.
    </td>
  </tr>
)}
      </tbody>
    </table>
  </div>
)}
    </div>
  );
}