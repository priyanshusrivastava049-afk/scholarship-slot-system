import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";

export async function requireStudent(req, res, next) {
  try {
    const token = req.cookies?.studentToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const payload = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] });

    if (
      typeof payload === "string" ||
      payload.role !== "student" ||
      typeof payload.sub !== "string" ||
      !/^[1-9]\d*$/.test(payload.sub)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const studentId = Number(payload.sub);

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        admissionNo: true,
        fullName: true,
        email: true,
      },
    });

    if (!student) {
      return res.status(401).json({
        success: false,
        message: "Student account not found.",
      });
    }

    req.student = student;

    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
    }

    console.error("Student authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed.",
    });
  }
}