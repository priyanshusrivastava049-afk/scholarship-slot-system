
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

type Student = {
  id: number;
  admissionNo: string;
  fullName: string;
  email: string | null;
  createdAt: string;
};

type ImportResult = {
  success: boolean;
  message: string;
  totalRows: number;
  imported: number;
  duplicates: number;
  invalid: number;
  invalidRows: {
    row: number;
    reason: string;
  }[];
};

export default function AdminStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
const [fullName, setFullName] = useState("");
const [email, setEmail] = useState("");
const [saving, setSaving] = useState(false);
const [message, setMessage] = useState("");
const [csvFile, setCsvFile] = useState<File | null>(null);
const [importing, setImporting] = useState(false);
const [importResult, setImportResult] = useState<ImportResult | null>(null);

  async function loadStudents() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/students`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load students.");
      }

      setStudents(data.students);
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

async function handleAddStudent(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();

  setError("");
  setMessage("");

  const normalizedAdmissionNo = admissionNo.trim().toUpperCase();

  const admissionNoPattern = /^\d{4}[BM]\d{8}$/;

  if (!admissionNoPattern.test(normalizedAdmissionNo)) {
    setError(
      "Invalid admission number. Use YYYYB######## for B.Tech or YYYYM######## for MCA."
    );
    return;
  }

  setSaving(true);

  try {
    const response = await fetch(`${API_URL}/api/students`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        admissionNo: normalizedAdmissionNo,
        fullName: fullName.trim(),
        email: email.trim() || null,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to register student.");
    }

    setAdmissionNo("");
    setFullName("");
    setEmail("");

    setMessage("Student registered successfully.");

    await loadStudents();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to register student."
    );
  } finally {
    setSaving(false);
  }
}

async function handleCsvImport(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();

  if (!csvFile) {
    setError("Please select a CSV file.");
    return;
  }

  setError("");
  setMessage("");
  setImportResult(null);
  setImporting(true);

  try {
    const formData = new FormData();
    formData.append("file", csvFile);

    const response = await fetch(
      `${API_URL}/api/admin/students/import`,
      {
        method: "POST",
        credentials: "include",
        body: formData,
      }
    );

    const data: ImportResult = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to import students.");
    }

    setImportResult(data);
    setCsvFile(null);

    const fileInput = document.getElementById(
      "student-csv"
    ) as HTMLInputElement | null;

    if (fileInput) {
      fileInput.value = "";
    }

    await loadStudents();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to import students."
    );
  } finally {
    setImporting(false);
  }
}

  useEffect(() => {
    void loadStudents();
  }, []);

  return (
    <section className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1>Student Management</h1>
          <p>
            Manage verified students registered for scholarship verification.
          </p>
        </div>
      </div>

      {error && <p role="alert">{error}</p>}


<div className="admin-form">
  <h2>Register Student</h2>

  <form onSubmit={handleAddStudent}>
    <label htmlFor="student-admission">Admission Number</label>
    <input
      id="student-admission"
      value={admissionNo}
      onChange={(event) => setAdmissionNo(event.target.value)}
      placeholder="e.g. 2025B12345678"
      maxLength={13}
      required
    />

    <label htmlFor="student-name">Full Name</label>
    <input
      id="student-name"
      value={fullName}
      onChange={(event) => setFullName(event.target.value)}
      placeholder="Enter student's full name"
      minLength={2}
      maxLength={100}
      required
    />

    <label htmlFor="student-email">Email Address</label>
    <input
      id="student-email"
      type="email"
      value={email}
      onChange={(event) => setEmail(event.target.value)}
      placeholder="student@example.com"
      required
    />

    <button type="submit" disabled={saving}>
      {saving ? "Registering..." : "Register Student"}
    </button>
  </form>
</div>

{error && <p role="alert">{error}</p>}
{message && <p role="status">{message}</p>}

<div className="admin-form">
  <h2>Bulk Import Students</h2>

  <p>
    Upload a CSV file containing student records. You can import up to
    10,000 students at once.
  </p>

  <p>
    Required columns: <strong>admissionNo, fullName</strong>
    <br />
    Optional column: <strong>email</strong>
  </p>

  <p>
    Admission number format: YYYYB######## for B.Tech or
    YYYYM######## for MCA.
  </p>

  <form onSubmit={handleCsvImport}>
    <label htmlFor="student-csv">Select CSV File</label>

    <input
      id="student-csv"
      type="file"
      accept=".csv,text/csv"
      onChange={(event) =>
        setCsvFile(event.target.files?.[0] || null)
      }
      required
    />

    <button type="submit" disabled={importing || !csvFile}>
      {importing ? "Importing Students..." : "Import CSV"}
    </button>
  </form>
</div>

{importResult && (
  <div className="admin-form">
    <h2>Import Summary</h2>

    <p>{importResult.message}</p>

    <p>Total CSV Rows: {importResult.totalRows}</p>
    <p>Successfully Imported: {importResult.imported}</p>
    <p>Duplicates Skipped: {importResult.duplicates}</p>
    <p>Invalid Records: {importResult.invalid}</p>

    {importResult.invalidRows.length > 0 && (
      <>
        <h3>Rows Requiring Correction</h3>

        <ul>
          {importResult.invalidRows.map((item) => (
            <li key={item.row}>
              Row {item.row}: {item.reason}
            </li>
          ))}
        </ul>
      </>
    )}
  </div>
)}

      <div className="admin-table-section">
        <h2>Registered Students ({students.length})</h2>

        {loading ? (
          <p>Loading students...</p>
        ) : students.length === 0 ? (
          <p>No student records found.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Admission Number</th>
                  <th>Student Name</th>
                  <th>Email</th>
                  <th>Registered On</th>
                </tr>
              </thead>

              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>{student.admissionNo}</td>
                    <td>{student.fullName}</td>
                    <td>{student.email || "—"}</td>
                    <td>
                      {new Date(student.createdAt).toLocaleDateString("en-IN")}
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
