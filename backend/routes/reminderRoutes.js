const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  createReminderController,
  getRemindersController,
  updateReminderController,
  deleteReminderController,
} = require("../controllers/reminderController");

// ==========================================
// CREATE REMINDER
// ==========================================

router.post(
  "/",
  authMiddleware,
  createReminderController
);

// ==========================================
// GET ALL REMINDERS
// ==========================================

router.get(
  "/",
  authMiddleware,
  getRemindersController
);

// ==========================================
// UPDATE REMINDER
// ==========================================

router.put(
  "/:id",
  authMiddleware,
  updateReminderController
);

// ==========================================
// DELETE REMINDER
// ==========================================

router.delete(
  "/:id",
  authMiddleware,
  deleteReminderController
);

module.exports = router;