const HospitalVisit = require("../models/HospitalVisit");
const FamilyMember = require("../models/FamilyMember");

const getHospitalVisits = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { patientId } = req.query;

    const filter = { user: userId };
    if (patientId) {
      filter.patientId = patientId;
    }

    const visits = await HospitalVisit.find(filter)
      .populate("patientId", "fullName relationship")
      .sort({ visitDate: -1 });

    res.status(200).json({
      success: true,
      visits,
    });
  } catch (error) {
    next(error);
  }
};

const createHospitalVisit = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      patientId,
      hospitalName,
      hospitalAddress,
      doctorName,
      department,
      visitDate,
      visitReason,
      diagnosis,
      treatment,
      followUpDate,
      notes,
    } = req.body;

    if (!hospitalName || !hospitalName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Hospital name is required",
      });
    }

    let targetPatientId = patientId;
    if (!targetPatientId) {
      const self = await FamilyMember.findOne({ user: userId, isActive: true }).sort({ isSelf: -1 });
      targetPatientId = self ? self._id : null;
    }

    const visit = await HospitalVisit.create({
      user: userId,
      patientId: targetPatientId,
      hospitalName: hospitalName.trim(),
      hospitalAddress,
      doctorName,
      department,
      visitDate: visitDate ? new Date(visitDate) : new Date(),
      visitReason,
      diagnosis,
      treatment,
      followUpDate: followUpDate ? new Date(followUpDate) : undefined,
      notes,
    });

    res.status(201).json({
      success: true,
      message: "Hospital visit recorded successfully",
      visit,
    });
  } catch (error) {
    next(error);
  }
};

const deleteHospitalVisit = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const visit = await HospitalVisit.findOneAndDelete({ _id: id, user: userId });
    if (!visit) {
      return res.status(404).json({
        success: false,
        message: "Hospital visit record not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Hospital visit deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHospitalVisits,
  createHospitalVisit,
  deleteHospitalVisit,
};
