import express from "express";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";
import { sendOtpEmail } from "../lib/email.js";
import { requireStudent } from "../middleware/requireStudent.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

const otpRequestLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many OTP requests. Please wait a few minutes and try again.",
});

const otpVerifyLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many verification attempts. Please wait a few minutes and try again.",
});

function hashOtp(otp) {
  return crypto
    .createHmac("sha256", process.env.OTP_HASH_SECRET)
    .update(otp)
    .digest("hex");
}
router.post("/request-otp", otpRequestLimiter, async (req, res) => {
  try {
    const { admissionNo, email } = req.body;

    const normalizedAdmissionNo =
      typeof admissionNo === "string"
        ? admissionNo.trim().toUpperCase()
        : "";

    const normalizedEmail =
      typeof email === "string"
        ? email.trim().toLowerCase()
        : "";

    const admissionPattern = /^\d{4}[BM]\d{8}$/;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !admissionPattern.test(normalizedAdmissionNo) ||
      !emailPattern.test(normalizedEmail) ||
      normalizedEmail.length > 254
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid admission details.",
      });
    }

    if (!process.env.OTP_HASH_SECRET) {
      throw new Error("OTP_HASH_SECRET is not configured.");
    }

    const student = await prisma.student.findFirst({
      where: {
        admissionNo: {
          equals: normalizedAdmissionNo,
          mode: "insensitive",
        },
        email: {
          equals: normalizedEmail,
          mode: "insensitive",
        },
      },
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message:
          "No student account found with these admission details. Please check your admission number and registered email, or contact the scholarship office.",
      });
    }

    const existingOtp = await prisma.studentOtp.findUnique({
      where: { studentId: student.id },
    });

    // Prevent repeated OTP requests within 60 seconds.
    if (existingOtp) {
      const elapsedMs = Date.now() - existingOtp.createdAt.getTime();
      const cooldownMs = 60 * 1000;

      if (elapsedMs < cooldownMs) {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((cooldownMs - elapsedMs) / 1000)
        );

        return res.status(200).json({
          success: true,
          cooldown: true,
          retryAfterSeconds,
          message: `A verification code was recently sent. Please wait ${retryAfterSeconds} seconds before requesting another one.`,
        });
      }
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(otp);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.studentOtp.upsert({
      where: { studentId: student.id },
      update: {
        otpHash,
        expiresAt,
        attempts: 0,
        createdAt: new Date(),
      },
      create: {
        studentId: student.id,
        otpHash,
        expiresAt,
      },
    });

    try {
      await sendOtpEmail(
        student.email.trim().toLowerCase(),
        otp,
        student.fullName
      );
    } catch (emailError) {
      await prisma.studentOtp.deleteMany({
        where: { studentId: student.id },
      });

      console.error("Student OTP email delivery failed:", emailError);

      return res.status(500).json({
        success: false,
        message: "Unable to send verification email. Please try again later.",
      });
    }

    return res.status(200).json({
      success: true,
      cooldown: false,
      retryAfterSeconds: 60,
      message:
        "Verification code sent successfully to your registered email. Please check your inbox.",
    });
  } catch (error) {
    console.error("Student OTP request error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again later.",
    });
  }
});

router.post("/verify-otp", otpVerifyLimiter, async (req, res) => {
  try {
    const { admissionNo, email, otp } = req.body;

    const normalizedAdmissionNo =
      typeof admissionNo === "string"
        ? admissionNo.trim().toUpperCase()
        : "";

    const normalizedEmail =
      typeof email === "string"
        ? email.trim().toLowerCase()
        : "";

    const normalizedOtp = typeof otp === "string" ? otp.trim() : "";

    const admissionPattern = /^\d{4}[BM]\d{8}$/;

    if (
      !admissionPattern.test(normalizedAdmissionNo) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
      !/^\d{6}$/.test(normalizedOtp)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification details.",
      });
    }

    if (!process.env.OTP_HASH_SECRET) {
      throw new Error("OTP_HASH_SECRET is not configured.");
    }

    const student = await prisma.student.findFirst({
      where: {
        admissionNo: {
          equals: normalizedAdmissionNo,
          mode: "insensitive",
        },
        email: {
          equals: normalizedEmail,
          mode: "insensitive",
        },
      },
    });

    if (!student) {
      return res.status(401).json({
        success: false,
        message:
          "Student account not found. Please check your admission number and registered email.",
      });
    }

    const otpRecord = await prisma.studentOtp.findUnique({
      where: { studentId: student.id },
    });

    if (!otpRecord) {
      return res.status(401).json({
        success: false,
        message: "No active verification code found. Please request a new OTP.",
      });
    }

    if (otpRecord.expiresAt <= new Date()) {
      await prisma.studentOtp.deleteMany({
        where: { studentId: student.id },
      });

      return res.status(401).json({
        success: false,
        message: "Your verification code has expired. Please request a new OTP.",
      });
    }

    if (otpRecord.attempts >= 5) {
      await prisma.studentOtp.deleteMany({
        where: { studentId: student.id },
      });

      return res.status(429).json({
        success: false,
        message: "Too many attempts. Please request a new OTP.",
      });
    }

    const providedHash = hashOtp(normalizedOtp);
    const storedHash = Buffer.from(otpRecord.otpHash, "hex");
    const providedBuffer = Buffer.from(providedHash, "hex");

    const isValid =
      storedHash.length === providedBuffer.length &&
      crypto.timingSafeEqual(storedHash, providedBuffer);

    if (!isValid) {
      const updatedOtp = await prisma.studentOtp.update({
        where: { studentId: student.id },
        data: {
          attempts: { increment: 1 },
        },
      });

      if (updatedOtp.attempts >= 5) {
        await prisma.studentOtp.deleteMany({
          where: { studentId: student.id },
        });

        return res.status(429).json({
          success: false,
          message:
            "You have reached the maximum number of attempts. Please request a new OTP to log in.",
        });
      }

      const remainingAttempts = 5 - updatedOtp.attempts;

      return res.status(401).json({
        success: false,
        message: `Invalid verification code. ${remainingAttempts} ${
          remainingAttempts === 1 ? "attempt" : "attempts"
        } remaining.`,
      });
    }

    const consumedOtp = await prisma.studentOtp.deleteMany({
      where: {
        studentId: student.id,
        otpHash: otpRecord.otpHash,
        expiresAt: { gt: new Date() },
        attempts: { lt: 5 },
      },
    });

    if (consumedOtp.count !== 1) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired verification code.",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const token = jwt.sign(
      { role: "student" },
      jwtSecret,
      {
        subject: String(student.id),
        expiresIn: "2h",
        algorithm: "HS256",
      }
    );

    res.cookie("studentToken", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 2 * 60 * 60 * 1000,
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Student login successful.",
      student: {
        id: student.id,
        admissionNo: student.admissionNo,
        fullName: student.fullName,
        email: student.email,
      },
    });
  } catch (error) {
    console.error("Student OTP verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again later.",
    });
  }
});

router.get("/me", requireStudent, (req, res) => {
  return res.status(200).json({
    success: true,
    student: req.student,
  });
});

router.post("/logout", (req, res) => {
  res.clearCookie("studentToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Student logged out successfully.",
  });
});

export default router;