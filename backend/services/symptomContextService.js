// backend/services/symptomContextService.js

const {
  updateSymptomsContext,
  saveSymptomAnalysisContext,
  getPatientContext,
} = require("./patientContextService");

// ============================================================
// SAVE SYMPTOMS INTO PATIENT CASE
// ============================================================

const connectSymptomsToCase = async (
  userId,
  symptoms,
  caseId = null
) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  if (!symptoms) {
    throw new Error("Symptoms are required.");
  }

  const patientCase = await updateSymptomsContext(
    userId,
    symptoms,
    null,
    caseId
  );

  return patientCase;
};

// ============================================================
// SAVE SYMPTOM ANALYSIS INTO PATIENT CASE
// ============================================================

const connectSymptomAnalysisToCase = async (
  userId,
  analysis,
  caseId = null
) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  if (!analysis) {
    throw new Error("Symptom analysis is required.");
  }

  const patientCase =
    await saveSymptomAnalysisContext(
      userId,
      analysis,
      caseId
    );

  return patientCase;
};

// ============================================================
// SAVE SYMPTOMS + ANALYSIS TOGETHER
// ============================================================

const connectCompleteSymptomResult = async (
  userId,
  symptoms,
  analysis,
  caseId = null
) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  if (!symptoms) {
    throw new Error("Symptoms are required.");
  }

  const patientCase =
    await updateSymptomsContext(
      userId,
      symptoms,
      analysis || null,
      caseId
    );

  return patientCase;
};

// ============================================================
// GET PATIENT CONTEXT FOR SYMPTOM ANALYSIS
// ============================================================

const getSymptomPatientContext = async (
  userId,
  caseId = null
) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const context = await getPatientContext(
    userId,
    caseId
  );

  if (!context) {
    return null;
  }

  return {
    caseId: context._id,

    patient: {
      age:
        context.patientSnapshot?.age ?? null,

      gender:
        context.patientSnapshot?.gender ?? null,

      medicalHistory:
        context.patientSnapshot
          ?.medicalHistory || "",

      previousSymptoms:
        context.patientSnapshot
          ?.previousSymptoms || [],

      allergies:
        context.patientSnapshot
          ?.allergies || [],

      currentMedicines:
        context.patientSnapshot
          ?.currentMedicines || [],
    },

    currentSymptoms:
      context.symptoms || [],

    previousSymptomAnalysis:
      context.symptomAnalysis || null,

    xray: context.xrayAnalysis
      ? {
          prediction:
            context.xrayAnalysis.prediction || "",

          confidence:
            context.xrayAnalysis.confidence ?? null,

          findings:
            context.xrayAnalysis.findings || [],

          summary:
            context.xrayAnalysis.summary || "",

          explanation:
            context.xrayAnalysis.explanation || "",
        }
      : null,

    mri: context.mriAnalysis
      ? {
          prediction:
            context.mriAnalysis.prediction || "",

          confidence:
            context.mriAnalysis.confidence ?? null,

          findings:
            context.mriAnalysis.findings || [],

          summary:
            context.mriAnalysis.summary || "",

          explanation:
            context.mriAnalysis.explanation || "",
        }
      : null,

    medicalReports:
      context.medicalReports || [],

    prescription: context.prescription
      ? {
          doctorName:
            context.prescription.doctorName ||
            "",

          hospitalName:
            context.prescription.hospitalName ||
            "",

          prescriptionText:
            context.prescription.prescriptionText ||
            "",

          medicines:
            context.prescription.medicines ||
            [],
        }
      : null,

    medicines:
      context.medicines || [],

    selectedHospital:
      context.selectedHospital || null,

    recommendations:
      context.recommendations || [],

    nextStep:
      context.nextStep || "",

    caseStatus:
      context.status || "profile",
  };
};

// ============================================================
// NORMALIZE SYMPTOMS
// ============================================================

const normalizeSymptoms = (symptoms) => {
  if (!symptoms) {
    return [];
  }

  if (Array.isArray(symptoms)) {
    return symptoms
      .map((symptom) =>
        String(symptom).trim()
      )
      .filter(Boolean);
  }

  if (typeof symptoms === "string") {
    return symptoms
      .split(",")
      .map((symptom) =>
        symptom.trim()
      )
      .filter(Boolean);
  }

  return [];
};

// ============================================================
// BUILD SYMPTOM REQUEST CONTEXT
// ============================================================
// This prepares patient information that can be supplied to
// the existing symptom AI/Gemini service.
//
// The existing standalone symptom analysis can still be used
// without this function.
// ============================================================

const buildSymptomAnalysisContext =
  async (
    userId,
    symptoms,
    caseId = null
  ) => {
    const patientContext =
      await getSymptomPatientContext(
        userId,
        caseId
      );

    const normalizedSymptoms =
      normalizeSymptoms(symptoms);

    return {
      patient: patientContext?.patient || {
        age: null,
        gender: null,
        medicalHistory: "",
        previousSymptoms: [],
        allergies: [],
        currentMedicines: [],
      },

      currentSymptoms:
        normalizedSymptoms,

      previousSymptoms:
        patientContext
          ?.patient
          ?.previousSymptoms || [],

      previousSymptomAnalysis:
        patientContext
          ?.previousSymptomAnalysis || null,

      existingImaging: {
        xray:
          patientContext?.xray || null,

        mri:
          patientContext?.mri || null,
      },

      existingMedicalReports:
        patientContext
          ?.medicalReports || [],

      existingPrescription:
        patientContext
          ?.prescription || null,

      currentMedicines:
        patientContext
          ?.medicines || [],

      disclaimer:
        "AI-assisted educational information only. This is not a clinical diagnosis or a substitute for evaluation by a qualified healthcare professional.",
    };
  };

// ============================================================
// DETERMINE JOURNEY NEXT STEP
// ============================================================
// This does NOT diagnose the patient.
// It only decides what application module can be shown next.
// ============================================================

const getSymptomNextStep = (
  analysis
) => {
  if (!analysis) {
    return {
      status: "imaging",

      nextStep:
        "Review the symptom information and consider appropriate medical evaluation.",
    };
  }

  const text = JSON.stringify(
    analysis
  ).toLowerCase();

  // ----------------------------------------------------------
  // Urgent language detected in AI response
  // ----------------------------------------------------------

  if (
    text.includes("emergency") ||
    text.includes("urgent") ||
    text.includes("immediately") ||
    text.includes("seek emergency")
  ) {
    return {
      status: "hospital",

      nextStep:
        "The AI response indicates that prompt professional medical evaluation may be appropriate. Consider contacting an appropriate healthcare professional or emergency service when necessary.",
    };
  }

  // ----------------------------------------------------------
  // Imaging mentioned
  // ----------------------------------------------------------

  if (
    text.includes("mri") ||
    text.includes("magnetic resonance")
  ) {
    return {
      status: "imaging",

      nextStep:
        "The symptom analysis mentions MRI as a possible area for further professional evaluation. Upload an MRI only when appropriate and available.",
    };
  }

  if (
    text.includes("x-ray") ||
    text.includes("xray") ||
    text.includes("radiograph")
  ) {
    return {
      status: "imaging",

      nextStep:
        "The symptom analysis mentions X-ray as a possible area for further professional evaluation. Upload an X-ray only when appropriate and available.",
    };
  }

  // ----------------------------------------------------------
  // Hospital / professional evaluation
  // ----------------------------------------------------------

  if (
    text.includes("doctor") ||
    text.includes("physician") ||
    text.includes("hospital") ||
    text.includes("medical evaluation") ||
    text.includes("healthcare professional")
  ) {
    return {
      status: "hospital",

      nextStep:
        "Consider discussing the symptoms with a qualified healthcare professional. Hospital information can be viewed when appropriate.",
    };
  }

  // ----------------------------------------------------------
  // Default
  // ----------------------------------------------------------

  return {
    status: "imaging",

    nextStep:
      "Review the AI-assisted symptom information. If further assessment is appropriate, continue with the relevant healthcare module.",
  };
};

// ============================================================
// APPLY SYMPTOM ANALYSIS TO PATIENT CASE
// ============================================================

const processSymptomResult = async (
  userId,
  symptoms,
  analysis,
  caseId = null
) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const normalizedSymptoms =
    normalizeSymptoms(symptoms);

  if (normalizedSymptoms.length === 0) {
    throw new Error(
      "At least one symptom is required."
    );
  }

  // ----------------------------------------------------------
  // Save symptoms + analysis
  // ----------------------------------------------------------

  const patientCase =
    await connectCompleteSymptomResult(
      userId,
      normalizedSymptoms,
      analysis,
      caseId
    );

  // ----------------------------------------------------------
  // Determine next application step
  // ----------------------------------------------------------

  const nextStep =
    getSymptomNextStep(analysis);

  patientCase.status =
    nextStep.status;

  patientCase.nextStep =
    nextStep.nextStep;

  await patientCase.save();

  return {
    patientCase,

    symptoms:
      normalizedSymptoms,

    analysis:

      analysis || null,

    nextStep,
  };
};

// ============================================================
// GET SYMPTOM JOURNEY SUMMARY
// ============================================================

const getSymptomJourneySummary =
  async (
    userId,
    caseId = null
  ) => {
    const context =
      await getSymptomPatientContext(
        userId,
        caseId
      );

    if (!context) {
      return null;
    }

    return {
      caseId:
        context.caseId,

      symptoms:
        context.currentSymptoms,

      analysis:
        context.previousSymptomAnalysis,

      patient: context.patient,

      hasMRI:
        !!context.mri,

      hasXray:
        !!context.xray,

      hasMedicalReports:
        context.medicalReports.length > 0,

      hasPrescription:
        !!context.prescription,

      hasMedicines:
        context.medicines.length > 0,

      selectedHospital:
        context.selectedHospital,

      recommendations:
        context.recommendations,

      status:
        context.caseStatus,

      nextStep:
        context.nextStep,
    };
};

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  connectSymptomsToCase,

  connectSymptomAnalysisToCase,

  connectCompleteSymptomResult,

  getSymptomPatientContext,

  normalizeSymptoms,

  buildSymptomAnalysisContext,

  getSymptomNextStep,

  processSymptomResult,

  getSymptomJourneySummary,
};