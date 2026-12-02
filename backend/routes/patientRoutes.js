// backend/routes/patientRoutes.js

const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  savePatientProfile,
  getPatientProfile,
  createPatientCaseFromProfile,
  getCurrentPatientContext,
  getPatientDashboard,
  getPatientContextByCase,
  updatePatientProfile,
} = require("../controllers/patientController");

// ============================================================
// PATIENT PROFILE ROUTES
// ============================================================

// Create or update patient profile
router.post(
  "/profile",
  authMiddleware,
  savePatientProfile
);

// Get logged-in user's patient profile
router.get(
  "/profile",
  authMiddleware,
  getPatientProfile
);

// ============================================================
// PATIENT CASE / CONTEXT ROUTES
// ============================================================

// Create active patient case using existing profile
router.post(
  "/case",
  authMiddleware,
  createPatientCaseFromProfile
);

// Get complete current patient context
router.get(
  "/context",
  authMiddleware,
  getCurrentPatientContext
);

// Get dashboard-ready patient information
router.get(
  "/dashboard",
  authMiddleware,
  getPatientDashboard
);

// Get patient context for a specific case
router.get(
  "/case/:caseId/context",
  authMiddleware,
  getPatientContextByCase
);

// Update profile inside a specific patient case
router.put(
  "/case/:caseId/profile",
  authMiddleware,
  updatePatientProfile
);

module.exports = router;