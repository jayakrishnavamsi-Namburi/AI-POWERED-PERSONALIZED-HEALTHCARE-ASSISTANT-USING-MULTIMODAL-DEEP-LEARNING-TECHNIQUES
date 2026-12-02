const {
  createPatientCase,
  getCurrentPatientCase,
  getPatientCaseById,
  getUserCases,
  updatePatientProfile,
  updateSymptoms,
  saveSymptomAnalysis,
  attachMRIAnalysis,
  attachXrayAnalysis,
  attachMedicalReport,
  attachPrescription,
  attachHospital,
  updateMedicines,
  completePatientCase,
  updateNextStep,
  getCaseSummary,
  closePatientCase,
} = require("../services/patientCaseService");


// =====================================================
// CREATE PATIENT CASE
// =====================================================

const createPatientCaseController = async (
  req,
  res,
  next
) => {
  try {
    const userId = req.user._id;

    const patientCase =
      await createPatientCase(
        userId,
        req.body
      );

    return res.status(201).json({
      success: true,
      message:
        "Patient healthcare case created successfully.",
      case: patientCase,
    });
  } catch (error) {
    console.error(
      "Create patient case error:",
      error
    );

    next(error);
  }
};


// =====================================================
// GET CURRENT ACTIVE CASE
// =====================================================

const getCurrentPatientCaseController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const patientCase =
        await getCurrentPatientCase(
          userId
        );

      if (!patientCase) {
        return res.status(404).json({
          success: false,
          message:
            "No active patient case found.",
        });
      }

      return res.status(200).json({
        success: true,
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Get current patient case error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// GET CASE BY ID
// =====================================================

const getPatientCaseController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const patientCase =
        await getPatientCaseById(
          id,
          userId
        );

      return res.status(200).json({
        success: true,
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Get patient case error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// GET CASE SUMMARY
// =====================================================

const getCaseSummaryController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const summary =
        await getCaseSummary(
          id,
          userId
        );

      return res.status(200).json({
        success: true,
        summary,
      });
    } catch (error) {
      console.error(
        "Get case summary error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// GET ALL USER CASES
// =====================================================

const getUserCasesController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const cases =
        await getUserCases(
          userId
        );

      return res.status(200).json({
        success: true,
        count: cases.length,
        cases,
      });
    } catch (error) {
      console.error(
        "Get user cases error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// UPDATE PATIENT PROFILE
// =====================================================

const updatePatientProfileController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const patientCase =
        await updatePatientProfile(
          id,
          userId,
          req.body
        );

      return res.status(200).json({
        success: true,
        message:
          "Patient profile updated successfully.",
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


// =====================================================
// UPDATE SYMPTOMS
// =====================================================

const updateSymptomsController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const {
        symptoms,
        symptomAnalysis,
      } = req.body;

      if (!Array.isArray(symptoms)) {
        return res.status(400).json({
          success: false,
          message:
            "Symptoms must be provided as an array.",
        });
      }

      const patientCase =
        await updateSymptoms(
          id,
          userId,
          symptoms,
          symptomAnalysis || null
        );

      return res.status(200).json({
        success: true,
        message:
          "Symptoms added to patient case successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Update symptoms error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// SAVE SYMPTOM ANALYSIS
// =====================================================

const saveSymptomAnalysisController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const { analysis } = req.body;

      if (!analysis) {
        return res.status(400).json({
          success: false,
          message:
            "Symptom analysis is required.",
        });
      }

      const patientCase =
        await saveSymptomAnalysis(
          id,
          userId,
          analysis
        );

      return res.status(200).json({
        success: true,
        message:
          "Symptom analysis saved successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Save symptom analysis error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// ATTACH MRI ANALYSIS
// =====================================================

const attachMRIAnalysisController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const {
        analysisId,
      } = req.body;

      if (!analysisId) {
        return res.status(400).json({
          success: false,
          message:
            "MRI analysis ID is required.",
        });
      }

      const patientCase =
        await attachMRIAnalysis(
          id,
          userId,
          analysisId
        );

      return res.status(200).json({
        success: true,
        message:
          "MRI analysis connected to patient case successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Attach MRI analysis error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// ATTACH X-RAY ANALYSIS
// =====================================================

const attachXrayAnalysisController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const {
        analysisId,
      } = req.body;

      if (!analysisId) {
        return res.status(400).json({
          success: false,
          message:
            "X-Ray analysis ID is required.",
        });
      }

      const patientCase =
        await attachXrayAnalysis(
          id,
          userId,
          analysisId
        );

      return res.status(200).json({
        success: true,
        message:
          "X-Ray analysis connected to patient case successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Attach X-Ray analysis error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// ATTACH MEDICAL REPORT
// =====================================================

const attachMedicalReportController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const {
        reportId,
      } = req.body;

      if (!reportId) {
        return res.status(400).json({
          success: false,
          message:
            "Medical report ID is required.",
        });
      }

      const patientCase =
        await attachMedicalReport(
          id,
          userId,
          reportId
        );

      return res.status(200).json({
        success: true,
        message:
          "Medical report connected to patient case successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Attach medical report error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// ATTACH HOSPITAL
// =====================================================

const attachHospitalController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const hospitalData =
        req.body;

      if (
        !hospitalData ||
        !hospitalData.name
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Hospital information is required.",
        });
      }

      const patientCase =
        await attachHospital(
          id,
          userId,
          hospitalData
        );

      return res.status(200).json({
        success: true,
        message:
          "Hospital connected to patient case successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Attach hospital error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// ATTACH PRESCRIPTION
// =====================================================

const attachPrescriptionController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const {
        prescriptionId,
      } = req.body;

      if (!prescriptionId) {
        return res.status(400).json({
          success: false,
          message:
            "Prescription ID is required.",
        });
      }

      const patientCase =
        await attachPrescription(
          id,
          userId,
          prescriptionId
        );

      return res.status(200).json({
        success: true,
        message:
          "Prescription connected to patient case successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Attach prescription error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// UPDATE MEDICINES
// =====================================================

const updateMedicinesController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const {
        medicines,
      } = req.body;

      if (!Array.isArray(medicines)) {
        return res.status(400).json({
          success: false,
          message:
            "Medicines must be provided as an array.",
        });
      }

      const patientCase =
        await updateMedicines(
          id,
          userId,
          medicines
        );

      return res.status(200).json({
        success: true,
        message:
          "Medicines updated successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Update medicines error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// UPDATE NEXT STEP
// =====================================================

const updateNextStepController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const {
        status,
        nextStep,
      } = req.body;

      const patientCase =
        await updateNextStep(
          id,
          userId,
          status,
          nextStep
        );

      return res.status(200).json({
        success: true,
        message:
          "Patient case workflow updated successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Update next step error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// COMPLETE CASE
// =====================================================

const completePatientCaseController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const patientCase =
        await completePatientCase(
          id,
          userId
        );

      return res.status(200).json({
        success: true,
        message:
          "Patient healthcare case completed successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Complete patient case error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// CLOSE CASE
// =====================================================

const closePatientCaseController =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const { id } = req.params;

      const patientCase =
        await closePatientCase(
          id,
          userId
        );

      return res.status(200).json({
        success: true,
        message:
          "Patient healthcare case closed successfully.",
        case: patientCase,
      });
    } catch (error) {
      console.error(
        "Close patient case error:",
        error
      );

      next(error);
    }
  };


// =====================================================
// EXPORT
// =====================================================

module.exports = {
  createPatientCaseController,

  getCurrentPatientCaseController,

  getPatientCaseController,

  getCaseSummaryController,

  getUserCasesController,

  updatePatientProfileController,

  updateSymptomsController,

  saveSymptomAnalysisController,

  attachMRIAnalysisController,

  attachXrayAnalysisController,

  attachMedicalReportController,

  attachHospitalController,

  attachPrescriptionController,

  updateMedicinesController,

  updateNextStepController,

  completePatientCaseController,

  closePatientCaseController,
};