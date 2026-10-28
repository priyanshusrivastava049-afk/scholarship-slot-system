
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

type Faculty = {
  id: number;
  fullName: string;
  email: string | null;
  createdAt: string;
  _count: {
    slots: number;
  };
};

export default function AdminFaculty() {
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
const [editName, setEditName] = useState("");
const [editEmail, setEditEmail] = useState("");
const [updating, setUpdating] = useState(false);

  async function loadFaculty() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/faculty`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load faculty.");
      }

      setFaculty(data.faculty);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadFaculty();
  }, []);

  async function handleAddFaculty(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/admin/faculty`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim() || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add faculty.");
      }

      setFullName("");
      setEmail("");
      setMessage("Faculty member added successfully.");
      await loadFaculty();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add faculty."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditing(member: Faculty) {
    setEditingId(member.id);
    setEditName(member.fullName);
    setEditEmail(member.email || "");
    setError("");
    setMessage("");
  }

  function cancelEditing() {
    setEditingId(null);
    setEditName("");
    setEditEmail("");
  }

  async function handleUpdateFaculty(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (editingId === null) return;

    setError("");
    setMessage("");
    setUpdating(true);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/faculty/${editingId}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: editName.trim(),
            email: editEmail.trim() || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update faculty.");
      }

      cancelEditing();
      setMessage("Faculty details updated successfully.");
      await loadFaculty();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update faculty."
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1>Faculty Management</h1>
          <p>Manage faculty members assigned to scholarship verification.</p>
        </div>
      </div>

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      <form onSubmit={handleAddFaculty} className="admin-form">
        <h2>Add Faculty Member</h2>

        <label htmlFor="faculty-name">Full name</label>
        <input
          id="faculty-name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="e.g. Dr. Rahul Sharma"
          minLength={2}
          maxLength={100}
          required
        />

        <label htmlFor="faculty-email">Email address (optional)</label>
        <input
          id="faculty-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="faculty@college.edu"
        />

        <button type="submit" disabled={saving}>
          {saving ? "Adding..." : "Add Faculty"}
        </button>
      </form>

      <div className="admin-table-section">
        <h2>Faculty Members</h2>

        {loading ? (
          <p>Loading faculty members...</p>
        ) : faculty.length === 0 ? (
          <p>No faculty members found. Add the first faculty member above.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Assigned Slots</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {faculty.map((member) => (
                  <tr key={member.id}>
                    
  <td>{member.fullName}</td>
  <td>{member.email || "—"}</td>
  <td>{member._count.slots}</td>
  <td>
    <button
      type="button"
      className="faculty-edit-button"
      onClick={() => startEditing(member)}
    >
      Edit
    </button>

    {editingId === member.id && (
      <form
        className="faculty-edit-form"
        onSubmit={handleUpdateFaculty}
      >
        <label htmlFor={`edit-name-${member.id}`}>Full name</label>
        <input
          id={`edit-name-${member.id}`}
          value={editName}
          onChange={(event) => setEditName(event.target.value)}
          minLength={2}
          maxLength={100}
          required
        />

        <label htmlFor={`edit-email-${member.id}`}>Email</label>
        <input
          id={`edit-email-${member.id}`}
          type="email"
          value={editEmail}
          onChange={(event) => setEditEmail(event.target.value)}
        />

        <div className="faculty-edit-actions">
          <button type="submit" disabled={updating}>
            {updating ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            className="faculty-cancel-button"
            onClick={cancelEditing}
            disabled={updating}
          >
            Cancel
          </button>
        </div>
      </form>
    )}
  </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
