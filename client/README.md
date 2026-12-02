# College Scholarship Slot Allocation System

A full-stack web application designed to simplify and automate the scholarship document verification scheduling process in colleges.

The system allows students to securely access their scholarship verification details, receive automatically allocated time slots, and stay informed through email and in-app notifications. College administrators can manage students, venues, faculty members, schedules, and bookings through a dedicated admin portal.

## Features

### Student Portal
- Secure student login using admission number, registered email, and OTP verification.
- OTP delivered to the student's registered email.
- Student dashboard with personal and booking information.
- Automatic allocation of the earliest available verification slot.
- Booking confirmation with venue, faculty, date, and time details.
- Digital booking slip.
- Document checklist for scholarship verification.
- In-app notifications.
- Booking confirmation and reminder email infrastructure.

### Admin Portal
- Secure administrator authentication.
- Dashboard with an overview of students, bookings, and schedule utilization.
- Manage student records.
- Add and manage verification venues.
- Manage faculty members.
- Create and manage verification schedules.
- View and manage student bookings.
- Control schedule availability.

### Automatic Slot Allocation
- Students cannot manually select their preferred verification date or time.
- The system automatically assigns the earliest available slot.
- Slot capacity is checked before allocation.
- Prevents duplicate active bookings.
- Uses database transactions and row-level locking to handle simultaneous booking requests.

### Notification System
- In-app booking notifications.
- Booking confirmation emails.
- Scheduled 24-hour and 1-hour reminder emails.
- Background notification worker for processing scheduled emails.
- Email retry handling for failed deliveries.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, CSS |
| Build Tool | Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, HTTP-only cookies |
| Email Service | Nodemailer, Gmail SMTP |
| OTP Security | Crypto, HMAC hashing |
| Version Control | Git, GitHub |

## Project Structure

```text
scholarship-slot-system/
│
├── client/
│   ├── src/
│   │   ├── admin/
│   │   ├── student/
│   │   ├── App.tsx
│   │   └── App.css
│   ├── package.json
│   └── vite.config.ts
│
├── server/
│   ├── lib/
│   │   ├── email.js
│   │   ├── notificationService.js
│   │   └── prisma.js
│   │
│   ├── middleware/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   │
│   ├── routes/
│   ├── workers/
│   │   └── notificationWorker.js
│   │
│   ├── index.js
│   └── package.json
│
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/priyanshusrivastava049-afk/scholarship-slot-system.git
```

Navigate to the project directory:

```bash
cd scholorship-slot-system
```

### 2. Set Up the Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory.

Configure the required environment variables:

```env
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/scholarship_slot_db"

JWT_SECRET="your_jwt_secret"
OTP_HASH_SECRET="your_otp_hash_secret"

GMAIL_USER="your_email@gmail.com"
GMAIL_APP_PASSWORD="your_gmail_app_password"

NODE_ENV="development"
```

Use your own credentials. Never commit your `.env` file or expose secret values.

### 3. Set Up the Database

Create a PostgreSQL database named:

```text
scholarship_slot_db
```

Run Prisma migrations:

```bash
npx prisma migrate deploy
```

Generate the Prisma Client:

```bash
npx prisma generate
```

### 4. Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

### 5. Set Up the Frontend

Open another terminal:

```bash
cd client
npm install
```

Start the Vite development server:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

## Security

The system incorporates several security measures:

- OTP-based student authentication.
- Password-hashed administrator authentication.
- JWT authentication using HTTP-only cookies.
- Server-side authorization for protected student and admin routes.
- Hashed OTP storage with expiry and attempt limits.
- Prevention of duplicate active bookings.
- Database transactions and row-level locking for allocation consistency.
- Environment variables for sensitive configuration.

## Current Development Status

The project is under active development.

Completed major modules include:

- Student authentication and OTP verification.
- Student dashboard and booking workflow.
- Automatic slot allocation.
- Admin authentication and management modules.
- Venue, faculty, student, schedule, and booking management.
- In-app notification integration.
- Email notification infrastructure.

Further work includes comprehensive system testing, security review, and deployment.

## Future Enhancements

- Student dashboard chatbot using college-approved FAQs.
- Further student portal UI improvements.
- Biometric authentication through WebAuthn/passkeys for administrators.

## Author

**Priyanshu Srivastav**

B.Tech – Computer Science and Engineering

## License

This project is developed for educational and portfolio purposes.