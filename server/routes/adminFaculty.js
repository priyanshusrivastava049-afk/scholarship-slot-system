
import express from "express";
import prisma from "../lib/prisma.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = express.Router();

// All faculty-management endpoints require admin authentication.
router.use(requireAdmin);

// GET /api/admin/faculty — list faculty members.
router.get("/", async (req, res) => {
  try {
    const faculty = await prisma.faculty.findMany({
      orderBy: { id: "asc" },
      include: {
        _count: {
          select: { slots: true },
        },
      },
    });

    return res.json({
      success: true,
      faculty,
    });
  } catch (error) {
    console.error("List faculty error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve faculty members.",
    });
  }
});

// POST /api/admin/faculty — add a faculty member.
router.post("/", async (req, res) => {
  try {
    const { fullName, email } = req.body;

    if (
      typeof fullName !== "string" ||
      fullName.trim().length < 2 ||
      fullName.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Faculty name must be between 2 and 100 characters.",
      });
    }

    let normalizedEmail = null;

    if (email !== undefined && email !== null && email !== "") {
      if (
        typeof email !== "string" ||
        email.trim().length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid email address or leave it empty.",
        });
      }

      normalizedEmail = email.trim().toLowerCase();
    }

    const faculty = await prisma.faculty.create({
      data: {
        fullName: fullName.trim(),
        email: normalizedEmail,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Faculty member added successfully.",
      faculty,
    });
  } catch (error) {
    if (error?.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "A faculty member with this email already exists.",
      });
    }

    console.error("Create faculty error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not add faculty member.",
    });
  }
});

// PATCH /api/admin/faculty/:id — edit faculty details.
router.patch("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid faculty ID.",
      });
    }

    const { fullName, email } = req.body;
    const data = {};

    if (fullName !== undefined) {
      if (
        typeof fullName !== "string" ||
        fullName.trim().length < 2 ||
        fullName.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Faculty name must be between 2 and 100 characters.",
        });
      }

      data.fullName = fullName.trim();
    }

    if (email !== undefined) {
      if (email === null || email === "") {
        data.email = null;
      } else if (
        typeof email !== "string" ||
        email.trim().length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid email address or leave it empty.",
        });
      } else {
        data.email = email.trim().toLowerCase();
      }
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update.",
      });
    }

    const existing = await prisma.faculty.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Faculty member not found.",
      });
    }

    const faculty = await prisma.faculty.update({
      where: { id },
      data,
    });

    return res.json({
      success: true,
      message: "Faculty member updated successfully.",
      faculty,
    });
  } catch (error) {
    if (error?.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "A faculty member with this email already exists.",
      });
    }

    console.error("Update faculty error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update faculty member.",
    });
  }
});

export default router;
