const Family = require("../models/Family");
const FamilyMember = require("../models/FamilyMember");
const User = require("../models/User");
const MedicalReport = require("../models/MedicalReport");
const Prescription = require("../models/Prescription");
const Analysis = require("../models/Analysis");
const Appointment = require("../models/Appointment");
const HospitalVisit = require("../models/HospitalVisit");

// ========================================================
// ENSURE DEFAULT SELF MEMBER PROFILE
// ========================================================
const ensureSelfMember = async (userId) => {
  let selfMember = await FamilyMember.findOne({
    user: userId,
    isSelf: true,
    isActive: true,
  });

  if (!selfMember) {
    const user = await User.findById(userId);
    selfMember = await FamilyMember.create({
      user: userId,
      isSelf: true,
      fullName: user ? user.name : "Primary User",
      relationship: "Self",
      gender: "prefer_not_to_say",
      bloodGroup: "Unknown",
    });

    if (user && !user.activePatientId) {
      user.activePatientId = selfMember._id;
      await user.save();
    }
  }

  return selfMember;
};

// ========================================================
// GET FAMILY & MEMBERS
// ========================================================
const getFamilyAndMembers = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await ensureSelfMember(userId);

    let family = await Family.findOne({ manager: userId });
    const members = await FamilyMember.find({
      user: userId,
      isActive: true,
    }).sort({ isSelf: -1, createdAt: 1 });

    const user = await User.findById(userId).select("activePatientId accountType");

    // Default active patient to self if not set
    let activePatientId = user?.activePatientId;
    if (!activePatientId && members.length > 0) {
      activePatientId = members[0]._id;
      await User.findByIdAndUpdate(userId, { activePatientId });
    }

    res.status(200).json({
      success: true,
      family: family || {
        name: "My Family Health Account",
        manager: userId,
      },
      members,
      activePatientId,
      accountType: user?.accountType || "individual",
    });
  } catch (error) {
    next(error);
  }
};

// ========================================================
// CREATE OR UPDATE FAMILY
// ========================================================
const saveFamily = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { name, description } = req.body;

    let family = await Family.findOne({ manager: userId });

    if (family) {
      family.name = name || family.name;
      family.description = description || family.description;
      await family.save();
    } else {
      family = await Family.create({
        name: name || "My Family Care",
        manager: userId,
        description,
      });
    }

    await User.findByIdAndUpdate(userId, { accountType: "family" });

    res.status(200).json({
      success: true,
      message: "Family account saved successfully",
      family,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================================
// ADD FAMILY MEMBER
// ========================================================
const addFamilyMember = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      fullName,
      dateOfBirth,
      gender,
      relationship,
      height,
      weight,
      bloodGroup,
      allergies,
      existingConditions,
      currentMedications,
      previousSurgeries,
      familyMedicalHistory,
      emergencyContact,
      lifestyle,
    } = req.body;

    if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Full name is required",
      });
    }

    // Get or create family record
    let family = await Family.findOne({ manager: userId });
    if (!family) {
      family = await Family.create({
        name: "My Family",
        manager: userId,
      });
      await User.findByIdAndUpdate(userId, { accountType: "family" });
    }

    const heightVal = req.body.height !== undefined ? req.body.height : req.body.heightCm;
    const weightVal = req.body.weight !== undefined ? req.body.weight : req.body.weightKg;
    const conditionsVal =
      req.body.chronicConditions !== undefined
        ? req.body.chronicConditions
        : req.body.existingConditions;

    const member = await FamilyMember.create({
      user: userId,
      family: family._id,
      isSelf: relationship === "Self",
      fullName: fullName.trim(),
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      gender: gender || "Other",
      relationship: relationship || "Other",
      height: heightVal ? Number(heightVal) : undefined,
      heightCm: heightVal ? Number(heightVal) : undefined,
      weight: weightVal ? Number(weightVal) : undefined,
      weightKg: weightVal ? Number(weightVal) : undefined,
      bloodGroup: bloodGroup || "Unknown",
      allergies: Array.isArray(allergies)
        ? allergies
        : allergies
        ? String(allergies).split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      chronicConditions: Array.isArray(conditionsVal)
        ? conditionsVal
        : conditionsVal
        ? String(conditionsVal).split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      existingConditions: Array.isArray(conditionsVal)
        ? conditionsVal
        : conditionsVal
        ? String(conditionsVal).split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      notes: req.body.notes ? String(req.body.notes).trim() : "",
      currentMedications: Array.isArray(currentMedications)
        ? currentMedications
        : currentMedications
        ? String(currentMedications).split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      previousSurgeries: Array.isArray(previousSurgeries)
        ? previousSurgeries
        : previousSurgeries
        ? String(previousSurgeries).split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      familyMedicalHistory: Array.isArray(familyMedicalHistory)
        ? familyMedicalHistory
        : familyMedicalHistory
        ? String(familyMedicalHistory).split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      emergencyContact,
      lifestyle,
    });

    res.status(201).json({
      success: true,
      message: "Family member added successfully",
      member,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================================
// UPDATE FAMILY MEMBER
// ========================================================
const updateFamilyMember = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const member = await FamilyMember.findOne({
      _id: id,
      user: userId,
      isActive: true,
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Family member profile not found",
      });
    }

    const fields = [
      "fullName",
      "dateOfBirth",
      "gender",
      "relationship",
      "height",
      "heightCm",
      "weight",
      "weightKg",
      "bloodGroup",
      "emergencyContact",
      "lifestyle",
      "notes",
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        member[field] = req.body[field];
      }
    });

    if (req.body.heightCm !== undefined) {
      member.height = Number(req.body.heightCm);
      member.heightCm = Number(req.body.heightCm);
    }
    if (req.body.weightKg !== undefined) {
      member.weight = Number(req.body.weightKg);
      member.weightKg = Number(req.body.weightKg);
    }

    const arrayFields = [
      "allergies",
      "chronicConditions",
      "existingConditions",
      "currentMedications",
      "previousSurgeries",
      "familyMedicalHistory",
    ];

    arrayFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        member[field] = Array.isArray(req.body[field])
          ? req.body[field]
          : String(req.body[field]).split(",").map((s) => s.trim()).filter(Boolean);
      }
    });

    await member.save();

    res.status(200).json({
      success: true,
      message: "Family member updated successfully",
      member,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================================
// REMOVE FAMILY MEMBER
// ========================================================
const deleteFamilyMember = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const member = await FamilyMember.findOne({
      _id: id,
      user: userId,
      isActive: true,
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Family member not found",
      });
    }

    if (member.isSelf) {
      return res.status(400).json({
        success: false,
        message: "Primary account profile ('Self') cannot be deleted.",
      });
    }

    member.isActive = false;
    await member.save();

    // If currently active, switch back to Self
    const user = await User.findById(userId);
    if (user.activePatientId && user.activePatientId.toString() === id) {
      const selfMember = await FamilyMember.findOne({
        user: userId,
        isSelf: true,
        isActive: true,
      });
      user.activePatientId = selfMember ? selfMember._id : null;
      await user.save();
    }

    res.status(200).json({
      success: true,
      message: "Family member removed successfully",
    });
  } catch (error) {
    next(error);
  }
};

// ========================================================
// SWITCH ACTIVE PATIENT PROFILE
// ========================================================
const switchProfile = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const targetId = req.params.id || req.body.patientId || req.body.id;

    if (!targetId) {
      return res.status(400).json({
        success: false,
        message: "Patient profile ID is required to switch profile",
      });
    }

    const member = await FamilyMember.findOne({
      _id: targetId,
      user: userId,
      isActive: true,
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Selected patient profile not found",
      });
    }

    await User.findByIdAndUpdate(userId, { activePatientId: member._id });

    res.status(200).json({
      success: true,
      message: `Switched active profile to ${member.fullName}`,
      activePatient: member,
      activePatientId: member._id,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================================
// FAMILY HEALTH DASHBOARD OVERVIEW
// ========================================================
const getFamilySummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await ensureSelfMember(userId);

    const members = await FamilyMember.find({
      user: userId,
      isActive: true,
    });

    const memberSummaries = await Promise.all(
      members.map(async (m) => {
        const [reportsCount, prescriptionsCount, analysesCount, upcomingAppointments] =
          await Promise.all([
            MedicalReport.countDocuments({ user: userId, patientId: m._id }),
            Prescription.countDocuments({ user: userId, patientId: m._id }),
            Analysis.countDocuments({ user: userId, patientId: m._id }),
            Appointment.find({
              user: userId,
              patientId: m._id,
              status: "upcoming",
            })
              .sort({ appointmentDate: 1 })
              .limit(2),
          ]);

        return {
          member: m,
          reportsCount,
          prescriptionsCount,
          analysesCount,
          totalRecords: reportsCount + prescriptionsCount + analysesCount,
          upcomingAppointments,
        };
      })
    );

    res.status(200).json({
      success: true,
      totalMembers: members.length,
      members: memberSummaries,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFamilyAndMembers,
  saveFamily,
  addFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
  switchProfile,
  getFamilySummary,
  ensureSelfMember,
};
