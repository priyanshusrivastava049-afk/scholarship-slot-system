
import { useCallback, useEffect, useState } from "react";
import "./AdminVenues.css";

const API_URL = "http://localhost:5000";

type Venue = {
  id: number;
  name: string;
  building: string;
  capacity: number;
  createdAt: string;
  _count?: {
    slots: number;
  };
};

type VenueForm = {
  name: string;
  building: string;
  capacity: string;
};

const emptyForm: VenueForm = {
  name: "",
  building: "",
  capacity: "30",
};

export default function AdminVenues() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<VenueForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadVenues = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/venues`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load venues.");
      }

      setVenues(data.venues);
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
    void loadVenues();
  }, [loadVenues]);

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function startEdit(venue: Venue) {
    setEditingId(venue.id);
    setForm({
      name: venue.name,
      building: venue.building,
      capacity: String(venue.capacity),
    });
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const name = form.name.trim();
    const building = form.building.trim();
    const capacity = Number(form.capacity);

    if (name.length < 2 || name.length > 100) {
      setError("Venue name must contain 2–100 characters.");
      return;
    }

    if (building.length < 2 || building.length > 100) {
      setError("Building name must contain 2–100 characters.");
      return;
    }

    if (
      !Number.isSafeInteger(capacity) ||
      capacity < 1 ||
      capacity > 10000
    ) {
      setError("Capacity must be a whole number between 1 and 10,000.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/api/admin/venues/${editingId}`
          : `${API_URL}/api/admin/venues`,
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, building, capacity }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not save venue.");
      }

      closeForm();
      setNotice(
        editingId
          ? "Venue details updated successfully."
          : "Venue created successfully."
      );

      await loadVenues();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save venue."
      );
    } finally {
      setSaving(false);
    }
  }

  const totalCapacity = venues.reduce(
    (total, venue) => total + venue.capacity,
    0
  );

  const totalSlots = venues.reduce(
    (total, venue) => total + (venue._count?.slots ?? 0),
    0
  );

  return (
    <div className="venues-page">
      <div className="venues-heading">
        <div>
          <p className="venues-eyebrow">WORKSPACE / VENUES</p>
          <h1>Venue management</h1>
          <p className="venues-description">
            Manage verification locations and their available capacity.
          </p>
        </div>

        <button className="venues-primary-button" onClick={startAdd}>
          <span aria-hidden="true">+</span> Add venue
        </button>
      </div>

      <section className="venues-summary" aria-label="Venue summary">
        <article className="venues-summary-card">
          <span className="venues-summary-label">Registered venues</span>
          <strong>{loading ? "—" : venues.length}</strong>
          <span className="venues-summary-note">Locations in the system</span>
        </article>

        <article className="venues-summary-card">
          <span className="venues-summary-label">Combined capacity</span>
          <strong>{loading ? "—" : totalCapacity.toLocaleString("en-IN")}</strong>
          <span className="venues-summary-note">Across all registered venues</span>
        </article>

        <article className="venues-summary-card">
          <span className="venues-summary-label">Scheduled slots</span>
          <strong>{loading ? "—" : totalSlots}</strong>
          <span className="venues-summary-note">Slots linked to venues</span>
        </article>
      </section>

      {notice && (
        <div className="venues-alert venues-alert-success" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}

      {error && !formOpen && (
        <div className="venues-alert venues-alert-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}

      <section className="venues-table-panel">
        <div className="venues-table-heading">
          <div>
            <h2>Registered locations</h2>
            <p>Venue details and configured slot counts.</p>
          </div>
          <button
            className="venues-secondary-button"
            onClick={() => void loadVenues()}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="venues-empty-state">Loading venue records…</div>
        ) : error && venues.length === 0 ? (
          <div className="venues-empty-state">
            <p>Venue records could not be loaded.</p>
            <button
              className="venues-secondary-button"
              onClick={() => void loadVenues()}
            >
              Try again
            </button>
          </div>
        ) : venues.length === 0 ? (
          <div className="venues-empty-state">
            <strong>No venues registered yet</strong>
            <p>Add a venue to begin configuring verification locations.</p>
            <button className="venues-primary-button" onClick={startAdd}>
              Add first venue
            </button>
          </div>
        ) : (
          <div className="venues-table-scroll">
            <table className="venues-table">
              <thead>
                <tr>
                  <th>Venue</th>
                  <th>Building</th>
                  <th>Capacity</th>
                  <th>Scheduled slots</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {venues.map((venue) => (
                  <tr key={venue.id}>
                    <td>
                      <div className="venues-name-cell">
                        <span className="venues-location-mark" aria-hidden="true">
                          {venue.name.charAt(0).toUpperCase()}
                        </span>
                        <span>
                          <strong>{venue.name}</strong>
                          <small>VEN-{String(venue.id).padStart(3, "0")}</small>
                        </span>
                      </div>
                    </td>
                    <td>{venue.building}</td>
                    <td>
                      <strong>{venue.capacity.toLocaleString("en-IN")}</strong>
                      <span className="venues-capacity-unit"> people</span>
                    </td>
                    <td>
                      <span className="venues-slot-count">
                        {venue._count?.slots ?? 0}
                      </span>
                    </td>
                    <td>
                      <button
                        className="venues-edit-button"
                        onClick={() => startEdit(venue)}
                      >
                        Edit details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="venues-table-footer">
          <span>
            Showing {loading ? "—" : venues.length} venue
            {venues.length === 1 ? "" : "s"}
          </span>
          <span>Data retrieved from the server</span>
        </div>
      </section>

      {formOpen && (
        <div
          className="venues-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeForm();
              setError("");
            }
          }}
        >
          <section
            className="venues-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="venue-form-title"
          >
            <div className="venues-modal-heading">
              <div>
                <p className="venues-eyebrow">
                  {editingId ? "UPDATE LOCATION" : "NEW LOCATION"}
                </p>
                <h2 id="venue-form-title">
                  {editingId ? "Edit venue" : "Add a venue"}
                </h2>
                <p>
                  Enter the location details used for scholarship verification.
                </p>
              </div>
              <button
                className="venues-modal-close"
                onClick={() => {
                  closeForm();
                  setError("");
                }}
                disabled={saving}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="venues-form">
              <label htmlFor="venue-name">Venue name</label>
              <input
                id="venue-name"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="e.g. Seminar Hall B"
                minLength={2}
                maxLength={100}
                required
              />

              <label htmlFor="venue-building">Building or block</label>
              <input
                id="venue-building"
                value={form.building}
                onChange={(event) =>
                  setForm({ ...form, building: event.target.value })
                }
                placeholder="e.g. Main Block"
                minLength={2}
                maxLength={100}
                required
              />

              <label htmlFor="venue-capacity">Maximum capacity</label>
              <input
                id="venue-capacity"
                type="number"
                min={1}
                max={10000}
                step={1}
                value={form.capacity}
                onChange={(event) =>
                  setForm({ ...form, capacity: event.target.value })
                }
                required
              />
              <p className="venues-field-help">
                Enter the maximum number of students the venue can accommodate
                for a verification slot.
              </p>

              {error && (
                <div className="venues-alert venues-alert-error" role="alert">
                  {error}
                </div>
              )}

              <div className="venues-form-actions">
                <button
                  type="button"
                  className="venues-secondary-button"
                  onClick={() => {
                    closeForm();
                    setError("");
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="venues-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving…"
                    : editingId
                      ? "Save changes"
                      : "Create venue"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
