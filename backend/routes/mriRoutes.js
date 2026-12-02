const express = require("express");

const router = express.Router();

const upload = require("../middleware/uploadMiddleware");

const {
  analyzeMRIController,
  getMRIAnalysesController,
  getMRIAnalysisController,
  deleteMRIAnalysisController,
} = require("../controllers/mriController");

const authMiddleware = require("../middleware/authMiddleware");

// =====================================================
// MRI ROUTES
// =====================================================

// Upload + analyze MRI
router.post(
  "/analyze",
  authMiddleware,
  upload.single("mri"),
  analyzeMRIController
);

// Get all MRI analyses
router.get(
  "/",
  authMiddleware,
  getMRIAnalysesController
);

// Get single MRI analysis
router.get(
  "/:id",
  authMiddleware,
  getMRIAnalysisController
);

// Delete MRI analysis
router.delete(
  "/:id",
  authMiddleware,
  deleteMRIAnalysisController
);

module.exports = router;