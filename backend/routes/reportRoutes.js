const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");

const {
  uploadReportController,
  analyzeReportController,
  getReportsController,
  getReportController,
  deleteReportController,
} = require("../controllers/reportController");

// ======================================================
// UPLOAD MEDICAL REPORT
// POST /api/reports/upload
// ======================================================
//
// Frontend:
// FormData -> report: file
//
// This route:
// 1. Authenticates user
// 2. Uploads file using Multer
// 3. Saves MedicalReport in MongoDB
// 4. Returns reportId
//

router.post(
  "/upload",
  authMiddleware,
  upload.single("report"),
  uploadReportController
);

// ======================================================
// ANALYZE MEDICAL REPORT
// POST /api/reports/analyze
// ======================================================
//
// Frontend sends:
//
// {
//   "reportId": "64xxxxxxxxxxxxxxxxxxxxxx"
// }
//
// This route:
// 1. Authenticates user
// 2. Finds MedicalReport
// 3. Extracts text / processes image
// 4. Sends report to Gemini
// 5. Saves Analysis in MongoDB
// 6. Returns analysis result
//

router.post(
  "/analyze",
  authMiddleware,
  analyzeReportController
);

// ======================================================
// GET ALL MEDICAL REPORTS
// GET /api/reports
// ======================================================
//
// Returns reports belonging to logged-in user
// including their saved analysis.
//

router.get(
  "/",
  authMiddleware,
  getReportsController
);

// ======================================================
// GET SINGLE MEDICAL REPORT
// GET /api/reports/:id
// ======================================================
//
// Returns one report belonging to logged-in user
// including its analysis.
//

router.get(
  "/:id",
  authMiddleware,
  getReportController
);

// ======================================================
// DELETE MEDICAL REPORT
// DELETE /api/reports/:id
// ======================================================
//
// Deletes:
// 1. MedicalReport
// 2. Related Analysis
// 3. Uploaded file
//

router.delete(
  "/:id",
  authMiddleware,
  deleteReportController
);

// ======================================================
// EXPORT ROUTER
// ======================================================

module.exports = router;