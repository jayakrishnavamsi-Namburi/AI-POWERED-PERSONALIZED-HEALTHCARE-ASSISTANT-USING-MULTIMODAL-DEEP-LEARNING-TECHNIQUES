const Reminder = require("../models/Reminder");

// ==========================================
// CREATE REMINDER
// ==========================================

const createReminder = async (
  userId,
  data
) => {
  const reminder =
    await Reminder.create({
      user: userId,
      medicineName: data.medicineName,
      dosage: data.dosage,
      reminderTime: data.reminderTime,
      startDate: data.startDate,
      endDate: data.endDate,
      frequency: data.frequency,
      instructions: data.instructions,
    });

  return reminder;
};

// ==========================================
// GET REMINDERS
// ==========================================

const getReminders = async (userId) => {
  return await Reminder.find({
    user: userId,
  }).sort({
    reminderTime: 1,
  });
};

// ==========================================
// UPDATE REMINDER
// ==========================================

const updateReminder = async (
  userId,
  reminderId,
  data
) => {
  const reminder =
    await Reminder.findOneAndUpdate(
      {
        _id: reminderId,
        user: userId,
      },
      data,
      {
        new: true,
        runValidators: true,
      }
    );

  if (!reminder) {
    throw new Error(
      "Reminder not found"
    );
  }

  return reminder;
};

// ==========================================
// DELETE REMINDER
// ==========================================

const deleteReminder = async (
  userId,
  reminderId
) => {
  const reminder =
    await Reminder.findOneAndDelete({
      _id: reminderId,
      user: userId,
    });

  if (!reminder) {
    throw new Error(
      "Reminder not found"
    );
  }

  return reminder;
};

module.exports = {
  createReminder,
  getReminders,
  updateReminder,
  deleteReminder,
};