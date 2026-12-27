
import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import prisma from "./lib/prisma.js";
import cookieParser from "cookie-parser";
import { requireAdmin } from "./middleware/requireAdmin.js";
import adminAuthRoutes from "./routes/adminAuth.js";
import adminVenueRoutes from "./routes/adminVenues.js";
import adminFacultyRoutes from "./routes/adminFaculty.js";
import adminScheduleRoutes from "./routes/adminSchedules.js";
import adminOverviewRoutes from "./routes/adminOverview.js";
import { randomBytes } from "crypto";
import adminBookingRoutes from "./routes/adminBookings.js";
import adminStudentRoutes from "./routes/adminStudents.js";
import studentAuthRoutes from "./routes/studentAuth.js";
import { requireStudent } from "./middleware/requireStudent.js";
import { createBookingNotifications } from "./lib/notificationService.js";
import { startNotificationWorker } from "./workers/notificationWorker.js";
import studentNotificationRoutes from "./routes/studentNotifications.js";
import { securityHeaders } from "./middleware/securityHeaders.js";
import { createRateLimiter } from "./middleware/rateLimit.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.disable("x-powered-by");
app.set("trust proxy", 1);

function generateBookingCode() {
  const year = new Date().getFullYear();

  const characters = randomBytes(4)
    .toString("hex")
    .toUpperCase()
    .slice(0, 6);

  return `SCH-${year}-${characters}`;
}
// Allow our React frontend to communicate with this server.
const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(securityHeaders);

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));

// Limit JSON request body size to protect against oversized payload DoS.
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: "Too many requests. Please slow down and try again shortly.",
  skip: (req) => req.path === "/health",
});

const bookingRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many booking attempts. Please wait a few minutes and try again.",
});

app.use("/api", apiRateLimiter);

// Lightweight health endpoint for uptime monitors / keep-alive pings (no DB query).
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Scholarship Slot System API is running!",
    timestamp: new Date().toISOString(),
  });
});
  
app.get("/api/db-check", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      message: "PostgreSQL connected through Prisma!"
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed."
    });
  }
});


app.post("/api/students",requireAdmin, async (req, res) => {
  try {
    const { admissionNo, fullName, email } = req.body;

    const normalizedEmail =
  typeof email === "string" ? email.trim().toLowerCase() : "";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Validate required fields
    if (
  typeof admissionNo !== "string" ||
  !admissionNo.trim() ||
  typeof fullName !== "string" ||
  !fullName.trim() ||
  !normalizedEmail
) {
  return res.status(400).json({
    success: false,
    message: "Admission number, full name, and email are required."
  });
}

if (
  normalizedEmail.length > 254 ||
  !emailPattern.test(normalizedEmail)
) {
  return res.status(400).json({
    success: false,
    message: "Please provide a valid email address."
  });
}

    // Normalize and validate admission number
const normalizedAdmissionNo = admissionNo.trim().toUpperCase();

const admissionNoPattern = /^\d{4}[BM]\d{8}$/;

if (!admissionNoPattern.test(normalizedAdmissionNo)) {
  return res.status(400).json({
    success: false,
    message: "Invalid admission number. Use YYYYB######## for B.Tech or YYYY M######## for MCA."
  });
}

    const student = await prisma.student.create({
  data: {
    admissionNo: normalizedAdmissionNo,
    fullName: fullName.trim(),
    email: normalizedEmail
  }
});

    // Return the newly created student
    return res.status(201).json({
      success: true,
      message: "Student created successfully.",
      student
    });
  } catch (error) {
    // Handle duplicate admission number or email
    if (error?.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Admission number or email already exists."
      });
    }

    console.error("Failed to create student:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create student."
    });
  }
});


app.get("/api/students", requireAdmin, async (req, res) => {
  try {
    const students = await prisma.student.findMany({
      orderBy: {
        id: "asc"
      }
    });

    return res.json({
      success: true,
      count: students.length,
      students
    });
  } catch (error) {
    console.error("Failed to fetch students:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve students."
    });
  }
});


app.get("/api/students/:id",requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);

    // Validate the ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID."
      });
    }

    // Find one student by primary key
    const student = await prisma.student.findUnique({
      where: {
        id: id
      }
    });

    // Handle a student that does not exist
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    return res.json({
      success: true,
      student
    });
  } catch (error) {
    console.error("Failed to fetch student:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve student."
    });
  }
});


 // GET all slots with venue and faculty details (excluding private faculty emails)
app.get("/api/slots", async (req, res) => {
  try {
    const slots = await prisma.slot.findMany({
      include: {
        venue: {
          select: {
            id: true,
            name: true,
            building: true,
            capacity: true,
          },
        },
        faculty: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: {
        startAt: "asc"
      }
    });

    return res.json({
      success: true,
      count: slots.length,
      slots
    });
  } catch (error) {
    console.error("Failed to fetch slots:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve slots."
    });
  }
});


 // GET one slot by ID (excluding private faculty emails)
app.get("/api/slots/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid slot ID."
      });
    }

    const slot = await prisma.slot.findUnique({
      where: { id },
      include: {
        venue: {
          select: {
            id: true,
            name: true,
            building: true,
            capacity: true,
          },
        },
        faculty: {
          select: {
            id: true,
            fullName: true,
          },
        },
      }
    });

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: "Slot not found."
      });
    }

    return res.json({
      success: true,
      slot
    });
  } catch (error) {
    console.error("Failed to fetch slot:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve slot."
    });
  }
});


app.post("/api/bookings", bookingRateLimiter, requireStudent, async (req, res) => {
  const studentId = req.student.id;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const result = await prisma.$transaction(async (tx) => {
        // 1. Verify that the student exists.
        const student = await tx.student.findUnique({
          where: { id: studentId }
        });

        if (!student) {
          return {
            status: 404,
            body: {
              success: false,
              message: "Student not found."
            }
          };
        }

        // 2. Lock all currently eligible slot rows in a
        // consistent order before checking booking capacity.
        const now = new Date();

        const slots = await tx.$queryRaw`
          SELECT "id"
          FROM "Slot"
          WHERE "isOpen" = true
            AND "startAt" > ${now}
          ORDER BY "startAt" ASC, "id" ASC
          FOR UPDATE
        `;

        // 3. Check for an existing active booking AFTER
        // acquiring the locks.
        const existingBooking = await tx.booking.findFirst({
          where: {
            studentId,
            status: "CONFIRMED"
          }
        });

        if (existingBooking) {
          return {
            status: 409,
            body: {
              success: false,
              message: "You already have an active booking."
            }
          };
        }

        // 4. Check each locked slot in chronological order.
        for (const lockedSlot of slots) {
          const slot = await tx.slot.findUnique({
            where: { id: lockedSlot.id },
            include: {
              venue: true,
              faculty: true
            }
          });

          if (!slot || !slot.isOpen || slot.startAt <= now) {
            continue;
          }

          const confirmedBookings = await tx.booking.count({
            where: {
              slotId: slot.id,
              status: "CONFIRMED"
            }
          });

          // Skip full slots and try the next earliest slot.
          if (confirmedBookings >= slot.capacity) {
            continue;
          }

          // 5. Allocate the seat while the slot locks are held.
          const booking = await tx.booking.create({
            data: {
               bookingCode: generateBookingCode(),
              studentId,
              slotId: slot.id
            },
            include: {
              student: {
                select: {
                  id: true,
                  admissionNo: true,
                  fullName: true
                }
              },
              slot: {
                include: {
                  venue: {
                    select: {
                      id: true,
                      name: true,
                      building: true,
                    },
                  },
                  faculty: {
                    select: {
                      id: true,
                      fullName: true,
                    },
                  },
                }
              }
            }
          });

          await createBookingNotifications(tx, booking);

          return {
            status: 201,
            body: {
              success: true,
              message: "Slot allocated successfully.",
              booking
            }
          };
        }

        return {
          status: 409,
          body: {
            success: false,
            message: "No available verification slots."
          }
        };
      }, {
        // Each statement gets a fresh committed-data snapshot.
        // The row locks coordinate competing booking requests.
        isolationLevel: "ReadCommitted"
      });

      return res.status(result.status).json(result.body);
    } catch (error) {
      // Retry a transaction conflict.
      if (error?.code === "P2034" && attempt < 3) {
        continue;
      }

      if (error?.code === "P2002") {
        return res.status(409).json({
          success: false,
          message:
            "A conflicting booking exists. Please try again."
        });
      }

      console.error("Booking allocation failed:", error);

      return res.status(500).json({
        success: false,
        message: "Could not allocate a slot. Please try again."
      });
    }
  }

  return res.status(503).json({
    success: false,
    message:
      "The system is busy. Please try booking again shortly."
  });
});

app.get("/api/bookings/me", requireStudent, async (req, res) => {
  try {
    const booking = await prisma.booking.findFirst({
      where: {
        studentId: req.student.id,
        status: "CONFIRMED"
      },
      include: {
        student: {
          select: {
            id: true,
            admissionNo: true,
            fullName: true,
            email: true
          }
        },
        slot: {
          include: {
            venue: {
              select: {
                id: true,
                name: true,
                building: true,
              },
            },
            faculty: {
              select: {
                id: true,
                fullName: true,
              },
            },
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "No active booking found."
      });
    }

    return res.status(200).json({
      success: true,
      booking
    });
  } catch (error) {
    console.error("Fetch student booking failed:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve booking details."
    });
  }
});

app.use("/api/admin", adminAuthRoutes);
app.use("/api/admin/venues", adminVenueRoutes);
app.use("/api/admin/faculty", adminFacultyRoutes);
app.use("/api/admin/students", adminStudentRoutes);
app.use("/api/admin/schedules", adminScheduleRoutes);
app.use("/api/admin/overview", adminOverviewRoutes);
app.use("/api/admin/bookings", adminBookingRoutes);
app.use("/api/student-auth", studentAuthRoutes);
app.use("/api/student/notifications", studentNotificationRoutes);

// Serve the React frontend.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const clientDistPath = path.resolve(__dirname, "../client/dist");

// Return JSON for unknown API routes.
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});

// Serve the React frontend.
app.use(express.static(clientDistPath));

// Handle React routes.
app.get("/{*splat}", (req, res) => {
  res.sendFile(path.join(clientDistPath, "index.html"));
});

// Start the backend server.
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
  startNotificationWorker();
});
