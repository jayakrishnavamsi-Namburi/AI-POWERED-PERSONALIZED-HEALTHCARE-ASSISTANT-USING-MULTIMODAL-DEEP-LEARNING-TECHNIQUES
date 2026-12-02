const express = require("express");

const router = express.Router();

const {
  register,
  login,
  getMe,
} = require("../controllers/authController");

const authMiddleware = require(
  "../middleware/authMiddleware"
);


// ==========================================
// PUBLIC ROUTES
// ==========================================

// Register
router.post(
  "/register",
  register
);


// Login
router.post(
  "/login",
  login
);


// ==========================================
// PROTECTED ROUTES
// ==========================================

// Current user
router.get(
  "/me",
  authMiddleware,
  getMe
);


module.exports = router;