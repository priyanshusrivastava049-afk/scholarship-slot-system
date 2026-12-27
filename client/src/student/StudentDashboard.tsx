
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API_URL from "../config";
type DashboardSection = "overview" | "booking" | "documents" | "notifications";
import "../App.css";

type Booking = {
  id: number;
  bookingCode: string;
  status: string;
  student: {
    id: number;
    admissionNo: string;
    fullName: string;
  };
  slot: {
    startAt: string;
    endAt: string;
    venue: { name: string; building: string };
    faculty: { fullName: string };
  };
};

type ApiResponse = {
  success: boolean;
  message?: string;
  booking?: Booking;
};

type Student = {
  id: number;
  admissionNo: string;
  fullName: string;
  email: string;
};

type StudentApiResponse = {
  success: boolean;
  student: Student;
  message?: string;
};

type StudentNotification = {
  id: number;
  type: "BOOKING_CONFIRMED" | "REMINDER_24_HOURS" | "REMINDER_1_HOUR";
  title: string;
  message: string;
  scheduledAt: string;
  readAt: string | null;
  createdAt: string;
  emailStatus: "PENDING" | "PROCESSING" | "SENT" | "FAILED";
};

type DocumentItem = {
  id: number;
  title: string;
  note?: string;
  conditional?: boolean;
};

const documents: DocumentItem[] = [
  {
    id: 1,
    title: "Printed Renewal Application Form",
    note: "Use A4 portrait format. Write your admission number in BOLD at the top-right corner.",
  },
  {
    id: 2,
    title: "Counselling Letter and JEE Rank Card",
    note: "Required if admitted through counselling.",
    conditional: true,
  },
  {
    id: 3,
    title: "10th, 12th and Last Qualifying Examination Mark Sheets and Certificates",
    note: "Include Diploma or PG documents where applicable.",
  },
  {
    id: 4,
    title: "Bank Passbook Copy",
    note: "UP district bank account.",
  },
  {
    id: 5,
    title: "Verified Copy of 10th Mark Sheet",
    note: "Verification from the CBSE, ICSE, UP or relevant board website.",
  },
  {
    id: 6,
    title: "Previously Submitted Income Certificate",
  },
  {
    id: 7,
    title: "Verified Copy of Income Certificate",
    note: "Verification: edistrict.up.nic.in or bor.up.nic.in.",
  },
  {
    id: 8,
    title: "Income / Employment Proof",
    note: "Mandatory. Submit the applicable proof: service pay slip (government/private), pension proof with bank statement, ITR for business owners, or e-Shram card for labourers.",
  },
  {
    id: 9,
    title: "Caste Certificate",
    note: "Issued by a competent authority.",
  },
  {
    id: 10,
    title: "Verified Copy of Caste Certificate",
    note: "Verification: edistrict.up.nic.in or bor.up.nic.in.",
  },
  {
    id: 11,
    title: "Domicile Certificate",
    note: "Issued by a competent authority.",
  },
  {
    id: 12,
    title: "Verified Copy of Domicile Certificate",
    note: "Verification: edistrict.up.nic.in or bor.up.nic.in.",
  },
  {
    id: 13,
    title: "Aadhaar Card Copy",
  },
  {
    id: 14,
    title: "Academic and Hostel Fee Receipt Copies",
  },
  {
    id: 15,
    title: "Affidavit on ₹10 Stamp Paper",
    note: "Use the enclosed format, available at college stationery shops.",
  },
  {
    id: 16,
    title: "Last Year Scholarship Status Copy",
    note: "For renewal applicants; available on the Scholarship website.",
    conditional: true,
  },
  {
    id: 17,
    title: 'Praroop "Cha"',
    note: "Use the prescribed format available with the application or at the college stationery shop.",
  },
];

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeZone: "Asia/Kolkata",
  }).format(new Date(dateString));
}

function formatTime(dateString: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(dateString));
}

export default function StudentDashboard() {
  const [activeSection, setActiveSection] = useState<DashboardSection>("overview");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(false);
  const [student, setStudent] = useState<Student | null>(null);
  const [notifications, setNotifications] = useState<StudentNotification[]>([]);
const [unreadCount, setUnreadCount] = useState(0);
const [notificationsLoading, setNotificationsLoading] = useState(false);
const [notificationError, setNotificationError] = useState("");
const [studentLoading, setStudentLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkedDocuments, setCheckedDocuments] = useState<number[]>([]);
  const [isRenewal, setIsRenewal] = useState(true);
  const [admittedThroughCounselling, setAdmittedThroughCounselling] =
    useState(false);
const navigate = useNavigate();
const [loggingOut, setLoggingOut] = useState(false);
const [allocating, setAllocating] = useState(false);


useEffect(() => {
  if (activeSection !== "notifications") return;

  async function loadNotifications() {
    try {
      setNotificationsLoading(true);
      setNotificationError("");

      const response = await fetch(
        `${API_URL}/api/student/notifications`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not load notifications."
        );
      }

      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      setNotificationError(
        err instanceof Error
          ? err.message
          : "Could not load notifications."
      );
    } finally {
      setNotificationsLoading(false);
    }
  }

  loadNotifications();
}, [activeSection]);


async function markNotificationAsRead(notificationId: number) {
  try {
    const response = await fetch(
      `${API_URL}/api/student/notifications/${notificationId}/read`,
      {
        method: "PATCH",
        credentials: "include",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not update notification.");
    }

    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === notificationId
          ? { ...notification, readAt: new Date().toISOString() }
          : notification
      )
    );

    setUnreadCount((previous) => Math.max(0, previous - 1));
  } catch (err) {
    setNotificationError(
      err instanceof Error
        ? err.message
        : "Could not update notification."
    );
  }
}

      useEffect(() => {
    async function loadMyBooking() {
      try {
        setLoading(true);
        setError("");

      const response = await fetch(
  `${API_URL}/api/bookings/me`,
  {
    credentials: "include",
    cache: "no-store",
  }
);

        const data: ApiResponse = await response.json();

        if (response.status === 404) {
          setBooking(null);
          return;
        }

        if (!response.ok || !data.success || !data.booking) {
          throw new Error(
            data.message || "Could not retrieve booking details."
          );
        }

        setBooking(data.booking);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not connect to the backend."
        );
      } finally {
        setLoading(false);
      }
    }

    loadMyBooking();
  }, []);

  useEffect(() => {
  async function loadStudentProfile() {
    try {
      const response = await fetch(
        `${API_URL}/api/student-auth/me`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      const data: StudentApiResponse = await response.json();

      if (!response.ok || !data.success || !data.student) {
        throw new Error(data.message || "Could not load student profile.");
      }

      setStudent(data.student);
    } catch (err) {
      console.error("Student profile error:", err);
    } finally {
      setStudentLoading(false);
    }
  }

  loadStudentProfile();
}, []);


  const applicableDocuments = documents.filter((document) => {
    if (document.id === 2) return admittedThroughCounselling;
    if (document.id === 16) return isRenewal;
    return true;
  });

  const checkedCount = applicableDocuments.filter((document) =>
    checkedDocuments.includes(document.id)
  ).length;

  async function handleLogout() {
  try {
    setLoggingOut(true);

    const response = await fetch(
      `${API_URL}/api/student-auth/logout`,
      {
        method: "POST",
        credentials: "include",
      }
    );

    if (!response.ok) {
      throw new Error("Logout failed. Please try again.");
    }

    navigate("/student/login", { replace: true });
  } catch (err) {
    console.error("Student logout error:", err);
    setLoggingOut(false);
    alert("Could not log out. Please try again.");
  }
}

async function handleAllocateSlot() {
  try {
    setAllocating(true);
    setError("");

    const response = await fetch(
      `${API_URL}/api/bookings`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not allocate a booking.");
    }

    // Fetch the newly allocated booking.
    const bookingResponse = await fetch(
      `${API_URL}/api/bookings/me`,
      {
        credentials: "include",
        cache: "no-store",
      }
    );

    const bookingData: ApiResponse = await bookingResponse.json();

    if (!bookingResponse.ok || !bookingData.success || !bookingData.booking) {
      throw new Error("Booking was created, but its details could not be loaded. Please refresh.");
    }

    setBooking(bookingData.booking);
    setActiveSection("overview");
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Something went wrong while allocating your slot."
    );
  } finally {
    setAllocating(false);
  }
}

  function toggleDocument(id: number) {
    setCheckedDocuments((previous) =>
      previous.includes(id)
        ? previous.filter((documentId) => documentId !== id)
        : [...previous, id]
    );
  }


  return (
    <main className="app">
      <a className="skip-link" href="#student-main-content">
        Skip to main content
      </a>

      <header className="page-header no-print">
        <div className="student-topbar">
          <div className="portal-brand">
            <div className="brand-mark" aria-hidden="true">
              S
            </div>
            <div>
              <p className="eyebrow">COLLEGE SCHOLARSHIP PORTAL</p>
              <p className="brand-name">Scholarship Verification System</p>
            </div>
          </div>

          <div className="student-topbar-right">
            <div className="student-header-profile">
              {studentLoading ? (
                <span>Loading profile...</span>
              ) : student ? (
                <>
                  <strong>{student.fullName}</strong>
                  <span>{student.admissionNo}</span>
                  <span>{student.email}</span>
                </>
              ) : (
                <span>Student Access</span>
              )}
            </div>

            <button
              type="button"
              className="student-logout-button"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      </header>

      <nav
        className="student-dashboard-nav no-print"
        role="tablist"
        aria-label="Student dashboard navigation"
      >
        <button
          id="tab-overview"
          type="button"
          role="tab"
          aria-selected={activeSection === "overview"}
          aria-controls="panel-overview"
          className={activeSection === "overview" ? "active" : ""}
          onClick={() => setActiveSection("overview")}
        >
          Overview
        </button>

        <button
          id="tab-booking"
          type="button"
          role="tab"
          aria-selected={activeSection === "booking"}
          aria-controls="panel-booking"
          className={activeSection === "booking" ? "active" : ""}
          onClick={() => setActiveSection("booking")}
        >
          {booking ? "My Booking" : "Book a Slot"}
        </button>

        <button
          id="tab-documents"
          type="button"
          role="tab"
          aria-selected={activeSection === "documents"}
          aria-controls="panel-documents"
          className={activeSection === "documents" ? "active" : ""}
          onClick={() => setActiveSection("documents")}
        >
          Documents Required
        </button>

        <button
          id="tab-notifications"
          type="button"
          role="tab"
          aria-selected={activeSection === "notifications"}
          aria-controls="panel-notifications"
          className={activeSection === "notifications" ? "active" : ""}
          onClick={() => setActiveSection("notifications")}
        >
          <span>Notifications</span>

          {unreadCount > 0 && (
            <span className="notification-nav-badge">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </nav>

      <div id="student-main-content" tabIndex={-1}>
        {!booking && !loading && !error && activeSection === "overview" && (
          <section
            id="panel-overview"
            role="tabpanel"
            aria-labelledby="tab-overview"
            className="student-welcome-card"
          >
            <p className="eyebrow">STUDENT DASHBOARD</p>
            <h2>Welcome, {student?.fullName || "Student"}</h2>

            <h3>No active booking found</h3>

            <p>
              Your scholarship verification slot has not been allocated yet.
              Once you book a slot, your verification date, time, venue, and
              booking reference will appear here.
            </p>

            <p>
              You can allocate your slot now or review the required document
              checklist before your appointment.
            </p>

            <div className="student-welcome-actions no-print">
              <button
                type="button"
                className="print-button"
                onClick={() => setActiveSection("booking")}
              >
                Book Your Verification Slot →
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setActiveSection("documents")}
              >
                View Document Checklist
              </button>
            </div>
          </section>
        )}

        {activeSection === "booking" && !booking && (
          <section
            id="panel-booking"
            role="tabpanel"
            aria-labelledby="tab-booking"
            className="booking-card"
          >
            <div className="booking-header">
              <div>
                <p className="eyebrow">SLOT ALLOCATION</p>
                <h2>Book Your Verification Slot</h2>
              </div>
            </div>

            <div className="notice">
              <strong>Automatic Slot Allocation</strong>
              <p>
                Your verification slot will be automatically assigned based on
                the earliest available schedule and remaining capacity. You
                cannot select a date, time, or venue manually.
              </p>
            </div>

            {error && (
              <p role="alert" className="error-message">
                {error}
              </p>
            )}

            <div className="document-actions no-print">
              <button
                type="button"
                className="print-button"
                onClick={handleAllocateSlot}
                disabled={allocating}
              >
                {allocating ? "Allocating Slot..." : "Allocate My Slot"}
              </button>
            </div>
          </section>
        )}

        {booking && (
          <>
            {activeSection === "overview" && (
              <section
                id="panel-overview"
                role="tabpanel"
                aria-labelledby="tab-overview"
                className="student-overview-stack"
              >
                <div className="student-hero-banner">
                  <div>
                    <p className="student-hero-eyebrow">CONFIRMED VERIFICATION SLOT</p>
                    <h2>
                      {formatDate(booking.slot.startAt)} ·{" "}
                      {formatTime(booking.slot.startAt)} –{" "}
                      {formatTime(booking.slot.endAt)} IST
                    </h2>
                    <p className="student-hero-sub">
                      {booking.slot.venue.name}, {booking.slot.venue.building} ·
                      Assigned to {booking.slot.faculty.fullName}
                    </p>
                  </div>

                  <div className="student-hero-actions no-print">
                    <span className="student-hero-code">
                      {booking.bookingCode}
                    </span>
                    <button
                      type="button"
                      className="student-hero-btn"
                      onClick={() => setActiveSection("booking")}
                    >
                      View Confirmation Slip
                    </button>
                  </div>
                </div>

                <div className="student-overview-card">
                  <div className="student-overview-top">
                    <div>
                      <p className="eyebrow">STUDENT DASHBOARD</p>
                      <h2>Welcome, {booking.student.fullName}</h2>
                      <p>Admission Number: {booking.student.admissionNo}</p>
                    </div>

                    <div className="overview-booking-status">
                      <span>Booking Status</span>
                      <strong
                        className={`booking-status-${booking.status.toLowerCase()}`}
                      >
                        {booking.status}
                      </strong>
                    </div>
                  </div>

                  <div className="overview-details">
                    <div>
                      <span>Verification Date</span>
                      <strong>{formatDate(booking.slot.startAt)}</strong>
                    </div>

                    <div>
                      <span>Verification Time</span>
                      <strong>
                        {formatTime(booking.slot.startAt)} –{" "}
                        {formatTime(booking.slot.endAt)} IST
                      </strong>
                    </div>

                    <div>
                      <span>Verification Venue</span>
                      <strong>
                        {booking.slot.venue.name} ({booking.slot.venue.building})
                      </strong>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {activeSection === "booking" && (
              <section
                id="panel-booking"
                role="tabpanel"
                aria-labelledby="tab-booking"
                className="booking-card"
              >
            <div className="booking-header">
              <div>
                <p className="eyebrow">CONFIRMATION SLIP</p>
                <h2>Scholarship Verification</h2>
              </div>
              <span className="status-badge">{booking.status}</span>
            </div>

            <div className="booking-code">
              <p>BOOKING REFERENCE</p>
              <strong>{booking.bookingCode}</strong>
            </div>

            <div className="details-grid">
              <div className="detail">
                <span className="detail-label">Student name</span>
                <strong>{booking.student.fullName}</strong>
              </div>

              <div className="detail">
                <span className="detail-label">Admission number</span>
                <strong>{booking.student.admissionNo}</strong>
              </div>

              <div className="detail">
                <span className="detail-label">Verification date</span>
                <strong>{formatDate(booking.slot.startAt)}</strong>
              </div>

              <div className="detail">
                <span className="detail-label">Verification time</span>
                <strong>
                  {formatTime(booking.slot.startAt)} –{" "}
                  {formatTime(booking.slot.endAt)} IST
                </strong>
              </div>

              <div className="detail">
                <span className="detail-label">Venue</span>
                <strong>{booking.slot.venue.name}</strong>
                <span>{booking.slot.venue.building}</span>
              </div>

              <div className="detail">
                <span className="detail-label">Assigned faculty</span>
                <strong>{booking.slot.faculty.fullName}</strong>
              </div>
            </div>

            <div className="notice">
              <strong>Before your visit</strong>
              <p>
                Arrange your documents in the exact order shown in the
                checklist. Bring the required documents for verification
                and keep your booking reference available.
              </p>
            </div>
            <div className="document-actions no-print">
  <button
    type="button"
    className="print-button"
    onClick={() => window.print()}
  >
    Print Booking Slip
  </button>
</div>
          </section>
)}
  </>
)}
        {activeSection === "documents" && (
          <section
            id="panel-documents"
            role="tabpanel"
            aria-labelledby="tab-documents"
            className="documents-card"
          >
            <div className="documents-header">
              <div>
                <p className="eyebrow">DOCUMENT PREPARATION</p>
                <h2>Required Document Checklist</h2>
                <p>
                  Arrange documents in the specified order before attaching
                  them to your application.
                </p>
              </div>

              <div className="checklist-progress">
                <strong>
                  {checkedCount}/{applicableDocuments.length}
                </strong>
                <span>checked</span>
              </div>
            </div>

            <div className="checklist-progress-bar no-print" aria-hidden="true">
              <div
                className="checklist-progress-fill"
                style={{
                  width: `${
                    applicableDocuments.length > 0
                      ? Math.round(
                          (checkedCount / applicableDocuments.length) * 100
                        )
                      : 0
                  }%`,
                }}
              />
            </div>

            <div className="applicant-options no-print">
              <label className="option-row">
                <input
                  type="checkbox"
                  checked={isRenewal}
                  onChange={(event) => setIsRenewal(event.target.checked)}
                />
                <span>I am a renewal applicant</span>
              </label>

              <label className="option-row">
                <input
                  type="checkbox"
                  checked={admittedThroughCounselling}

                  onChange={(event) =>
                    setAdmittedThroughCounselling(event.target.checked)

                  }
                />
                <span>I was admitted through counselling</span>
              </label>
            </div>

            <ol className="document-list">
              {applicableDocuments.map((document) => (
                <li key={document.id} className="document-item">
                  <label className="document-label">
                    <input
                      className="document-checkbox no-print"
                      type="checkbox"
                      checked={checkedDocuments.includes(document.id)}
                      onChange={() => toggleDocument(document.id)}
                    />

                    <span className="document-content">
                      <strong>{document.title}</strong>

                      {document.id === 8 && (
                        <span className="mandatory-label">MANDATORY</span>
                      )}

                      {document.note && (
                        <span className="document-note">{document.note}</span>
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ol>

            <div className="notice">
              <strong>Important</strong>
              <p>
                The checkboxes are for your personal preparation only.
                They do not submit documents to the college or confirm that
                your documents have been officially verified.
              </p>
            </div>

            <div className="document-actions no-print">


              <button
                type="button"
                className="secondary-button"
                onClick={() => setCheckedDocuments([])}
              >
                Reset checklist
              </button>
            </div>
          </section>
)}

        {activeSection === "notifications" && (
          <section
            id="panel-notifications"
            role="tabpanel"
            aria-labelledby="tab-notifications"
            className="student-notifications-card"
          >
    <div className="documents-header">
      <div>
        <p className="eyebrow">STUDENT UPDATES</p>
        <h2>Notifications</h2>
        <p>
          Important updates about your scholarship verification.
        </p>
      </div>

      <div className="notification-count">
        {unreadCount} unread
      </div>
    </div>

    {notificationsLoading && (
      <p>Loading notifications...</p>
    )}

    {notificationError && (
      <p className="notification-error">
        {notificationError}
      </p>
    )}

    {!notificationsLoading && !notificationError && notifications.length === 0 && (
      <div className="notifications-empty">
        <h3>No notifications yet</h3>
        <p>
          You will receive updates here when your booking is
          confirmed or your verification date approaches.
        </p>
      </div>
    )}

    {!notificationsLoading && notifications.length > 0 && (
      <div className="notifications-list">
        {notifications.map((notification) => (
          <article
            key={notification.id}
            className={`notification-item ${
              notification.readAt ? "read" : "unread"
            }`}
          >
            <div>
              <h3>{notification.title}</h3>
              <p>{notification.message}</p>

              <small>
                {formatDate(notification.createdAt)} ·{" "}
                {formatTime(notification.createdAt)}
              </small>
            </div>

            {!notification.readAt && (
              <button
                type="button"
                onClick={() => markNotificationAsRead(notification.id)}
              >
                Mark as read
              </button>
            )}

            {notification.readAt && (
              <span>Read</span>
            )}
          </article>
        ))}
      </div>
    )}
  </section>
)}



      </div>

      <footer className="page-footer">
        Scholarship Slot Allocation System
      </footer>
    </main>
  );
}