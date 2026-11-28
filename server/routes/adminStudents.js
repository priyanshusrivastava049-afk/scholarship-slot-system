
import express from "express";
import multer from "multer";
import { parse } from "csv-parse/sync";
import prisma from "../lib/prisma.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = express.Router();

router.use(requireAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    const isCsv =
      file.mimetype === "text/csv" ||
      file.originalname.toLowerCase().endsWith(".csv");

    if (!isCsv) {
      return callback(new Error("Only CSV files are allowed."));
    }

    callback(null, true);
  },
});

const ADMISSION_PATTERN = /^\d{4}[BM]\d{8}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post(
  "/import",
  (req, res, next) => {
    upload.single("file")(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a CSV file.",
        });
      }

      const records = parse(req.file.buffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true,
      });

      if (records.length === 0) {
        return res.status(400).json({
          success: false,
          message: "The CSV file contains no student records.",
        });
      }

      if (records.length > 10000) {
        return res.status(400).json({
          success: false,
          message: "A maximum of 10,000 students can be imported at once.",
        });
      }

      const requiredColumns = ["admissionNo", "fullName"];
      const availableColumns = Object.keys(records[0]);

      const missingColumns = requiredColumns.filter(
        (column) => !availableColumns.includes(column)
      );

      if (missingColumns.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Missing required CSV columns: ${missingColumns.join(", ")}`,
        });
      }

      const studentsToCreate = [];
      const invalidRows = [];
      const seenAdmissionNumbers = new Set();
      const seenEmails = new Set();

      records.forEach((record, index) => {
        const rowNumber = index + 2;

        const admissionNo =
          typeof record.admissionNo === "string"
            ? record.admissionNo.trim().toUpperCase()
            : "";

        const fullName =
          typeof record.fullName === "string"
            ? record.fullName.trim()
            : "";

        const email =
          typeof record.email === "string"
            ? record.email.trim().toLowerCase()
            : "";

        let reason = "";

        if (!ADMISSION_PATTERN.test(admissionNo)) {
          reason = "Invalid admission number.";
        } else if (fullName.length < 2 || fullName.length > 100) {
          reason = "Name must be between 2 and 100 characters.";
       } else if (!email) {
  reason = "Email address is required.";
} else if (
  email.length > 254 ||
  !EMAIL_PATTERN.test(email)
) {
  reason = "Invalid email address.";
} else if (seenAdmissionNumbers.has(admissionNo)) {
          reason = "Duplicate admission number in CSV.";
        } else if (email && seenEmails.has(email)) {
          reason = "Duplicate email address in CSV.";
        }

        if (reason) {
          invalidRows.push({ row: rowNumber, reason });
          return;
        }

        seenAdmissionNumbers.add(admissionNo);

        if (email) {
          seenEmails.add(email);
        }

        studentsToCreate.push({
  admissionNo,
  fullName,
  email,
});
      });

      
// Check for records that already exist in the database.
const existingStudents = await prisma.student.findMany({
  where: {
    OR: [
      {
        admissionNo: {
          in: studentsToCreate.map((student) => student.admissionNo),
        },
      },
      {
        email: {
          in: studentsToCreate
            .map((student) => student.email)
            .filter(Boolean),
        },
      },
    ],
  },
  select: {
    admissionNo: true,
    email: true,
  },
});

const existingAdmissionNumbers = new Set(
  existingStudents.map((student) => student.admissionNo)
);

const existingEmails = new Set(
  existingStudents
    .map((student) => student.email?.toLowerCase())
    .filter(Boolean)
);

const newStudents = studentsToCreate.filter((student) => {
  if (
    existingAdmissionNumbers.has(student.admissionNo) ||
    (student.email && existingEmails.has(student.email))
  ) {
    return false;
  }

  return true;
});

// Insert records in batches of 500.
let importedCount = 0;

for (let i = 0; i < newStudents.length; i += 500) {
  const batch = newStudents.slice(i, i + 500);

  const result = await prisma.student.createMany({
    data: batch,
    skipDuplicates: true,
  });

  importedCount += result.count;
}

const duplicateCount = studentsToCreate.length - importedCount;

return res.status(200).json({
  success: true,
  message: "Student import completed.",
  totalRows: records.length,
  imported: importedCount,
  duplicates: duplicateCount,
  invalid: invalidRows.length,
  invalidRows,
});

    } catch (error) {
      console.error("CSV import error:", error);

      return res.status(400).json({
        success: false,
        message: "Could not read the CSV file. Check its format.",
      });
    }
  }
);

export default router;
