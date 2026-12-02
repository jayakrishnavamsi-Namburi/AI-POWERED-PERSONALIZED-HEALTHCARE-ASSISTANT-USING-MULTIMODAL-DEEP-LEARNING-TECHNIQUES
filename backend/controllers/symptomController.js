// const {
//   processSymptoms,
// } = require("../services/symptomService");

// // ==========================================
// // ANALYZE PATIENT SYMPTOMS
// // ==========================================

// const analyzePatientSymptoms = async (req, res, next) => {
//   try {
//     const {
//       symptoms,
//       age,
//       gender,
//       existingConditions,
//       allergies,
//     } = req.body;

//     // Validate symptoms
//     if (
//       !symptoms ||
//       typeof symptoms !== "string" ||
//       symptoms.trim().length === 0
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Symptoms are required",
//       });
//     }

//     // Patient information
//     const patientInfo = {
//       age: age || null,
//       gender: gender || null,
//       existingConditions:
//         existingConditions || [],
//       allergies:
//         allergies || [],
//     };

//     // Process symptoms through service
//     const result = await processSymptoms(
//       symptoms,
//       patientInfo
//     );

//     return res.status(200).json(result);
//   } catch (error) {
//     next(error);
//   }
// };

// module.exports = {
//   analyzePatientSymptoms,
// };



// backend/controllers/symptomController.js

const {
  processSymptoms,
} = require("../services/symptomService");

const {
  processSymptomResult,
  buildSymptomAnalysisContext,
  getSymptomPatientContext,
} = require("../services/symptomContextService");

// ==========================================
// ANALYZE PATIENT SYMPTOMS
// ==========================================

const analyzePatientSymptoms = async (
  req,
  res,
  next
) => {
  try {
    const {
      symptoms,
      age,
      gender,
      existingConditions,
      allergies,
      caseId,
    } = req.body;

    // ==========================================
    // VALIDATE SYMPTOMS
    // ==========================================

    if (
      !symptoms ||
      typeof symptoms !== "string" ||
      symptoms.trim().length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Symptoms are required",
      });
    }

    // ==========================================
    // PATIENT INFORMATION
    // ==========================================

    const patientInfo = {
      age: age || null,

      gender: gender || null,

      existingConditions:
        existingConditions || [],

      allergies:
        allergies || [],
    };

    // ==========================================
    // EXISTING SYMPTOM AI
    // ==========================================
    // IMPORTANT:
    // We keep your existing symptomService exactly
    // as it is. This preserves your current Gemini
    // functionality.
    // ==========================================

    const result = await processSymptoms(
      symptoms.trim(),
      patientInfo
    );

    // ==========================================
    // STANDALONE MODE
    // ==========================================
    // If there is no caseId, return the existing
    // symptom result without forcing it into a case.
    // ==========================================

    if (!caseId) {
      return res.status(200).json({
        ...result,

        mode: "standalone",

        disclaimer:
          result.disclaimer ||
          "AI-assisted educational information only. This is not a clinical diagnosis or a substitute for advice from a qualified healthcare professional.",
      });
    }

    // ==========================================
    // PERSONALIZED CASE MODE
    // ==========================================

    const connectedResult =
      await processSymptomResult(
        req.user._id,
        symptoms,
        result,
        caseId
      );

    // ==========================================
    // RESPONSE
    // ==========================================

    return res.status(200).json({
      ...result,

      mode: "personalized",

      caseId:
        connectedResult.patientCase._id,

      case:
        connectedResult.patientCase,

      symptoms:
        connectedResult.symptoms,

      nextStep:
        connectedResult.nextStep,

      disclaimer:
        result.disclaimer ||
        "AI-assisted educational information only. This is not a clinical diagnosis or a substitute for advice from a qualified healthcare professional.",
    });
  } catch (error) {
    console.error(
      "Analyze patient symptoms error:",
      error
    );

    next(error);
  }
};

// ==========================================
// ANALYZE SYMPTOMS USING PATIENT CASE CONTEXT
// ==========================================
// This endpoint is for the personalized journey.
// It automatically reads the patient's existing
// profile/history from PatientCase.
// ==========================================

const analyzePersonalizedSymptoms = async (
  req,
  res,
  next
) => {
  try {
    const userId = req.user._id;

    const {
      symptoms,
      caseId,
    } = req.body;

    // ==========================================
    // VALIDATE
    // ==========================================

    if (
      !symptoms ||
      typeof symptoms !== "string" ||
      symptoms.trim().length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Symptoms are required",
      });
    }

    if (!caseId) {
      return res.status(400).json({
        success: false,
        message:
          "Case ID is required for personalized symptom analysis.",
      });
    }

    // ==========================================
    // GET EXISTING PATIENT CONTEXT
    // ==========================================

    const patientContext =
      await getSymptomPatientContext(
        userId,
        caseId
      );

    if (!patientContext) {
      return res.status(404).json({
        success: false,
        message:
          "Patient case not found.",
      });
    }

    // ==========================================
    // BUILD PERSONALIZED CONTEXT
    // ==========================================

    const analysisContext =
      await buildSymptomAnalysisContext(
        userId,
        symptoms,
        caseId
      );

    // ==========================================
    // PATIENT INFORMATION FOR EXISTING AI
    // ==========================================

    const patientInfo = {
      age:
        analysisContext.patient.age,

      gender:
        analysisContext.patient.gender,

      existingConditions:
        analysisContext.patient
          .medicalHistory || "",

      allergies:
        analysisContext.patient
          .allergies || [],
    };

    // ==========================================
    // EXISTING SYMPTOM AI
    // ==========================================

    const result = await processSymptoms(
      symptoms.trim(),
      patientInfo
    );

    // ==========================================
    // CONNECT RESULT TO PATIENT CASE
    // ==========================================

    const connectedResult =
      await processSymptomResult(
        userId,
        symptoms,
        result,
        caseId
      );

    // ==========================================
    // RESPONSE
    // ==========================================

    return res.status(200).json({
      success: true,

      mode: "personalized",

      caseId:
        connectedResult.patientCase._id,

      symptoms:
        connectedResult.symptoms,

      analysis:
        connectedResult.analysis,

      patientContext: {
        age:
          analysisContext.patient.age,

        gender:
          analysisContext.patient.gender,

        medicalHistory:
          analysisContext.patient
            .medicalHistory,

        previousSymptoms:
          analysisContext.patient
            .previousSymptoms,

        allergies:
          analysisContext.patient
            .allergies,
      },

      existingImaging: {
        xray:
          analysisContext.existingImaging
            .xray,

        mri:
          analysisContext.existingImaging
            .mri,
      },

      nextStep:
        connectedResult.nextStep,

      case:
        connectedResult.patientCase,

      disclaimer:
        "AI-assisted educational information only. This is not a clinical diagnosis or a substitute for advice from a qualified healthcare professional.",
    });
  } catch (error) {
    console.error(
      "Personalized symptom analysis error:",
      error
    );

    next(error);
  }
};

// ==========================================
// GET CURRENT SYMPTOM JOURNEY
// ==========================================

const getCurrentSymptomContext =
  async (req, res, next) => {
    try {
      const userId = req.user._id;

      const {
        caseId,
      } = req.query;

      const context =
        await getSymptomPatientContext(
          userId,
          caseId || null
        );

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
        "Get symptom context error:",
        error
      );

      next(error);
    }
  };

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  analyzePatientSymptoms,
  analyzePersonalizedSymptoms,
  getCurrentSymptomContext,
};