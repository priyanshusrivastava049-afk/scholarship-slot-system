import express from "express";
import prisma from "../lib/prisma.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = express.Router();

router.use(requireAdmin);
router.get("/", async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        student: {
          select: {
            id: true,
            admissionNo: true,
            fullName: true,
          },
        },
        slot: {
          include: {
            venue: true,
            faculty: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully.",
      total: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Admin bookings fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve bookings.",
    });
  }
});
export default router;