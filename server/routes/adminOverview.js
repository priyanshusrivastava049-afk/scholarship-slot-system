
import express from "express";
import prisma from "../lib/prisma.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = express.Router();

// Protect all analytics endpoints.
router.use(requireAdmin);

// GET /api/admin/overview
router.get("/", async (req, res) => {
  try {
    const now = new Date();

    // Fetch dashboard statistics from the database.
    const [
      totalStudents,
      confirmedBookings,
      upcomingSlots,
      availableSlots,
      allSlots,
    ] = await Promise.all([
      // Total registered students.
      prisma.student.count(),

      // All confirmed bookings.
      prisma.booking.count({
        where: {
          status: "CONFIRMED",
        },
      }),

      // All schedules starting in the future.
      prisma.slot.count({
        where: {
          startAt: {
            gt: now,
          },
        },
      }),

      // Open future schedules and their confirmed bookings.
      prisma.slot.findMany({
        where: {
          isOpen: true,
          startAt: {
            gt: now,
          },
        },
        select: {
          capacity: true,
          _count: {
            select: {
              bookings: {
                where: {
                  status: "CONFIRMED",
                },
              },
            },
          },
        },
      }),

      // All schedules for overall analytics.
      prisma.slot.findMany({
        select: {
          id: true,
          startAt: true,
          capacity: true,
          isOpen: true,
          _count: {
            select: {
              bookings: {
                where: {
                  status: "CONFIRMED",
                },
              },
            },
          },
        },
        orderBy: {
          startAt: "asc",
        },
      }),
    ]);

    // Calculate remaining capacity in open future schedules.
    const availableCapacity = availableSlots.reduce(
      (total, slot) => {
        const remaining =
          slot.capacity - slot._count.bookings;

        return total + Math.max(0, remaining);
      },
      0
    );

    // Calculate overall scheduled capacity.
    const totalScheduledCapacity = allSlots.reduce(
      (total, slot) => total + slot.capacity,
      0
    );

    // Calculate confirmed bookings across all schedules.
    const totalConfirmedBookings = allSlots.reduce(
      (total, slot) => total + slot._count.bookings,
      0
    );

    // Calculate overall utilization percentage.
    const utilizationPercentage =
      totalScheduledCapacity > 0
        ? Math.round(
            (totalConfirmedBookings / totalScheduledCapacity) * 100
          )
        : 0;

    // Prepare data for the slot utilization chart.
    const slotUtilization = {
      used: totalConfirmedBookings,
      remaining: Math.max(
        0,
        totalScheduledCapacity - totalConfirmedBookings
      ),
      percentage: utilizationPercentage,
    };

    // Categorize schedules for the status chart.
    const scheduleStatus = {
      upcomingOpen: 0,
      upcomingClosed: 0,
      past: 0,
    };

    allSlots.forEach((slot) => {
      if (slot.startAt > now) {
        if (slot.isOpen) {
          scheduleStatus.upcomingOpen += 1;
        } else {
          scheduleStatus.upcomingClosed += 1;
        }
      } else {
        scheduleStatus.past += 1;
      }
    });

    // Return all dashboard analytics.
    return res.json({
      success: true,

      overview: {
        totalStudents,
        confirmedBookings,
        upcomingSlots,
        availableCapacity,
        totalScheduledCapacity,
        totalConfirmedBookings,
        utilizationPercentage,

        slotUtilization,

        scheduleStatus: [
          {
            name: "Upcoming & Open",
            value: scheduleStatus.upcomingOpen,
          },
          {
            name: "Upcoming & Closed",
            value: scheduleStatus.upcomingClosed,
          },
          {
            name: "Past Schedules",
            value: scheduleStatus.past,
          },
        ],
      },
    });
  } catch (error) {
    console.error("Admin overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve dashboard analytics.",
    });
  }
});

export default router;
