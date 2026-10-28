# College Scholarship Slot Allocation System

A web-based application designed to simplify scholarship document verification through automatic appointment allocation, centralized schedule management, and digital booking slips.

**Project Status:** Under Development

## About the Project

During scholarship verification periods, students may face long queues, confusion about required documents, and uncertainty about when and where their documents will be verified.

The College Scholarship Slot Allocation System aims to solve these problems by automatically assigning students to available verification slots and providing clear booking information before their verification day.

The application also provides a dedicated admin portal for authorized college staff to manage verification venues, faculty members, and schedules.

## Features

### Student Portal
- View scholarship verification booking details.
- Check the assigned date, time, venue, and faculty member.
- Access a scholarship document checklist.
- Print a booking slip for verification day.
- Receive an automatically allocated slot without choosing a preferred time.

### Admin Portal
- Admin authentication using JWT and HTTP-only cookies.
- Dedicated dashboard with management sections.
- Add and view verification venues.
- Add and view faculty members.
- Edit faculty information.

### Booking System
- Automatic slot allocation.
- Booking records linked to students and schedules.
- Prevention of duplicate active bookings.
- Capacity-aware scheduling design.

*Some features are still under development and require further testing before production use.*

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JSON Web Tokens, HTTP-only cookies |
| Password Hashing | bcryptjs |
| Version Control | Git and GitHub |

## Project Structure

```text
scholarship-slot-system/
├── client/
│   └── src/
│       ├── admin/
│       │   ├── AdminDashboard.tsx
│       │   ├── AdminFaculty.tsx
│       │   ├── AdminLayout.tsx
│       │   ├── AdminLogin.tsx
│       │   └── AdminVenues.tsx
│       ├── App.tsx
│       ├── App.css
│       └── index.css
├── server/
│   ├── middleware/
│   ├── routes/
│   │   └── adminFaculty.js
│   ├── prisma/
│   │   └── schema.prisma
│   └── index.js
├── .gitignore
└── README.md
```

This is a simplified overview of the main project files.

## Getting Started

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- [PostgreSQL](https://www.postgresql.org/)
- [Git](https://git-scm.com/)

### 1. Clone the repository

```bash
git clone https://github.com/priyanshusrivastava049-afk/scholarship-slot-system.git
cd scholarship-slot-system
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory. Configure the database connection and any other environment variables required by the backend.

Example database URL:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/scholarship_slot_db"
```

Replace `USER` and `PASSWORD` with your local PostgreSQL credentials.

### 3. Set up the database

Create the PostgreSQL database configured in your connection string.

Apply the existing Prisma migrations:

```bash
npx prisma migrate deploy
npx prisma generate
```

Start the backend:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 4. Set up the frontend

Open a second terminal from the project root:

```bash
cd client
npm install
npm run dev
```

The frontend is expected to run at:

`http://localhost:5173`

### 5. Verify the backend

Check the backend health endpoint:

```text
GET http://localhost:5000/api/health
```

Check the database connection:

```text
GET http://localhost:5000/api/db-check
```

These endpoints help verify that the server and database are accessible.

**Important:** The exact environment variables, frontend API configuration, and admin account setup procedure must match the current source code. Configure these before attempting a fresh installation.

## Development Roadmap

- [x] React and Express application setup
- [x] PostgreSQL integration with Prisma
- [x] Student booking lookup and booking slip
- [x] Admin authentication foundation
- [x] Venue management interface and API
- [x] Faculty listing and creation
- [x] Faculty editing
- [ ] Complete schedule management
- [ ] Strengthen concurrent booking and capacity guarantees
- [ ] Complete admin booking management
- [ ] Add notifications for upcoming appointments and schedule changes
- [ ] Add comprehensive automated tests
- [ ] Deploy the application

## Design Principles

**Fair allocation:** Assign students automatically to available verification slots.

**Reliability:** Prevent duplicate active bookings and overbooking.

**Maintainability:** Keep the frontend, backend, and database responsibilities organized.

**Usability:** Provide clear booking details to students and straightforward management tools to administrators.

**Security:** Restrict administrative operations to authenticated and authorized users.

## Security and Data Privacy

This project is under active development and may use sample student and faculty records.

- Never commit `.env` files, database credentials, JWT secrets, or setup keys.
- Use authorized data only.
- Validate all user inputs and protect administrative routes.
- Test simultaneous booking requests and capacity limits before deployment.
- Configure HTTPS, secure cookies, database backups, and appropriate access controls for production.

## Future Enhancements

- Automated email or other notifications.
- Booking-window closure alerts.
- Notifications when verification schedules change.
- Improved administrative reporting.
- Automated concurrency and integration testing.
- Production deployment and monitoring.

## Contributing

Suggestions, bug reports, and improvement ideas are welcome. The project is being developed incrementally, with a focus on reliability, usability, and maintainable code.

## License

No license has been selected yet. Until a license is added, assume that the project is not licensed for unrestricted reuse or redistribution.
