// import axios from "axios";

// const API_BASE_URL = "http://localhost:5000/api";

// const patientCaseAPI = axios.create({
//   baseURL: API_BASE_URL,
// });

// // =====================================================
// // ATTACH AUTH TOKEN
// // =====================================================

// patientCaseAPI.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem("token");

//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`;
//     }

//     return config;
//   },
//   (error) => Promise.reject(error)
// );

// // =====================================================
// // GET CURRENT PATIENT CASE
// // =====================================================

// export const getCurrentPatientCase = async () => {
//   const response = await patientCaseAPI.get(
//     "/cases/current"
//   );

//   return response.data;
// };

// // =====================================================
// // GET CURRENT PATIENT CONTEXT
// // =====================================================

// export const getPatientContext = async () => {
//   const response = await patientCaseAPI.get(
//     "/patient/context"
//   );

//   return response.data;
// };

// // =====================================================
// // GET PATIENT DASHBOARD
// // =====================================================

// export const getPatientDashboard = async () => {
//   const response = await patientCaseAPI.get(
//     "/patient/dashboard"
//   );

//   return response.data;
// };

// // =====================================================
// // GET CASE BY ID
// // =====================================================

// export const getPatientCase = async (caseId) => {
//   if (!caseId) {
//     throw new Error("Patient case ID is required.");
//   }

//   const response = await patientCaseAPI.get(
//     `/cases/${caseId}`
//   );

//   return response.data;
// };

// // =====================================================
// // GET CASE SUMMARY
// // =====================================================

// export const getPatientCaseSummary = async (
//   caseId
// ) => {
//   if (!caseId) {
//     throw new Error("Patient case ID is required.");
//   }

//   const response = await patientCaseAPI.get(
//     `/cases/${caseId}/summary`
//   );

//   return response.data;
// };

// // =====================================================
// // GET CASE HISTORY
// // =====================================================

// export const getPatientCaseHistory = async () => {
//   const response = await patientCaseAPI.get(
//     "/cases/history"
//   );

//   return response.data;
// };

// // =====================================================
// // CREATE PATIENT CASE
// // =====================================================

// export const createPatientCase = async (
//   data = {}
// ) => {
//   const response = await patientCaseAPI.post(
//     "/cases",
//     data
//   );

//   return response.data;
// };

// // =====================================================
// // UPDATE PROFILE
// // =====================================================

// export const updatePatientCaseProfile = async (
//   caseId,
//   data
// ) => {
//   if (!caseId) {
//     throw new Error("Patient case ID is required.");
//   }

//   const response = await patientCaseAPI.put(
//     `/cases/${caseId}/profile`,
//     data
//   );

//   return response.data;
// };

// // =====================================================
// // UPDATE SYMPTOMS
// // =====================================================

// export const updatePatientCaseSymptoms = async (
//   caseId,
//   data
// ) => {
//   if (!caseId) {
//     throw new Error("Patient case ID is required.");
//   }

//   const response = await patientCaseAPI.put(
//     `/cases/${caseId}/symptoms`,
//     data
//   );

//   return response.data;
// };

// // =====================================================
// // UPDATE NEXT STEP
// // =====================================================

// export const updatePatientCaseNextStep = async (
//   caseId,
//   nextStep
// ) => {
//   if (!caseId) {
//     throw new Error("Patient case ID is required.");
//   }

//   const response = await patientCaseAPI.put(
//     `/cases/${caseId}/next-step`,
//     {
//       nextStep,
//     }
//   );

//   return response.data;
// };

// // =====================================================
// // COMPLETE CASE
// // =====================================================

// export const completePatientCase = async (
//   caseId
// ) => {
//   if (!caseId) {
//     throw new Error("Patient case ID is required.");
//   }

//   const response = await patientCaseAPI.put(
//     `/cases/${caseId}/complete`
//   );

//   return response.data;
// };

// // =====================================================
// // CLOSE CASE
// // =====================================================

// export const closePatientCase = async (
//   caseId
// ) => {
//   if (!caseId) {
//     throw new Error("Patient case ID is required.");
//   }

//   const response = await patientCaseAPI.put(
//     `/cases/${caseId}/close`
//   );

//   return response.data;
// };

// // =====================================================
// // DEFAULT EXPORT
// // =====================================================

// export default {
//   getCurrentPatientCase,
//   getPatientContext,
//   getPatientDashboard,
//   getPatientCase,
//   getPatientCaseSummary,
//   getPatientCaseHistory,
//   createPatientCase,
//   updatePatientCaseProfile,
//   updatePatientCaseSymptoms,
//   updatePatientCaseNextStep,
//   completePatientCase,
//   closePatientCase,
// };


const mongoose = require("mongoose");

const PatientCase = require("../models/PatientCase");
const Analysis = require("../models/Analysis");
const MedicalReport = require("../models/MedicalReport");
const Prescription = require("../models/Prescription");

// ============================================================
// HELPERS
// ============================================================

const getCaseById = async (caseId, userId) => {
  if (!caseId) {
    throw new Error("Patient case ID is required.");
  }

  if (!userId) {
    throw new Error("User ID is required.");
  }

  if (!mongoose.Types.ObjectId.isValid(caseId)) {
    throw new Error("Invalid patient case ID.");
  }

  const patientCase = await PatientCase.findOne({
    _id: caseId,
    user: userId,
  })
    .populate("mriAnalysis")
    .populate("xrayAnalysis")
    .populate("medicalReports")
    .populate("prescription");

  if (!patientCase) {
    throw new Error("Patient case not found.");
  }

  return patientCase;
};

// ============================================================
// CREATE PATIENT CASE
// ============================================================

const createPatientCase = async (
  userId,
  data = {}
) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  // ----------------------------------------------------------
  // IMPORTANT:
  // First-time user gets ONE active case.
  // Do not create another active case on every dashboard visit.
  // ----------------------------------------------------------

  const existingCase =
    await PatientCase.findOne({
      user: userId,
      isActive: true,
    })
      .populate("mriAnalysis")
      .populate("xrayAnalysis")
      .populate("medicalReports")
      .populate("prescription");

  if (existingCase) {
    return existingCase;
  }

  // ----------------------------------------------------------
  // Validate basic profile
  // ----------------------------------------------------------

  if (
    data.age === undefined ||
    data.age === null ||
    Number.isNaN(Number(data.age))
  ) {
    throw new Error("Age is required.");
  }

  if (!data.gender) {
    throw new Error("Gender is required.");
  }

  // ----------------------------------------------------------
  // Create ONE healthcare case
  // ----------------------------------------------------------

  const patientCase =
    await PatientCase.create({
      user: userId,

      title:
        data.title ||
        "My Healthcare Case",

      status: "symptoms",

      patientSnapshot: {
        age: Number(data.age),

        gender:
          data.gender || null,

        medicalHistory:
          data.medicalHistory || "",

        previousSymptoms:
          data.previousSymptoms || "",

        allergies:
          data.allergies || "",

        currentMedicines:
          data.currentMedicines || "",
      },

      symptoms:
        Array.isArray(data.symptoms)
          ? data.symptoms
          : [],

      nextStep:
        "Enter your current symptoms.",

      isActive: true,
    });

  return patientCase;
};

// ============================================================
// CURRENT ACTIVE CASE
// ============================================================

const getCurrentPatientCase = async (
  userId
) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const patientCase =
    await PatientCase.findOne({
      user: userId,
      isActive: true,
    })
      .populate("mriAnalysis")
      .populate("xrayAnalysis")
      .populate("medicalReports")
      .populate("prescription");

  return patientCase;
};

// ============================================================
// UPDATE PATIENT PROFILE
// ============================================================

const updatePatientProfile = async (
  caseId,
  userId,
  data = {}
) => {
  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  const profile =
    patientCase.patientSnapshot;

  if (data.age !== undefined) {
    const age = Number(data.age);

    if (
      !Number.isFinite(age) ||
      age < 1 ||
      age > 120
    ) {
      throw new Error(
        "Age must be between 1 and 120."
      );
    }

    profile.age = age;
  }

  if (data.gender !== undefined) {
    profile.gender = data.gender;
  }

  if (
    data.medicalHistory !== undefined
  ) {
    profile.medicalHistory =
      String(data.medicalHistory);
  }

  if (
    data.previousSymptoms !== undefined
  ) {
    profile.previousSymptoms =
      String(data.previousSymptoms);
  }

  if (data.allergies !== undefined) {
    profile.allergies =
      String(data.allergies);
  }

  if (
    data.currentMedicines !== undefined
  ) {
    profile.currentMedicines =
      String(data.currentMedicines);
  }

  // ----------------------------------------------------------
  // PROFILE COMPLETED
  // ----------------------------------------------------------

  patientCase.status =
    "symptoms";

  patientCase.nextStep =
    "Enter the symptoms you are currently experiencing.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// UPDATE SYMPTOMS
// ============================================================

const updateSymptoms = async (
  caseId,
  userId,
  symptoms,
  symptomAnalysis = null
) => {
  if (!Array.isArray(symptoms)) {
    throw new Error(
      "Symptoms must be an array."
    );
  }

  const cleanedSymptoms =
    symptoms
      .map((item) =>
        String(item).trim()
      )
      .filter(Boolean);

  if (
    cleanedSymptoms.length === 0
  ) {
    throw new Error(
      "At least one symptom is required."
    );
  }

  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  patientCase.symptoms =
    cleanedSymptoms;

  if (
    symptomAnalysis !== null
  ) {
    patientCase.symptomAnalysis =
      symptomAnalysis;
  }

  patientCase.status =
    "imaging";

  patientCase.nextStep =
    "Review the recommended medical imaging and upload an X-Ray, MRI, or relevant medical report.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// SAVE SYMPTOM ANALYSIS
// ============================================================

const saveSymptomAnalysis = async (
  caseId,
  userId,
  analysis
) => {
  if (!analysis) {
    throw new Error(
      "Symptom analysis is required."
    );
  }

  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  patientCase.symptomAnalysis =
    analysis;

  patientCase.status =
    "imaging";

  patientCase.nextStep =
    "Review the recommended scan and upload the relevant medical imaging.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// ATTACH MRI
// ============================================================

const attachMRIAnalysis = async (
  caseId,
  userId,
  analysisId
) => {
  if (!analysisId) {
    throw new Error(
      "MRI analysis ID is required."
    );
  }

  if (
    !mongoose.Types.ObjectId.isValid(
      analysisId
    )
  ) {
    throw new Error(
      "Invalid MRI analysis ID."
    );
  }

  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  const analysis =
    await Analysis.findOne({
      _id: analysisId,
      user: userId,
      analysisType: "mri",
    });

  if (!analysis) {
    throw new Error(
      "MRI analysis not found."
    );
  }

  patientCase.mriAnalysis =
    analysis._id;

  // MRI completed.
  // Move to hospital only if imaging exists.
  patientCase.status =
    "hospital";

  patientCase.nextStep =
    "Find a suitable healthcare facility based on your symptoms, medical history and imaging results.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// ATTACH X-RAY
// ============================================================

const attachXrayAnalysis = async (
  caseId,
  userId,
  analysisId
) => {
  if (!analysisId) {
    throw new Error(
      "X-Ray analysis ID is required."
    );
  }

  if (
    !mongoose.Types.ObjectId.isValid(
      analysisId
    )
  ) {
    throw new Error(
      "Invalid X-Ray analysis ID."
    );
  }

  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  const analysis =
    await Analysis.findOne({
      _id: analysisId,
      user: userId,
      analysisType: "xray",
    });

  if (!analysis) {
    throw new Error(
      "X-Ray analysis not found."
    );
  }

  patientCase.xrayAnalysis =
    analysis._id;

  patientCase.status =
    "hospital";

  patientCase.nextStep =
    "Find a suitable healthcare facility based on your symptoms, medical history and imaging results.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// ATTACH MEDICAL REPORT
// ============================================================

const attachMedicalReport = async (
  caseId,
  userId,
  reportId
) => {
  if (!reportId) {
    throw new Error(
      "Medical report ID is required."
    );
  }

  if (
    !mongoose.Types.ObjectId.isValid(
      reportId
    )
  ) {
    throw new Error(
      "Invalid medical report ID."
    );
  }

  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  const report =
    await MedicalReport.findOne({
      _id: reportId,
      user: userId,
    });

  if (!report) {
    throw new Error(
      "Medical report not found."
    );
  }

  const exists =
    patientCase.medicalReports.some(
      (id) =>
        id.toString() ===
        reportId.toString()
    );

  if (!exists) {
    patientCase.medicalReports.push(
      report._id
    );
  }

  patientCase.status =
    "hospital";

  patientCase.nextStep =
    "Find a suitable healthcare facility based on your symptoms, medical history and medical reports.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// ATTACH HOSPITAL
// ============================================================

const attachHospital = async (
  caseId,
  userId,
  hospital
) => {
  if (!hospital?.name) {
    throw new Error(
      "Hospital name is required."
    );
  }

  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  patientCase.selectedHospital = {
    name:
      String(hospital.name),

    address:
      hospital.address
        ? String(hospital.address)
        : "",

    phone:
      hospital.phone
        ? String(hospital.phone)
        : "",

    location: {
      latitude:
        hospital.location?.latitude ??
        null,

      longitude:
        hospital.location?.longitude ??
        null,
    },
  };

  patientCase.status =
    "prescription";

  patientCase.nextStep =
    "After your healthcare consultation, upload the prescription provided by your healthcare professional.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// ATTACH PRESCRIPTION
// ============================================================

const attachPrescription = async (
  caseId,
  userId,
  prescriptionId
) => {
  if (!prescriptionId) {
    throw new Error(
      "Prescription ID is required."
    );
  }

  if (
    !mongoose.Types.ObjectId.isValid(
      prescriptionId
    )
  ) {
    throw new Error(
      "Invalid prescription ID."
    );
  }

  const patientCase =
    await getCaseById(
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
      "Prescription not found."
    );
  }

  patientCase.prescription =
    prescription._id;

  patientCase.status =
    "medication";

  patientCase.nextStep =
    "Review the medicines extracted from your prescription.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// UPDATE MEDICINES
// ============================================================

const updateMedicines = async (
  caseId,
  userId,
  medicines
) => {
  if (!Array.isArray(medicines)) {
    throw new Error(
      "Medicines must be an array."
    );
  }

  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  patientCase.medicines =
    medicines.map(
      (medicine) => ({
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
      })
    );

  patientCase.status =
    "completed";

  patientCase.nextStep =
    "Your personalized healthcare plan is ready.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// COMPLETE CASE
// ============================================================

const completePatientCase = async (
  caseId,
  userId
) => {
  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  patientCase.status =
    "completed";

  patientCase.nextStep =
    "Your personalized healthcare journey is complete.";

  await patientCase.save();

  return getCaseById(
    caseId,
    userId
  );
};

// ============================================================
// CASE SUMMARY
// ============================================================

const getCaseSummary = async (
  caseId,
  userId
) => {
  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  return {
    caseId:
      patientCase._id,

    status:
      patientCase.status,

    title:
      patientCase.title,

    patient:
      patientCase.patientSnapshot,

    symptoms:
      patientCase.symptoms,

    symptomAnalysis:
      patientCase.symptomAnalysis,

    mriAnalysis:
      patientCase.mriAnalysis,

    xrayAnalysis:
      patientCase.xrayAnalysis,

    medicalReports:
      patientCase.medicalReports,

    selectedHospital:
      patientCase.selectedHospital,

    prescription:
      patientCase.prescription,

    medicines:
      patientCase.medicines,

    recommendations:
      patientCase.recommendations,

    nextStep:
      patientCase.nextStep,

    isActive:
      patientCase.isActive,

    createdAt:
      patientCase.createdAt,

    updatedAt:
      patientCase.updatedAt,
  };
};

// ============================================================
// ALL USER CASES
// ============================================================

const getUserCases = async (
  userId
) => {
  if (!userId) {
    throw new Error(
      "User ID is required."
    );
  }

  return PatientCase.find({
    user: userId,
  })
    .sort({
      createdAt: -1,
    })
    .populate("mriAnalysis")
    .populate("xrayAnalysis")
    .populate("medicalReports")
    .populate("prescription");
};

// ============================================================
// CLOSE CASE
// ============================================================

const closePatientCase = async (
  caseId,
  userId
) => {
  const patientCase =
    await getCaseById(
      caseId,
      userId
    );

  patientCase.isActive =
    false;

  patientCase.status =
    "completed";

  patientCase.nextStep =
    "This healthcare case has been closed.";

  await patientCase.save();

  return patientCase;
};

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  createPatientCase,
  getCurrentPatientCase,
  getPatientCaseById: getCaseById,

  getUserCases,

  updatePatientProfile,
  updateSymptoms,
  saveSymptomAnalysis,

  attachMRIAnalysis,
  attachXrayAnalysis,
  attachMedicalReport,

  attachHospital,
  attachPrescription,

  updateMedicines,

  completePatientCase,

  getCaseSummary,
  closePatientCase,
};