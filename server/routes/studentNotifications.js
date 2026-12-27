
import express from "express";
import prisma from "../lib/prisma.js";
import { requireStudent } from "../middleware/requireStudent.js";

const router = express.Router();

// Get notifications belonging to the logged-in student.
router.get("/", requireStudent, async (req, res) => {
  try {
   const notifications = await prisma.studentNotification.findMany({
  where: {
    studentId: req.student.id,
    scheduledAt: {
      lte: new Date(),
    },
  },
  select: {
    id: true,
    type: true,
    title: true,
    message: true,
    scheduledAt: true,
    readAt: true,
    createdAt: true,
    bookingId: true,
  },
  orderBy: {
    scheduledAt: "desc",
  },
});

    const unreadCount = notifications.filter(
      (notification) => notification.readAt === null
    ).length;

    res.json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (error) {
    console.error("Error fetching student notifications:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch notifications.",
    });
  }
});

// Mark a notification as read.
router.patch("/:id/read", requireStudent, async (req, res) => {
  try {
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const result = await prisma.studentNotification.updateMany({
      where: {
        id: notificationId,
        studentId: req.student.id,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });

    if (result.count === 0) {
      const notification = await prisma.studentNotification.findFirst({
        where: {
          id: notificationId,
          studentId: req.student.id,
        },
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: "Notification not found.",
        });
      }
    }

    res.json({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update notification.",
    });
  }
});

export default router;
