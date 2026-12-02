// backend/services/patientContextService.js

const mongoose = require("mongoose");

const PatientCase = require("../models/PatientCase");
const Analysis = require("../models/Analysis");
const MedicalReport = require("../models/MedicalReport");
const Prescription = require("../models/Prescription");

// ============================================================
// HELPERS
// ============================================================

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

const normalizeArray = (value) => {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const normalizeText = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
};

// ============================================================
// GET ACTIVE PATIENT CASE
// ============================================================

const getActiveCase = async (userId) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const patientCase = await PatientCase.findOne({
    user: userId,
    isActive: true,
  })
    .populate("xrayAnalysis")
    .populate("mriAnalysis")
    .populate("medicalReports")
    .populate("prescription")
    .sort({ updatedAt: -1 });

  return patientCase;
};

// ============================================================
// GET OR CREATE ACTIVE CASE
// ============================================================

const getOrCreateActiveCase = async (userId, profileData = {}) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  let patientCase = await PatientCase.findOne({
    user: userId,
    isActive: true,
  });

  if (patientCase) {
    return patientCase;
  }

  const snapshot = {
    age:
      profileData.age !== undefined && profileData.age !== null
        ? Number(profileData.age)
        : null,

    gender: profileData.gender || undefined,

    medicalHistory: normalizeText(profileData.medicalHistory),

    previousSymptoms: normalizeArray(
      profileData.previousSymptoms
    ),

    allergies: normalizeArray(profileData.allergies),

    currentMedicines: normalizeArray(
      profileData.currentMedicines
    ),
  };

  patientCase = await PatientCase.create({
    user: userId,

    status: "profile",

    patientSnapshot: snapshot,

    title: "My Healthcare Case",

    isActive: true,

    nextStep: "Complete your patient profile.",
  });

  return patientCase;
};

// ============================================================
// CREATE NEW CASE
// ============================================================

const createNewCase = async (userId, profileData = {}) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  // Close any currently active case
  await PatientCase.updateMany(
    {
      user: userId,
      isActive: true,
    },
    {
      $set: {
        isActive: false,
        status: "completed",
      },
    }
  );

  const snapshot = {
    age:
      profileData.age !== undefined && profileData.age !== null
        ? Number(profileData.age)
        : null,

    gender: profileData.gender || undefined,

    medicalHistory: normalizeText(profileData.medicalHistory),

    previousSymptoms: normalizeArray(
      profileData.previousSymptoms
    ),

    allergies: normalizeArray(profileData.allergies),

    currentMedicines: normalizeArray(
      profileData.currentMedicines
    ),
  };

  const patientCase = await PatientCase.create({
    user: userId,

    status: "profile",

    patientSnapshot: snapshot,

    title:
      normalizeText(profileData.title) ||
      "My Healthcare Case",

    isActive: true,

    nextStep: "Complete your patient profile.",
  });

  return patientCase;
};

// ============================================================
// VERIFY CASE OWNERSHIP
// ============================================================

const getOwnedCase = async (caseId, userId) => {
  if (!caseId) {
    throw new Error("Case ID is required.");
  }

  if (!isValidObjectId(caseId)) {
    throw new Error("Invalid patient case ID.");
  }

  if (!userId) {
    throw new Error("User ID is required.");
  }

  const patientCase = await PatientCase.findOne({
    _id: caseId,
    user: userId,
  });

  if (!patientCase) {
    throw new Error(
      "Patient case not found or you do not have access to it."
    );
  }

  return patientCase;
};

// ============================================================
// GET CASE CONTEXT
// ============================================================
// This is the MAIN function.
// It gives all patient information required by other modules.
// ============================================================

const getPatientContext = async (userId, caseId = null) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  let query = {
    user: userId,
    isActive: true,
  };

  if (caseId) {
    if (!isValidObjectId(caseId)) {
      throw new Error("Invalid patient case ID.");
    }

    query = {
      _id: caseId,
      user: userId,
    };
  }

  const patientCase = await PatientCase.findOne(query)
    .populate({
      path: "xrayAnalysis",
      model: "Analysis",
    })
    .populate({
      path: "mriAnalysis",
      model: "Analysis",
    })
    .populate({
      path: "medicalReports",
      model: "MedicalReport",
    })
    .populate({
      path: "prescription",
      model: "Prescription",
    });

  if (!patientCase) {
    return null;
  }

  return patientCase;
};

// ============================================================
// GET CLEAN CONTEXT
// ============================================================
// Useful for sending patient information to AI services.
// ============================================================

const getCleanPatientContext = async (
  userId,
  caseId = null
) => {
  const patientCase = await getPatientContext(
    userId,
    caseId
  );

  if (!patientCase) {
    return null;
  }

  const context = {
    caseId: patientCase._id,

    status: patientCase.status,

    title: patientCase.title,

    patient: {
      age: patientCase.patientSnapshot?.age || null,

      gender:
        patientCase.patientSnapshot?.gender || null,

      medicalHistory:
        patientCase.patientSnapshot?.medicalHistory || "",

      previousSymptoms:
        patientCase.patientSnapshot?.previousSymptoms || [],

      allergies:
        patientCase.patientSnapshot?.allergies || [],

      currentMedicines:
        patientCase.patientSnapshot?.currentMedicines || [],
    },

    currentSymptoms: patientCase.symptoms || [],

    symptomAnalysis:
      patientCase.symptomAnalysis || null,

    xray: patientCase.xrayAnalysis
      ? {
          prediction:
            patientCase.xrayAnalysis.prediction,

          confidence:
            patientCase.xrayAnalysis.confidence,

          findings:
            patientCase.xrayAnalysis.findings || [],

          summary:
            patientCase.xrayAnalysis.summary || "",

          explanation:
            patientCase.xrayAnalysis.explanation || "",

          recommendations:
            patientCase.xrayAnalysis.recommendations || [],
        }
      : null,

    mri: patientCase.mriAnalysis
      ? {
          prediction:
            patientCase.mriAnalysis.prediction,

          confidence:
            patientCase.mriAnalysis.confidence,

          findings:
            patientCase.mriAnalysis.findings || [],

          summary:
            patientCase.mriAnalysis.summary || "",

          explanation:
            patientCase.mriAnalysis.explanation || "",

          recommendations:
            patientCase.mriAnalysis.recommendations || [],
        }
      : null,

    reports:
      patientCase.medicalReports?.map((report) => ({
        id: report._id,

        fileName: report.fileName,

        fileType: report.fileType,

        reportType: report.reportType,

        extractedText:
          report.extractedText || "",

        uploadDate: report.uploadDate,
      })) || [],

    prescription: patientCase.prescription
      ? {
          id: patientCase.prescription._id,

          doctorName:
            patientCase.prescription.doctorName || "",

          hospitalName:
            patientCase.prescription.hospitalName || "",

          prescriptionText:
            patientCase.prescription.prescriptionText ||
            "",

          medicines:
            patientCase.prescription.medicines || [],

          prescriptionDate:
            patientCase.prescription.prescriptionDate ||
            null,
        }
      : null,

    medicines: patientCase.medicines || [],

    selectedHospital:
      patientCase.selectedHospital || null,

    recommendations:
      patientCase.recommendations || [],

    nextStep:
      patientCase.nextStep || "",
  };

  return context;
};

// ============================================================
// UPDATE PROFILE CONTEXT
// ============================================================

const updateProfileContext = async (
  userId,
  profileData,
  caseId = null
) => {
  let patientCase;

  if (caseId) {
    patientCase = await getOwnedCase(caseId, userId);
  } else {
    patientCase = await getOrCreateActiveCase(
      userId,
      profileData
    );
  }

  if (
    profileData.age !== undefined &&
    profileData.age !== null &&
    profileData.age !== ""
  ) {
    patientCase.patientSnapshot.age = Number(
      profileData.age
    );
  }

  if (profileData.gender) {
    patientCase.patientSnapshot.gender =
      profileData.gender;
  }

  if (profileData.medicalHistory !== undefined) {
    patientCase.patientSnapshot.medicalHistory =
      normalizeText(profileData.medicalHistory);
  }

  if (profileData.previousSymptoms !== undefined) {
    patientCase.patientSnapshot.previousSymptoms =
      normalizeArray(profileData.previousSymptoms);
  }

  if (profileData.allergies !== undefined) {
    patientCase.patientSnapshot.allergies =
      normalizeArray(profileData.allergies);
  }

  if (profileData.currentMedicines !== undefined) {
    patientCase.patientSnapshot.currentMedicines =
      normalizeArray(profileData.currentMedicines);
  }

  patientCase.status = "symptoms";

  patientCase.nextStep =
    "Enter your current symptoms.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// ADD CURRENT SYMPTOMS
// ============================================================

const updateSymptomsContext = async (
  userId,
  symptoms,
  symptomAnalysis = null,
  caseId = null
) => {
  let patientCase;

  if (caseId) {
    patientCase = await getOwnedCase(caseId, userId);
  } else {
    patientCase = await getOrCreateActiveCase(
      userId
    );
  }

  const normalizedSymptoms =
    normalizeArray(symptoms);

  patientCase.symptoms = normalizedSymptoms;

  if (symptomAnalysis !== null) {
    patientCase.symptomAnalysis =
      symptomAnalysis;
  }

  patientCase.status = "imaging";

  patientCase.nextStep =
    "If recommended, upload an MRI, X-ray, or medical report for further AI-assisted analysis.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// SAVE SYMPTOM ANALYSIS
// ============================================================

const saveSymptomAnalysisContext = async (
  userId,
  analysis,
  caseId = null
) => {
  let patientCase;

  if (caseId) {
    patientCase = await getOwnedCase(caseId, userId);
  } else {
    patientCase = await getOrCreateActiveCase(
      userId
    );
  }

  patientCase.symptomAnalysis = analysis;

  patientCase.status = "imaging";

  patientCase.nextStep =
    "Review the symptom analysis and upload an MRI, X-ray, or medical report if appropriate.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// ATTACH MRI ANALYSIS
// ============================================================

const attachMRIContext = async (
  userId,
  analysisId,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required to connect MRI analysis."
    );
  }

  if (!isValidObjectId(analysisId)) {
    throw new Error("Invalid MRI analysis ID.");
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  const analysis = await Analysis.findOne({
    _id: analysisId,
    user: userId,
    analysisType: "mri",
  });

  if (!analysis) {
    throw new Error(
      "MRI analysis not found or does not belong to this user."
    );
  }

  patientCase.mriAnalysis = analysis._id;

  patientCase.status = "imaging";

  patientCase.nextStep =
    "Review the MRI AI-assisted analysis. Hospital information can be considered as a separate next step.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// ATTACH X-RAY ANALYSIS
// ============================================================

const attachXrayContext = async (
  userId,
  analysisId,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required to connect X-ray analysis."
    );
  }

  if (!isValidObjectId(analysisId)) {
    throw new Error("Invalid X-ray analysis ID.");
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  const analysis = await Analysis.findOne({
    _id: analysisId,
    user: userId,
    analysisType: "xray",
  });

  if (!analysis) {
    throw new Error(
      "X-ray analysis not found or does not belong to this user."
    );
  }

  patientCase.xrayAnalysis = analysis._id;

  patientCase.status = "imaging";

  patientCase.nextStep =
    "Review the X-ray AI-assisted analysis. Hospital information can be considered as a separate next step.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// ATTACH MEDICAL REPORT
// ============================================================

const attachMedicalReportContext = async (
  userId,
  reportId,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required to connect a medical report."
    );
  }

  if (!isValidObjectId(reportId)) {
    throw new Error("Invalid medical report ID.");
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  const report = await MedicalReport.findOne({
    _id: reportId,
    user: userId,
  });

  if (!report) {
    throw new Error(
      "Medical report not found or does not belong to this user."
    );
  }

  const alreadyAttached =
    patientCase.medicalReports.some(
      (id) => String(id) === String(reportId)
    );

  if (!alreadyAttached) {
    patientCase.medicalReports.push(report._id);
  }

  patientCase.status = "imaging";

  patientCase.nextStep =
    "Review the uploaded medical report and continue with the healthcare journey.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// ATTACH PRESCRIPTION
// ============================================================

const attachPrescriptionContext = async (
  userId,
  prescriptionId,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required to connect a prescription."
    );
  }

  if (!isValidObjectId(prescriptionId)) {
    throw new Error("Invalid prescription ID.");
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  const prescription =
    await Prescription.findOne({
      _id: prescriptionId,
      user: userId,
    });

  if (!prescription) {
    throw new Error(
      "Prescription not found or does not belong to this user."
    );
  }

  patientCase.prescription =
    prescription._id;

  // Convert prescription medicines
  // into the patient case medicine list.
  const prescriptionMedicines =
    Array.isArray(prescription.medicines)
      ? prescription.medicines
      : [];

  patientCase.medicines =
    prescriptionMedicines.map((medicine) => ({
      name:
        medicine.medicineName ||
        medicine.name ||
        "",

      dosage:
        medicine.dosage || "",

      frequency:
        medicine.frequency || "",

      duration:
        medicine.duration || "",

      instructions:
        medicine.instructions || "",
    })).filter((medicine) => medicine.name);

  patientCase.status = "medication";

  patientCase.nextStep =
    "Review the extracted medicines and set reminders based on the doctor's prescription.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// UPDATE MEDICINES
// ============================================================

const updateMedicinesContext = async (
  userId,
  medicines,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required to update medicines."
    );
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  if (!Array.isArray(medicines)) {
    throw new Error(
      "Medicines must be provided as an array."
    );
  }

  patientCase.medicines = medicines
    .map((medicine) => ({
      name:
        medicine.name ||
        medicine.medicineName ||
        "",

      dosage:
        medicine.dosage || "",

      frequency:
        medicine.frequency || "",

      duration:
        medicine.duration || "",

      instructions:
        medicine.instructions || "",
    }))
    .filter((medicine) => medicine.name);

  patientCase.status = "medication";

  patientCase.nextStep =
    "Create medicine reminders according to the prescription.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// ATTACH HOSPITAL
// ============================================================

const attachHospitalContext = async (
  userId,
  hospital,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required to connect a hospital."
    );
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  if (!hospital || typeof hospital !== "object") {
    throw new Error(
      "Hospital information is required."
    );
  }

  patientCase.selectedHospital = {
    name: normalizeText(hospital.name),

    address: normalizeText(
      hospital.address
    ),

    phone: normalizeText(
      hospital.phone
    ),

    location: {
      latitude:
        hospital.location?.latitude ??
        hospital.latitude ??
        null,

      longitude:
        hospital.location?.longitude ??
        hospital.longitude ??
        null,
    },
  };

  patientCase.status = "prescription";

  patientCase.nextStep =
    "Consult a qualified healthcare professional when appropriate and upload the doctor's prescription if you have one.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// UPDATE RECOMMENDATIONS
// ============================================================

const updateRecommendationsContext = async (
  userId,
  recommendations,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required to update recommendations."
    );
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  patientCase.recommendations =
    normalizeArray(recommendations);

  await patientCase.save();

  return patientCase;
};

// ============================================================
// UPDATE NEXT STEP
// ============================================================

const updateNextStepContext = async (
  userId,
  nextStep,
  status = null,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required to update the next step."
    );
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  if (nextStep !== undefined) {
    patientCase.nextStep =
      normalizeText(nextStep);
  }

  if (status) {
    const allowedStatuses = [
      "profile",
      "symptoms",
      "imaging",
      "hospital",
      "prescription",
      "medication",
      "completed",
    ];

    if (!allowedStatuses.includes(status)) {
      throw new Error(
        "Invalid patient case status."
      );
    }

    patientCase.status = status;
  }

  await patientCase.save();

  return patientCase;
};

// ============================================================
// COMPLETE CASE
// ============================================================

const completeCase = async (
  userId,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required."
    );
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  patientCase.status = "completed";

  patientCase.nextStep =
    "Healthcare case completed. Continue following advice from qualified healthcare professionals.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// CLOSE CASE
// ============================================================

const closeCase = async (
  userId,
  caseId
) => {
  if (!caseId) {
    throw new Error(
      "Case ID is required."
    );
  }

  const patientCase = await getOwnedCase(
    caseId,
    userId
  );

  patientCase.isActive = false;

  patientCase.status = "completed";

  patientCase.nextStep =
    "This healthcare case has been closed.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// BUILD AI CONTEXT
// ============================================================
// This creates a concise object that can later be passed to
// Gemini for personalized explanations/recommendations.
// ============================================================

const buildAIContext = async (
  userId,
  caseId = null
) => {
  const context =
    await getCleanPatientContext(
      userId,
      caseId
    );

  if (!context) {
    return null;
  }

  return {
    patientProfile: context.patient,

    currentSymptoms:
      context.currentSymptoms,

    symptomAnalysis:
      context.symptomAnalysis,

    imaging: {
      xray: context.xray,

      mri: context.mri,
    },

    medicalReports:
      context.reports,

    prescription:
      context.prescription,

    medicines:
      context.medicines,

    selectedHospital:
      context.selectedHospital,

    previousRecommendations:
      context.recommendations,

    currentJourneyStatus:
      context.status,

    suggestedNextStep:
      context.nextStep,

    disclaimer:
      "This information is generated for educational and research/demo purposes and is not a clinical diagnosis or a substitute for advice from a qualified healthcare professional.",
  };
};

// ============================================================
// GET DASHBOARD SUMMARY
// ============================================================

const getDashboardContext = async (
  userId,
  caseId = null
) => {
  const context =
    await getPatientContext(
      userId,
      caseId
    );

  if (!context) {
    return null;
  }

  return {
    caseId: context._id,

    title: context.title,

    status: context.status,

    patientSnapshot:
      context.patientSnapshot,

    symptoms:
      context.symptoms || [],

    hasSymptomAnalysis:
      !!context.symptomAnalysis,

    hasXray:
      !!context.xrayAnalysis,

    hasMRI:
      !!context.mriAnalysis,

    medicalReportCount:
      context.medicalReports?.length || 0,

    hasPrescription:
      !!context.prescription,

    medicines:
      context.medicines || [],

    selectedHospital:
      context.selectedHospital || null,

    recommendations:
      context.recommendations || [],

    nextStep:
      context.nextStep || "",

    createdAt:
      context.createdAt,

    updatedAt:
      context.updatedAt,
  };
};

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  // Case
  getActiveCase,
  getOrCreateActiveCase,
  createNewCase,
  getOwnedCase,

  // Full context
  getPatientContext,
  getCleanPatientContext,
  buildAIContext,
  getDashboardContext,

  // Profile
  updateProfileContext,

  // Symptoms
  updateSymptomsContext,
  saveSymptomAnalysisContext,

  // Imaging
  attachMRIContext,
  attachXrayContext,

  // Reports
  attachMedicalReportContext,

  // Prescription
  attachPrescriptionContext,

  // Medicines
  updateMedicinesContext,

  // Hospital
  attachHospitalContext,

  // Recommendations
  updateRecommendationsContext,

  // Journey
  updateNextStepContext,
  completeCase,
  closeCase,
};