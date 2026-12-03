import { useCallback, useEffect, useState } from "react";
import "./AdminSchedules.css";

const API_URL = "http://localhost:5000";

type Schedule = {
  id: number;
  startAt: string;
  endAt: string;
  capacity: number;
  isOpen: boolean;
  venueId: number;
  facultyId: number;

  venue: {
    id: number;
    name: string;
    building: string;
    capacity: number;
  };

  faculty: {
    id: number;
    fullName: string;
    email: string | null;
  };

  _count: {
    bookings: number;
  };
};

type VenueOption = {
  id: number;
  name: string;
  building: string;
  capacity: number;
};

type FacultyOption = {
  id: number;
  fullName: string;
  email: string | null;
};

export default function AdminSchedules() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
const [venues, setVenues] = useState<VenueOption[]>([]);
const [faculty, setFaculty] = useState<FacultyOption[]>([]);
const [showForm, setShowForm] = useState(false);
const [saving, setSaving] = useState(false);
const [editingScheduleId, setEditingScheduleId] = useState<number | null>(null);

const [form, setForm] = useState({
  startAt: "",
  endAt: "",
  capacity: "",
  venueId: "",
  facultyId: "",
});
const handleCreateSchedule = async (
  e: React.FormEvent<HTMLFormElement>
) => {
  e.preventDefault();

  setSaving(true);
  setError("");
  setNotice("");

  try {
    const isEditing = editingScheduleId !== null;

    const response = await fetch(
      isEditing
        ? `${API_URL}/api/admin/schedules/${editingScheduleId}`
        : `${API_URL}/api/admin/schedules`,
      {
        method: isEditing ? "PATCH" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          startAt: new Date(form.startAt).toISOString(),
          endAt: new Date(form.endAt).toISOString(),
          capacity: Number(form.capacity),
          venueId: Number(form.venueId),
          facultyId: Number(form.facultyId),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Could not save schedule."
      );
    }

    setNotice(
      isEditing
        ? "Schedule updated successfully!"
        : "Schedule created successfully!"
    );

    setForm({
      startAt: "",
      endAt: "",
      capacity: "",
      venueId: "",
      facultyId: "",
    });

    setEditingScheduleId(null);
    setShowForm(false);

    await loadSchedules();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to save schedule."
    );
  } finally {
    setSaving(false);
  }
};

const handleToggleStatus = async (schedule: Schedule) => {
  const action = schedule.isOpen ? "close" : "open";

  const confirmed = window.confirm(
    `Are you sure you want to ${action} this schedule?`
  );

  if (!confirmed) return;

  setError("");
  setNotice("");

  try {
    const response = await fetch(
      `${API_URL}/api/admin/schedules/${schedule.id}`,
      {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isOpen: !schedule.isOpen,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not update schedule status.");
    }

    setNotice(`Schedule ${action === "close" ? "closed" : "opened"} successfully.`);

    await loadSchedules();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to update schedule status."
    );
  }
};

const handleEditSchedule = (schedule: Schedule) => {
  const toLocalDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const localDate = new Date(
      date.getTime() - date.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
  };

  setEditingScheduleId(schedule.id);

  setForm({
    startAt: toLocalDateTime(schedule.startAt),
    endAt: toLocalDateTime(schedule.endAt),
    capacity: String(schedule.capacity),
    venueId: String(schedule.venueId),
    facultyId: String(schedule.facultyId),
  });

  setShowForm(true);
  setError("");
  setNotice("");
};

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/schedules`,
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not load schedules."
        );
      }

      setSchedules(data.schedules);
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

  const loadResources = useCallback(async () => {
  try {
    const [venueResponse, facultyResponse] = await Promise.all([
      fetch(`${API_URL}/api/admin/venues`, {
        credentials: "include",
      }),
      fetch(`${API_URL}/api/admin/faculty`, {
        credentials: "include",
      }),
    ]);

    const venueData = await venueResponse.json();
    const facultyData = await facultyResponse.json();

    if (!venueResponse.ok || !venueData.success) {
      throw new Error(venueData.message || "Could not load venues.");
    }

    if (!facultyResponse.ok || !facultyData.success) {
      throw new Error(facultyData.message || "Could not load faculty.");
    }

    setVenues(venueData.venues);
    setFaculty(facultyData.faculty);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Could not load venues and faculty."
    );
  }
}, []);

  useEffect(() => {
    void loadSchedules();
    void loadResources();
  }, [loadSchedules, loadResources]);

  return (
    <div className="schedules-page">
  <div className="schedules-header">
    <div>
      <h1>Schedule management</h1>
      <p>Manage verification dates, venues, and faculty assignments.</p>
    </div>

    <button
  className="create-schedule-btn"
  onClick={() => {
    setShowForm(!showForm);

    if (showForm) {
      setEditingScheduleId(null);

      setForm({
        startAt: "",
        endAt: "",
        capacity: "",
        venueId: "",
        facultyId: "",
      });

      setError("");
    }
  }}
>
  {showForm ? "Cancel" : "+ Create Schedule"}
</button>
  </div>

  {showForm && (
  <div className="schedule-form-container">
    <h2>
  {editingScheduleId !== null
    ? "Edit Schedule"
    : "Create New Schedule"}
</h2>

    <form onSubmit={handleCreateSchedule}>
      <div className="schedule-form-grid">
        <div className="form-group">
          <label>Start Date & Time</label>
          <input
            type="datetime-local"
            value={form.startAt}
            onChange={(e) =>
              setForm({ ...form, startAt: e.target.value })
            }
            required
          />
        </div>

        <div className="form-group">
          <label>End Date & Time</label>
          <input
            type="datetime-local"
            value={form.endAt}
            onChange={(e) =>
              setForm({ ...form, endAt: e.target.value })
            }
            required
          />
        </div>

        <div className="form-group">
          <label>Venue</label>
          <select
            value={form.venueId}
            onChange={(e) =>
              setForm({ ...form, venueId: e.target.value })
            }
            required
          >
            <option value="">Select venue</option>
            {venues.map((venue) => (
              <option key={venue.id} value={venue.id}>
                {venue.name} — {venue.building}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Faculty</label>
          <select
            value={form.facultyId}
            onChange={(e) =>
              setForm({ ...form, facultyId: e.target.value })
            }
            required
          >
            <option value="">Select faculty</option>
            {faculty.map((member) => (
              <option key={member.id} value={member.id}>
                {member.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Student Capacity</label>
          <input
            type="number"
            min="1"
            value={form.capacity}
            onChange={(e) =>
              setForm({ ...form, capacity: e.target.value })
            }
            placeholder="Enter maximum students"
            required
          />
        </div>
      </div>

     <button type="submit" disabled={saving}>
  {saving
    ? "Saving..."
    : editingScheduleId !== null
      ? "Update Schedule"
      : "Create Schedule"}
</button>
    </form>
  </div>
)}

  {error && <p role="alert">{error}</p>}

  {notice && <p role="status">{notice}</p>}

  {!loading && !error && (
    <div className="schedules-table-wrapper">
      <table className="schedules-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time</th>
            <th>Venue</th>
            <th>Faculty</th>
            <th>Capacity</th>
            <th>Bookings</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {schedules.map((schedule) => (
            <tr key={schedule.id}>
              <td>
                {new Date(schedule.startAt).toLocaleDateString("en-IN")}
              </td>

              <td>
                {new Date(schedule.startAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Kolkata",
                })}
                {" – "}
                {new Date(schedule.endAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Kolkata",
                })}
              </td>

              <td>{schedule.venue.name}</td>
              <td>{schedule.faculty.fullName}</td>
              <td>{schedule.capacity}</td>
              <td>{schedule._count.bookings}</td>
              <td>
  <span className={schedule.isOpen ? "status-open" : "status-closed"}>
    {schedule.isOpen ? "Open" : "Closed"}
  </span>
</td>

<td>
  <button
    className="schedule-edit-btn"
    onClick={() => handleEditSchedule(schedule)}
  >
    Edit
  </button>

  <button
    className="schedule-edit-btn"
    onClick={() => handleToggleStatus(schedule)}
  >
    {schedule.isOpen ? "Close" : "Open"}
  </button>
</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>
  );
}