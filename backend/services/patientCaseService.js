const mongoose = require("mongoose");

const PatientCase = require("../models/PatientCase");
const Analysis = require("../models/Analysis");
const MedicalReport = require("../models/MedicalReport");
const Prescription = require("../models/Prescription");

// =====================================================
// CREATE PATIENT CASE
// =====================================================

const createPatientCase = async (userId, data = {}) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  // ---------------------------------------------------
  // Check whether the user already has an active case
  // ---------------------------------------------------

  const existingCase =
    await PatientCase.findOne({
      user: userId,
      isActive: true,
    });

  if (existingCase) {
    return existingCase;
  }

  // ---------------------------------------------------
  // Create new case
  // ---------------------------------------------------

  const patientCase =
    await PatientCase.create({
      user: userId,

      status: "profile",

      title:
        data.title ||
        "My Healthcare Case",

      patientSnapshot: {
        age:
          data.age !== undefined
            ? data.age
            : null,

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
        "Complete your patient profile.",

      isActive: true,
    });

  return patientCase;
};


// =====================================================
// GET CURRENT ACTIVE CASE
// =====================================================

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


// =====================================================
// GET CASE BY ID
// =====================================================

const getPatientCaseById = async (
  caseId,
  userId
) => {
  if (!caseId) {
    throw new Error("Case ID is required.");
  }

  if (!mongoose.Types.ObjectId.isValid(caseId)) {
    throw new Error("Invalid case ID.");
  }

  const patientCase =
    await PatientCase.findOne({
      _id: caseId,
      user: userId,
    })
      .populate("mriAnalysis")
      .populate("xrayAnalysis")
      .populate("medicalReports")
      .populate("prescription");

  if (!patientCase) {
    throw new Error(
      "Patient case not found."
    );
  }

  return patientCase;
};


// =====================================================
// UPDATE PATIENT PROFILE
// =====================================================

const updatePatientProfile = async (
  caseId,
  userId,
  data = {}
) => {
  const patientCase =
    await getPatientCaseById(
      caseId,
      userId
    );

  // ---------------------------------------------------
  // Update only supplied values
  // ---------------------------------------------------

  const profile =
    patientCase.patientSnapshot;

  if (data.age !== undefined) {
    profile.age = data.age;
  }

  if (data.gender !== undefined) {
    profile.gender = data.gender;
  }

  if (
    data.medicalHistory !== undefined
  ) {
    profile.medicalHistory =
      data.medicalHistory;
  }

  if (
    data.previousSymptoms !== undefined
  ) {
    profile.previousSymptoms =
      data.previousSymptoms;
  }

  if (data.allergies !== undefined) {
    profile.allergies =
      data.allergies;
  }

  if (
    data.currentMedicines !== undefined
  ) {
    profile.currentMedicines =
      data.currentMedicines;
  }

  // ---------------------------------------------------
  // Move workflow to symptoms
  // ---------------------------------------------------

  patientCase.status = "symptoms";

  patientCase.nextStep =
    "Enter your current symptoms.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// UPDATE SYMPTOMS
// =====================================================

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

  const patientCase =
    await getPatientCaseById(
      caseId,
      userId
    );

  patientCase.symptoms =
    symptoms;

  if (symptomAnalysis !== null) {
    patientCase.symptomAnalysis =
      symptomAnalysis;
  }

  // ---------------------------------------------------
  // Move to imaging stage
  // ---------------------------------------------------

  patientCase.status = "imaging";

  patientCase.nextStep =
    "Upload an MRI, X-Ray, or other relevant medical report if available.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// SAVE SYMPTOM ANALYSIS
// =====================================================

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
    await getPatientCaseById(
      caseId,
      userId
    );

  patientCase.symptomAnalysis =
    analysis;

  patientCase.status = "imaging";

  patientCase.nextStep =
    "Upload an MRI or X-Ray if available.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// ATTACH MRI ANALYSIS
// =====================================================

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
    await getPatientCaseById(
      caseId,
      userId
    );

  // ---------------------------------------------------
  // Verify analysis belongs to this user
  // ---------------------------------------------------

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

  patientCase.status = "imaging";

  patientCase.nextStep =
    "You can upload an X-Ray or continue to healthcare facility selection.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// ATTACH X-RAY ANALYSIS
// =====================================================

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
    await getPatientCaseById(
      caseId,
      userId
    );

  // ---------------------------------------------------
  // Verify analysis belongs to user
  // ---------------------------------------------------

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

  patientCase.status = "imaging";

  patientCase.nextStep =
    "You can upload an MRI, medical report, or continue to healthcare facility selection.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// ATTACH MEDICAL REPORT
// =====================================================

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
    await getPatientCaseById(
      caseId,
      userId
    );

  // ---------------------------------------------------
  // Verify report belongs to user
  // ---------------------------------------------------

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

  // ---------------------------------------------------
  // Prevent duplicates
  // ---------------------------------------------------

  const alreadyAdded =
    patientCase.medicalReports.some(
      (id) =>
        id.toString() ===
        reportId.toString()
    );

  if (!alreadyAdded) {
    patientCase.medicalReports.push(
      report._id
    );
  }

  await patientCase.save();

  return patientCase;
};


// =====================================================
// ATTACH PRESCRIPTION
// =====================================================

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
    await getPatientCaseById(
      caseId,
      userId
    );

  // ---------------------------------------------------
  // Verify prescription belongs to user
  // ---------------------------------------------------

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

  // ---------------------------------------------------
  // Extract medicines
  // ---------------------------------------------------

  if (
    Array.isArray(
      prescription.medicines
    )
  ) {
    patientCase.medicines =
      prescription.medicines.map(
        (medicine) => ({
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
        })
      );
  }

  patientCase.status =
    "medication";

  patientCase.nextStep =
    "Review the extracted medicines and confirm your medication reminders.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// UPDATE HOSPITAL
// =====================================================

const attachHospital = async (
  caseId,
  userId,
  hospitalData = {}
) => {
  const patientCase =
    await getPatientCaseById(
      caseId,
      userId
    );

  patientCase.selectedHospital = {
    name:
      hospitalData.name || "",

    address:
      hospitalData.address || "",

    phone:
      hospitalData.phone || "",

    location: {
      latitude:
        hospitalData.location
          ?.latitude ??
        null,

      longitude:
        hospitalData.location
          ?.longitude ??
        null,
    },
  };

  // ---------------------------------------------------
  // Move to prescription stage
  // ---------------------------------------------------

  patientCase.status =
    "prescription";

  patientCase.nextStep =
    "Upload the prescription provided by your healthcare professional.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// UPDATE MEDICINES
// =====================================================
//
// This can be used when the user confirms or edits the
// medicines extracted from a prescription.
//
// Do NOT use this function to invent medication details.
// Values should come from the prescription or user
// confirmation.
//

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
    await getPatientCaseById(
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
    "medication";

  patientCase.nextStep =
    "Confirm medication reminders.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// COMPLETE CASE
// =====================================================

const completePatientCase = async (
  caseId,
  userId
) => {
  const patientCase =
    await getPatientCaseById(
      caseId,
      userId
    );

  patientCase.status =
    "completed";

  patientCase.nextStep =
    "Healthcare case completed. You can continue using the individual tools whenever needed.";

  await patientCase.save();

  return patientCase;
};


// =====================================================
// SET NEXT STEP
// =====================================================

const updateNextStep = async (
  caseId,
  userId,
  status,
  nextStep
) => {
  const patientCase =
    await getPatientCaseById(
      caseId,
      userId
    );

  if (status) {
    patientCase.status =
      status;
  }

  if (nextStep) {
    patientCase.nextStep =
      nextStep;
  }

  await patientCase.save();

  return patientCase;
};


// =====================================================
// GET CASE SUMMARY
// =====================================================

const getCaseSummary = async (
  caseId,
  userId
) => {
  const patientCase =
    await getPatientCaseById(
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


// =====================================================
// GET ALL USER CASES
// =====================================================

const getUserCases = async (
  userId
) => {
  if (!userId) {
    throw new Error(
      "User ID is required."
    );
  }

  const cases =
    await PatientCase.find({
      user: userId,
    })
      .sort({
        createdAt: -1,
      })
      .populate("mriAnalysis")
      .populate("xrayAnalysis")
      .populate("medicalReports")
      .populate("prescription");

  return cases;
};


// =====================================================
// CLOSE CURRENT CASE
// =====================================================

const closePatientCase = async (
  caseId,
  userId
) => {
  const patientCase =
    await getPatientCaseById(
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


// =====================================================
// EXPORTS
// =====================================================

module.exports = {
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
};