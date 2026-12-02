const {
  createReminder,
  getReminders,
  updateReminder,
  deleteReminder,
} = require("../services/reminderService");

// ==========================================
// CREATE REMINDER
// ==========================================

const createReminderController = async (
  req,
  res,
  next
) => {
  try {
    const reminder = await createReminder(
      req.user._id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Reminder created successfully",
      reminder,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL REMINDERS
// ==========================================

const getRemindersController = async (
  req,
  res,
  next
) => {
  try {
    const reminders = await getReminders(
      req.user._id
    );

    res.status(200).json({
      success: true,
      count: reminders.length,
      reminders,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// UPDATE REMINDER
// ==========================================

const updateReminderController = async (
  req,
  res,
  next
) => {
  try {
    const reminder =
      await updateReminder(
        req.user._id,
        req.params.id,
        req.body
      );

    res.status(200).json({
      success: true,
      message: "Reminder updated successfully",
      reminder,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// DELETE REMINDER
// ==========================================

const deleteReminderController = async (
  req,
  res,
  next
) => {
  try {
    await deleteReminder(
      req.user._id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: "Reminder deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReminderController,
  getRemindersController,
  updateReminderController,
  deleteReminderController,
};