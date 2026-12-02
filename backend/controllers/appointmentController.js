const Appointment = require("../models/Appointment");
const FamilyMember = require("../models/FamilyMember");

const getAppointments = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { patientId } = req.query;

    const filter = { user: userId };
    if (patientId) {
      filter.patientId = patientId;
    }

    const appointments = await Appointment.find(filter)
      .populate("patientId", "fullName relationship")
      .sort({ appointmentDate: 1 });

    res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    next(error);
  }
};

const createAppointment = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      patientId,
      title,
      doctorName,
      hospitalName,
      department,
      appointmentDate,
      appointmentTime,
      notes,
    } = req.body;

    if (!title || !appointmentDate) {
      return res.status(400).json({
        success: false,
        message: "Title and appointment date are required",
      });
    }

    let targetPatientId = patientId;
    if (!targetPatientId) {
      const self = await FamilyMember.findOne({ user: userId, isActive: true }).sort({ isSelf: -1 });
      targetPatientId = self ? self._id : null;
    }

    const appointment = await Appointment.create({
      user: userId,
      patientId: targetPatientId,
      title: title.trim(),
      doctorName,
      hospitalName,
      department,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      notes,
      status: "upcoming",
    });

    res.status(201).json({
      success: true,
      message: "Appointment scheduled successfully",
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { status } = req.body;

    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, user: userId },
      { status },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Appointment status updated",
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

const deleteAppointment = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const appointment = await Appointment.findOneAndDelete({ _id: id, user: userId });
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Appointment cancelled and removed",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAppointments,
  createAppointment,
  updateAppointmentStatus,
  deleteAppointment,
};
