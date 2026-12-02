// backend/controllers/patientController.js

const PatientProfile = require("../models/PatientProfile");

const {
  getOrCreateActiveCase,
  updateProfileContext,
  getPatientContext,
  getDashboardContext,
} = require("../services/patientContextService");

// ============================================================
// CREATE / UPDATE PATIENT PROFILE
// ============================================================

const savePatientProfile = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const {
      age,
      gender,
      medicalHistory,
      previousSymptoms,
      allergies,
      currentMedicines,
    } = req.body;

    // --------------------------------------------------------
    // Basic validation
    // --------------------------------------------------------

    if (
      age !== undefined &&
      age !== null &&
      age !== "" &&
      (isNaN(Number(age)) || Number(age) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid age.",
      });
    }

    // --------------------------------------------------------
    // Find existing profile
    // --------------------------------------------------------

    let profile = await PatientProfile.findOne({
      user: userId,
    });

    // --------------------------------------------------------
    // Prepare profile data
    // --------------------------------------------------------

    const profileData = {
      user: userId,

      age:
        age !== undefined &&
        age !== null &&
        age !== ""
          ? Number(age)
          : undefined,

      gender: gender || undefined,

      medicalHistory:
        medicalHistory || "",

      previousSymptoms:
        Array.isArray(previousSymptoms)
          ? previousSymptoms
          : previousSymptoms
          ? String(previousSymptoms)
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
          : [],

      allergies:
        Array.isArray(allergies)
          ? allergies
          : allergies
          ? String(allergies)
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
          : [],

      currentMedicines:
        Array.isArray(currentMedicines)
          ? currentMedicines
          : currentMedicines
          ? String(currentMedicines)
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
          : [],
    };

    // --------------------------------------------------------
    // Create or update PatientProfile
    // --------------------------------------------------------

    if (profile) {
      Object.keys(profileData).forEach((key) => {
        if (
          profileData[key] !== undefined
        ) {
          profile[key] = profileData[key];
        }
      });

      await profile.save();
    } else {
      profile = await PatientProfile.create(
        profileData
      );
    }

    // --------------------------------------------------------
    // CONNECT PROFILE TO ACTIVE PATIENT CASE
    // --------------------------------------------------------

    const patientCase =
      await updateProfileContext(
        userId,
        profileData
      );

    // --------------------------------------------------------
    // Response
    // --------------------------------------------------------

    return res.status(200).json({
      success: true,
      message:
        "Patient profile saved successfully.",
      profile,
      case: patientCase,
    });
  } catch (error) {
    console.error(
      "Save patient profile error:",
      error
    );

    next(error);
  }
};

// ============================================================
// GET PATIENT PROFILE
// ============================================================

const getPatientProfile = async (
  req,
  res,
  next
) => {
  try {
    const userId = req.user._id;

    const profile =
      await PatientProfile.findOne({
        user: userId,
      });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message:
          "Patient profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    console.error(
      "Get patient profile error:",
      error
    );

    next(error);
  }
};

// ============================================================
// CREATE INITIAL PATIENT CASE
// ============================================================

const createPatientCaseFromProfile =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const profile =
        await PatientProfile.findOne({
          user: userId,
        });

      const profileData = profile
        ? {
            age: profile.age,
            gender: profile.gender,
            medicalHistory:
              profile.medicalHistory,
            previousSymptoms:
              profile.previousSymptoms,
            allergies:
              profile.allergies,
            currentMedicines:
              profile.currentMedicines,
          }
        : req.body;

      const patientCase =
        await getOrCreateActiveCase(
          userId,
          profileData
        );

      return res.status(200).json({
        success: true,
        message:
          "Patient case created successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Create patient case from profile error:",
        error
      );

      next(error);
    }
  };

// ============================================================
// GET CURRENT PATIENT CONTEXT
// ============================================================

const getCurrentPatientContext =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const context =
        await getPatientContext(userId);

      if (!context) {
        return res.status(404).json({
          success: false,
          message:
            "No active patient case found.",
        });
      }

      return res.status(200).json({
        success: true,
        context,
      });
    } catch (error) {
      console.error(
        "Get patient context error:",
        error
      );

      next(error);
    }
  };

// ============================================================
// GET DASHBOARD CONTEXT
// ============================================================

const getPatientDashboard =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { caseId } = req.query;

      const dashboard =
        await getDashboardContext(
          userId,
          caseId || null
        );

      if (!dashboard) {
        return res.status(404).json({
          success: false,
          message:
            "No patient case found.",
        });
      }

      return res.status(200).json({
        success: true,
        dashboard,
      });
    } catch (error) {
      console.error(
        "Get patient dashboard error:",
        error
      );

      next(error);
    }
  };

// ============================================================
// GET FULL PATIENT CONTEXT BY CASE ID
// ============================================================

const getPatientContextByCase =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { caseId } = req.params;

      const context =
        await getPatientContext(
          userId,
          caseId
        );

      if (!context) {
        return res.status(404).json({
          success: false,
          message:
            "Patient case not found.",
        });
      }

      return res.status(200).json({
        success: true,
        context,
      });
    } catch (error) {
      console.error(
        "Get patient context by case error:",
        error
      );

      next(error);
    }
  };

// ============================================================
// UPDATE PROFILE USING CASE
// ============================================================

const updatePatientProfile =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { caseId } = req.params;

      const patientCase =
        await updateProfileContext(
          userId,
          req.body,
          caseId
        );

      return res.status(200).json({
        success: true,
        message:
          "Patient profile and case updated successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Update patient profile error:",
        error
      );

      next(error);
    }
  };

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  savePatientProfile,
  getPatientProfile,
  createPatientCaseFromProfile,
  getCurrentPatientContext,
  getPatientDashboard,
  getPatientContextByCase,
  updatePatientProfile,
};