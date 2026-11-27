import express from "express";
import prisma from "../lib/prisma.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = express.Router();

// All schedule-management endpoints require admin authentication.
router.use(requireAdmin);

// GET /api/admin/schedules — list all schedules.
router.get("/", async (req, res) => {
  try {
    const schedules = await prisma.slot.findMany({
      orderBy: { startAt: "asc" },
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
            email: true,
          },
        },
        _count: {
          select: {
            bookings: {
              where: { status: "CONFIRMED" },
            },
          },
        },
      },
    });

    return res.json({
      success: true,
      schedules,
    });
  } catch (error) {
    console.error("List schedules error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve schedules.",
    });
  }
});
// POST /api/admin/schedules — create a new schedule.
router.post("/", async (req, res) => {
  try {
    const { startAt, endAt, capacity, venueId, facultyId } = req.body;

    // 1. Validate required fields.
    if (
      !startAt ||
      !endAt ||
      capacity === undefined ||
      venueId === undefined ||
      facultyId === undefined
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Start time, end time, capacity, venue, and faculty are required.",
      });
    }

    // 2. Validate dates.
    const start = new Date(startAt);
    const end = new Date(endAt);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid start and end times.",
      });
    }

    if (start <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "A schedule must start in the future.",
      });
    }

    // 3. Validate numeric IDs and capacity.
    if (
      !Number.isSafeInteger(capacity) ||
      capacity < 1 ||
      !Number.isSafeInteger(venueId) ||
      venueId < 1 ||
      !Number.isSafeInteger(facultyId) ||
      facultyId < 1
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Capacity, venue ID, and faculty ID must be valid positive integers.",
      });
    }

    // 4. Check that the selected venue and faculty exist.
    const [venue, faculty] = await Promise.all([
      prisma.venue.findUnique({ where: { id: venueId } }),
      prisma.faculty.findUnique({ where: { id: facultyId } }),
    ]);

    if (!venue) {
      return res.status(404).json({
        success: false,
        message: "Selected venue was not found.",
      });
    }

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: "Selected faculty member was not found.",
      });
    }

    if (capacity > venue.capacity) {
      return res.status(400).json({
        success: false,
        message: `Schedule capacity cannot exceed the venue capacity of ${venue.capacity}.`,
      });
    }

    // 5. Check for overlapping schedules at this venue or with this faculty.
    const conflict = await prisma.slot.findFirst({
      where: {
        startAt: { lt: end },
        endAt: { gt: start },
        OR: [{ venueId }, { facultyId }],
      },
      include: {
        venue: { select: { name: true } },
        faculty: { select: { fullName: true } },
      },
    });

    if (conflict) {
      let message = "This time overlaps with an existing schedule.";

      if (conflict.venueId === venueId) {
        message = `The venue "${venue.name}" already has an overlapping schedule.`;
      } else if (conflict.facultyId === facultyId) {
        message = `The faculty member "${faculty.fullName}" already has an overlapping schedule.`;
      }

      return res.status(409).json({
        success: false,
        message,
      });
    }

    // 6. Create the schedule.
    const schedule = await prisma.slot.create({
      data: {
        startAt: start,
        endAt: end,
        capacity,
        venueId,
        facultyId,
      },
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
            email: true,
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Schedule created successfully.",
      schedule,
    });
  } catch (error) {
    console.error("Create schedule error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create schedule.",
    });
  }
});

/**
 * PATCH /api/admin/schedules/:id
 * Update a schedule or close/reopen its booking availability.
 */
router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { startAt, endAt, capacity, venueId, facultyId, isOpen } = req.body;

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid schedule ID.",
    });
  }

  const allowedFields = [
    "startAt",
    "endAt",
    "capacity",
    "venueId",
    "facultyId",
    "isOpen",
  ];

  const suppliedFields = allowedFields.filter((field) =>
    Object.prototype.hasOwnProperty.call(req.body, field)
  );

  if (suppliedFields.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Provide at least one field to update.",
    });
  }

  // Validate supplied values before accessing the database.
  if (
    (startAt !== undefined && typeof startAt !== "string") ||
    (endAt !== undefined && typeof endAt !== "string")
  ) {
    return res.status(400).json({
      success: false,
      message: "Start and end times must be valid date strings.",
    });
  }

  if (
    (capacity !== undefined &&
      (!Number.isSafeInteger(capacity) || capacity < 1)) ||
    (venueId !== undefined &&
      (!Number.isSafeInteger(venueId) || venueId < 1)) ||
    (facultyId !== undefined &&
      (!Number.isSafeInteger(facultyId) || facultyId < 1)) ||
    (isOpen !== undefined && typeof isOpen !== "boolean")
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Capacity and IDs must be positive integers, and isOpen must be a boolean.",
    });
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        // Lock the schedule before checking its bookings.
        const lockedRows = await tx.$queryRaw`
          SELECT "id"
          FROM "Slot"
          WHERE "id" = ${id}
          FOR UPDATE
        `;

        if (lockedRows.length === 0) {
          return {
            status: 404,
            body: {
              success: false,
              message: "Schedule not found.",
            },
          };
        }

        const current = await tx.slot.findUnique({
          where: { id },
        });

        const confirmedBookings = await tx.booking.count({
          where: {
            slotId: id,
            status: "CONFIRMED",
          },
        });

        // Booked schedules may only have booking availability changed.
        const changesScheduleDetails = suppliedFields.some(
          (field) => field !== "isOpen"
        );

        if (confirmedBookings > 0 && changesScheduleDetails) {
          return {
            status: 409,
            body: {
              success: false,
              message:
                "This schedule has confirmed bookings. Its time, venue, faculty, and capacity cannot be changed. You may only close or reopen bookings.",
            },
          };
        }

        const newStart =
          startAt !== undefined ? new Date(startAt) : current.startAt;

        const newEnd =
          endAt !== undefined ? new Date(endAt) : current.endAt;

        if (
          Number.isNaN(newStart.getTime()) ||
          Number.isNaN(newEnd.getTime()) ||
          newEnd <= newStart
        ) {
          return {
            status: 400,
            body: {
              success: false,
              message: "Please provide valid start and end times.",
            },
          };
        }

        if (
          (startAt !== undefined || endAt !== undefined) &&
          newStart <= new Date()
        ) {
          return {
            status: 400,
            body: {
              success: false,
              message: "A schedule must start in the future.",
            },
          };
        }

        const newVenueId = venueId ?? current.venueId;
        const newFacultyId = facultyId ?? current.facultyId;
        const newCapacity = capacity ?? current.capacity;
        const newIsOpen = isOpen ?? current.isOpen;

        const [venue, faculty] = await Promise.all([
          tx.venue.findUnique({
            where: { id: newVenueId },
          }),
          tx.faculty.findUnique({
            where: { id: newFacultyId },
          }),
        ]);

        if (!venue || !faculty) {
          return {
            status: 404,
            body: {
              success: false,
              message: "Selected venue or faculty member was not found.",
            },
          };
        }

        if (newCapacity > venue.capacity) {
          return {
            status: 400,
            body: {
              success: false,
              message: `Capacity cannot exceed the venue capacity of ${venue.capacity}.`,
            },
          };
        }

        // Check conflicts when changing schedule details or reopening it.
        const changesDetails = suppliedFields.some(
          (field) => field !== "isOpen"
        );

        if (changesDetails || (isOpen === true && !current.isOpen)) {
          const conflict = await tx.slot.findFirst({
            where: {
              id: { not: id },
              startAt: { lt: newEnd },
              endAt: { gt: newStart },
              OR: [
                { venueId: newVenueId },
                { facultyId: newFacultyId },
              ],
            },
          });

          if (conflict) {
            return {
              status: 409,
              body: {
                success: false,
                message:
                  "This update conflicts with another schedule for the selected venue or faculty member.",
              },
            };
          }
        }

        const schedule = await tx.slot.update({
          where: { id },
          data: {
            ...(startAt !== undefined && { startAt: newStart }),
            ...(endAt !== undefined && { endAt: newEnd }),
            ...(capacity !== undefined && { capacity }),
            ...(venueId !== undefined && { venueId }),
            ...(facultyId !== undefined && { facultyId }),
            ...(isOpen !== undefined && { isOpen }),
          },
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
                email: true,
              },
            },
          },
        });

        return {
          status: 200,
          body: {
            success: true,
            message: "Schedule updated successfully.",
            schedule,
          },
        };
      },
      {
        isolationLevel: "ReadCommitted",
      }
    );

    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Update schedule error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not update schedule.",
    });
  }
});

export default router;
