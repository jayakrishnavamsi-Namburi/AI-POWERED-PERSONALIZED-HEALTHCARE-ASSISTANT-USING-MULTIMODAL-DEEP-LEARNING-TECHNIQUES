const express =
  require("express");

const {
  generateRecommendationsController,
} = require("../controllers/recommendationController");

// IMPORTANT:
// Replace this import with the SAME authentication
// middleware used by your existing protected routes.

const authMiddleware =
  require("../middleware/authMiddleware");

const router =
  express.Router();

// ======================================================
// GENERATE PERSONALIZED RECOMMENDATIONS
// ======================================================

router.post(
  "/generate",
  authMiddleware,
  generateRecommendationsController
);

module.exports =
  router;