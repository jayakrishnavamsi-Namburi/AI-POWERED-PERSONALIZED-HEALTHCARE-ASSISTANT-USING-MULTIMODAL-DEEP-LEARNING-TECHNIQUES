// const express = require("express");

// const router = express.Router();

// const authMiddleware = require("../middleware/authMiddleware");

// const {
//   analyzePatientSymptoms,
// } = require("../controllers/symptomController");

// router.post(
//   "/analyze",
//   authMiddleware,
//   analyzePatientSymptoms
// );

// module.exports = router;


// backend/routes/symptomRoutes.js

const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  analyzePatientSymptoms,
  analyzePersonalizedSymptoms,
  getCurrentSymptomContext,
} = require("../controllers/symptomController");

// ==========================================
// STANDALONE SYMPTOM ANALYSIS
// ==========================================

router.post(
  "/analyze",
  authMiddleware,
  analyzePatientSymptoms
);

// ==========================================
// PERSONALIZED SYMPTOM ANALYSIS
// ==========================================

router.post(
  "/analyze/personalized",
  authMiddleware,
  analyzePersonalizedSymptoms
);

// ==========================================
// GET CURRENT SYMPTOM CONTEXT
// ==========================================

router.get(
  "/context",
  authMiddleware,
  getCurrentSymptomContext
);

module.exports = router;