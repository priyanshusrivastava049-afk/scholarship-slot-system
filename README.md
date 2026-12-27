# College Scholarship Slot Allocation System

A full-stack web application designed to streamline college scholarship document verification through **email OTP student authentication**, **automatic capacity-aware slot allocation**, **centralized admin scheduling & analytics**, and **printable verification slips**.

---

## Live Deployment

- **Live Website:** https://scholarship-slot-system-backend.onrender.com
- **Student Portal (OTP Login):** https://scholarship-slot-system-backend.onrender.com/student/login
- **Admin Portal:** https://scholarship-slot-system-backend.onrender.com/admin/login
- **API Health Check:** https://scholarship-slot-system-backend.onrender.com/api/health

> **Status:** Live on Render (unified Node.js + React deployment backed by Neon PostgreSQL)

---

## Key Features

### Student Portal
- **Email OTP Authentication:** Students registered by the admin sign in using their admission number and registered email to receive a 6-digit OTP (5-minute expiry, 60-second resend cooldown, attempt limiting).
- **Automatic Slot Allocation:** Fair, concurrency-safe allocation to the earliest open verification schedule with remaining capacity (prevents duplicate active bookings and overbooking using PostgreSQL row locks).
- **Confirmation Slip & A4 Print Layout:** Dedicated booking pass showing reference code, date, time (IST), venue, building, and assigned faculty—formatted for clean A4 printing.
- **Interactive Document Checklist:** Dynamic checklist with renewal/counselling filters and visual readiness progress bar.
- **In-App & Email Notifications:** Booking confirmations plus automated 24-hour and 1-hour verification reminders delivered by a background notification worker.

### Admin Dashboard
- **Oxford Navy & Gold Workspace:** Responsive, accessible interface with collapsible mobile navigation drawer, keyboard focus indicators, and live Recharts analytics (slot utilization & schedule status).
- **Student Management & CSV Import:** Register individual students or bulk-import up to 10,000 student records via CSV with validation and duplicate reporting.
- **Venue & Faculty Management:** Create and edit verification halls/rooms (with capacity protection against existing bookings) and faculty reviewers.
- **Schedule Management:** Create, edit, open, and close verification schedules with automatic venue/faculty overlap detection.
- **Bookings Directory:** Live search, status filters, summary stats, and slide-over booking details drawer.

### Email Delivery, Security & Uptime
- **Multi-Provider Email Delivery:** Uses **Brevo Transactional Email API** over HTTPS (Render free-tier compatible, delivers to any registered student email), with automatic fallback to **Resend** and **Gmail SMTP (Nodemailer)**.
- **Security Hardening:** Role-scoped HS256 JWTs (`admin` vs. `student`) in `HttpOnly` `SameSite=Lax` cookies, per-IP rate limiting on auth & booking endpoints, HTTP security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, HSTS, `Cache-Control: no-store`), `100kb` JSON body limit, and PII-stripped public/student responses.
- **Keep-Alive Workflow:** Scheduled GitHub Actions workflow (`.github/workflows/keep-alive.yml`) pings `/api/health` every 14 minutes to keep the Render free-tier web service responsive without waking PostgreSQL unnecessarily.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, Recharts |
| Backend | Node.js, Express 5, Prisma ORM, Multer, `csv-parse` |
| Database | PostgreSQL (Neon) |
| Authentication | Role-scoped JWT (`HS256`), HTTP-only cookies, `bcryptjs`, HMAC-SHA256 OTP hashing |
| Email Delivery | Brevo HTTP API (primary), Resend API, Nodemailer (Gmail SMTP) |
| Hosting & Automation | Render Web Service, GitHub Actions |

---

## Project Structure

```text
scholarship-slot-system/
├── .github/
│   └── workflows/
│       └── keep-alive.yml        # Periodic health-check pinger for Render
├── client/
│   ├── public/
│   │   └── favicon.svg           # Custom Oxford Navy & Gold webpage icon
│   ├── index.html
│   └── src/
│       ├── admin/                # Admin layout, login, analytics, venues, faculty, students, schedules, bookings
│       ├── student/              # Student OTP login, route guard, dashboard, checklist, notifications
│       ├── App.tsx
│       ├── App.css
│       └── index.css             # Oxford Navy & Gold design tokens & accessibility styles
├── server/
│   ├── lib/
│   │   ├── email.js              # Multi-provider email service (Brevo -> Resend -> Gmail)
│   │   ├── notificationService.js
│   │   └── prisma.js
│   ├── middleware/
│   │   ├── rateLimit.js          # Fixed-window IP rate limiter
│   │   ├── requireAdmin.js       # Admin role-scoped JWT middleware
│   │   ├── requireStudent.js     # Student role-scoped JWT middleware
│   │   └── securityHeaders.js    # Security headers & no-store API caching
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── routes/                   # Admin & student auth, venues, faculty, students, schedules, bookings, overview, notifications
│   ├── workers/
│   │   └── notificationWorker.js # Background email reminder processor
│   ├── .env.example
│   └── index.js
└── README.md
```

---

## Getting Started (Local Development)

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+ recommended)
- [PostgreSQL](https://www.postgresql.org/) (local or Neon)
- [Git](https://git-scm.com/)

### 1. Clone the repository

```bash
git clone https://github.com/priyanshusrivastava049-afk/scholarship-slot-system.git
cd scholarship-slot-system
```

### 2. Configure and start the backend

```bash
cd server
npm install
```

Copy `server/.env.example` to `server/.env` and fill in your credentials (`DATABASE_URL`, `JWT_SECRET`, `OTP_HASH_SECRET`, `ADMIN_SETUP_KEY`, and your email provider keys—`BREVO_API_KEY` + `BREVO_SENDER_EMAIL` recommended).

Apply Prisma migrations and start the dev server:

```bash
npx prisma migrate deploy
npx prisma generate
npm run dev
```

The backend runs at `http://localhost:5000`.

### 3. Start the frontend

In a second terminal:

```bash
cd client
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

### 4. Production Build (Unified Server + Static Frontend)

From `server/`:

```bash
npm run build
npm start
```

This generates the Prisma client, builds `client/dist`, and serves both the API (`/api/*`) and React SPA from Express on `PORT`.

---

## Completed Milestones

- [x] React + TypeScript + Express + PostgreSQL (Prisma) full-stack setup
- [x] Admin authentication (JWT + HTTP-only cookies) and initial admin setup endpoint
- [x] Venue, faculty, student (single + bulk CSV), schedule, and booking management
- [x] Concurrency-safe automatic slot allocation with PostgreSQL row locking
- [x] Student OTP email authentication with Brevo / Resend / Gmail multi-provider delivery
- [x] Automated booking confirmation and 24-hour / 1-hour reminder notifications
- [x] Oxford Navy & Gold accessible UI across Admin & Student portals + A4 printable slips
- [x] Security hardening (JWT role isolation, rate limiting, security headers, dependency patches)
- [x] Production deployment on Render + GitHub Actions keep-alive workflow

---

## Security & Data Privacy

- Never commit `.env` files, database URLs, JWT/OTP secrets, or email API keys.
- Rotate any credentials immediately if accidentally exposed.
- Keep `NODE_ENV=production` enabled on Render so cookies enforce `Secure` and HSTS headers are active.

---

## License

No license has been selected yet. Until a license is added, assume all rights are reserved.
