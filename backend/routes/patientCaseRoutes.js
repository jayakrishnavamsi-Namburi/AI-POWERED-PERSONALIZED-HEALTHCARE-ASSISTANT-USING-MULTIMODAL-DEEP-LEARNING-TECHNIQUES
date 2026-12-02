const express = require("express");

const router = express.Router();

// =====================================================
// AUTH MIDDLEWARE
// =====================================================

const authMiddleware =
  require("../middleware/authMiddleware");

// =====================================================
// PATIENT CASE CONTROLLER
// =====================================================

const {
  createPatientCaseController,

  getCurrentPatientCaseController,

  getPatientCaseController,

  getCaseSummaryController,

  getUserCasesController,

  updatePatientProfileController,

  updateSymptomsController,

  saveSymptomAnalysisController,

  attachMRIAnalysisController,

  attachXrayAnalysisController,

  attachMedicalReportController,

  attachHospitalController,

  attachPrescriptionController,

  updateMedicinesController,

  updateNextStepController,

  completePatientCaseController,

  closePatientCaseController,
} = require("../controllers/patientCaseController");


// =====================================================
// CREATE NEW PATIENT CASE
// =====================================================
//
// POST /api/cases
//
// Used when the user starts a new personalized
// healthcare journey.
//

router.post(
  "/",
  authMiddleware,
  createPatientCaseController
);


// =====================================================
// GET CURRENT ACTIVE CASE
// =====================================================
//
// GET /api/cases/current
//
// Dashboard uses this endpoint to load the complete
// current healthcare journey.
//

router.get(
  "/current",
  authMiddleware,
  getCurrentPatientCaseController
);


// =====================================================
// GET ALL USER CASES
// =====================================================
//
// GET /api/cases/history
//
// Returns previous healthcare cases.
//

router.get(
  "/history",
  authMiddleware,
  getUserCasesController
);


// =====================================================
// GET CASE SUMMARY
// =====================================================
//
// GET /api/cases/:id/summary
//
// Returns a clean summary for the dashboard.
//

router.get(
  "/:id/summary",
  authMiddleware,
  getCaseSummaryController
);


// =====================================================
// GET SINGLE PATIENT CASE
// =====================================================
//
// GET /api/cases/:id
//
// Returns the complete case.
//

router.get(
  "/:id",
  authMiddleware,
  getPatientCaseController
);


// =====================================================
// UPDATE PATIENT PROFILE
// =====================================================
//
// PUT /api/cases/:id/profile
//
// Example data:
//
// {
//   "age": 45,
//   "gender": "male",
//   "medicalHistory": "...",
//   "previousSymptoms": "...",
//   "allergies": "...",
//   "currentMedicines": "..."
// }
//

router.put(
  "/:id/profile",
  authMiddleware,
  updatePatientProfileController
);


// =====================================================
// UPDATE SYMPTOMS
// =====================================================
//
// PUT /api/cases/:id/symptoms
//
// Example:
//
// {
//   "symptoms": [
//     "headache",
//     "dizziness"
//   ]
// }
//

router.put(
  "/:id/symptoms",
  authMiddleware,
  updateSymptomsController
);


// =====================================================
// SAVE SYMPTOM AI ANALYSIS
// =====================================================
//
// PUT /api/cases/:id/symptom-analysis
//

router.put(
  "/:id/symptom-analysis",
  authMiddleware,
  saveSymptomAnalysisController
);


// =====================================================
// CONNECT MRI ANALYSIS
// =====================================================
//
// PUT /api/cases/:id/mri
//
// Example:
//
// {
//   "analysisId": "MONGODB_ANALYSIS_ID"
// }
//

router.put(
  "/:id/mri",
  authMiddleware,
  attachMRIAnalysisController
);


// =====================================================
// CONNECT X-RAY ANALYSIS
// =====================================================
//
// PUT /api/cases/:id/xray
//
// Example:
//
// {
//   "analysisId": "MONGODB_ANALYSIS_ID"
// }
//

router.put(
  "/:id/xray",
  authMiddleware,
  attachXrayAnalysisController
);


// =====================================================
// CONNECT MEDICAL REPORT
// =====================================================
//
// PUT /api/cases/:id/report
//
// Example:
//
// {
//   "reportId": "MONGODB_REPORT_ID"
// }
//

router.put(
  "/:id/report",
  authMiddleware,
  attachMedicalReportController
);


// =====================================================
// CONNECT HOSPITAL
// =====================================================
//
// PUT /api/cases/:id/hospital
//
// Example:
//
// {
//   "name": "Hospital Name",
//   "address": "Hospital Address",
//   "phone": "Hospital Phone",
//   "location": {
//     "latitude": 10.123,
//     "longitude": 78.123
//   }
// }
//

router.put(
  "/:id/hospital",
  authMiddleware,
  attachHospitalController
);


// =====================================================
// CONNECT PRESCRIPTION
// =====================================================
//
// PUT /api/cases/:id/prescription
//
// Example:
//
// {
//   "prescriptionId": "MONGODB_PRESCRIPTION_ID"
// }
//

router.put(
  "/:id/prescription",
  authMiddleware,
  attachPrescriptionController
);


// =====================================================
// UPDATE MEDICINES
// =====================================================
//
// PUT /api/cases/:id/medicines
//
// Example:
//
// {
//   "medicines": [
//     {
//       "name": "Medicine A",
//       "dosage": "500 mg",
//       "frequency": "Twice daily",
//       "duration": "5 days",
//       "instructions": "After food"
//     }
//   ]
// }
//

router.put(
  "/:id/medicines",
  authMiddleware,
  updateMedicinesController
);


// =====================================================
// UPDATE WORKFLOW / NEXT STEP
// =====================================================
//
// PUT /api/cases/:id/next-step
//
// Example:
//
// {
//   "status": "imaging",
//   "nextStep": "Upload MRI"
// }
//

router.put(
  "/:id/next-step",
  authMiddleware,
  updateNextStepController
);


// =====================================================
// COMPLETE PATIENT CASE
// =====================================================
//
// PUT /api/cases/:id/complete
//

router.put(
  "/:id/complete",
  authMiddleware,
  completePatientCaseController
);


// =====================================================
// CLOSE PATIENT CASE
// =====================================================
//
// PUT /api/cases/:id/close
//
// This makes the case inactive.
//

router.put(
  "/:id/close",
  authMiddleware,
  closePatientCaseController
);


// =====================================================
// EXPORT ROUTER
// =====================================================

module.exports = router;