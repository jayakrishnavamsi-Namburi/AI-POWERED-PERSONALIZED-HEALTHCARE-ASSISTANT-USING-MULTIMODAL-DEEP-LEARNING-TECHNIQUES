const mongoose = require("mongoose");

const PatientCase =
  require("../models/PatientCase");

const {
  processRecommendations,
  processDietRecommendations,
} = require("../services/recommendationService");

// ======================================================
// GET USER ID
// ======================================================

const getUserId = (req) => {
  return (
    req.user?._id ||
    req.user?.id ||
    req.userId ||
    req.user?.userId
  );
};

// ======================================================
// CLEAN TEXT
// ======================================================

const cleanText = (
  value,
  fallback = ""
) => {
  if (
    value === undefined ||
    value === null
  ) {
    return fallback;
  }

  if (typeof value === "string") {
    return value.trim();
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

// ======================================================
// EXTRACT RECOMMENDATION ARRAY
// ======================================================

const extractRecommendationArray = (
  result
) => {
  if (Array.isArray(result)) {
    return result;
  }

  if (
    Array.isArray(
      result?.recommendations
    )
  ) {
    return result.recommendations;
  }

  if (
    Array.isArray(
      result?.data?.recommendations
    )
  ) {
    return result.data.recommendations;
  }

  return [];
};

// ======================================================
// LOAD PATIENT CASE
// ======================================================
//
// Priority:
// 1. Valid caseId belonging to current user
// 2. Current active case belonging to user
//
// This prevents Recommendations from failing because
// frontend navigation contains an old/stale case ID.
// ======================================================

const loadPatientCase = async (
  caseId,
  userId
) => {
  // ----------------------------------------------------
  // Try supplied case ID first
  // ----------------------------------------------------

  if (
    caseId &&
    mongoose.Types.ObjectId.isValid(caseId)
  ) {
    const suppliedCase =
      await PatientCase.findOne({
        _id: caseId,
        user: userId,
      })
        .populate("mriAnalysis")
        .populate("xrayAnalysis")
        .populate("medicalReports")
        .populate("prescription");

    if (suppliedCase) {
      console.log(
        "Patient case loaded using supplied caseId:",
        suppliedCase._id.toString()
      );

      return suppliedCase;
    }

    console.warn(
      "Supplied caseId was not found for this user."
    );
  }

  // ----------------------------------------------------
  // FALLBACK — CURRENT ACTIVE CASE
  // ----------------------------------------------------

  console.log(
    "Loading current active patient case..."
  );

  const activeCase =
    await PatientCase.findOne({
      user: userId,
      isActive: true,
    })
      .sort({
        updatedAt: -1,
      })
      .populate("mriAnalysis")
      .populate("xrayAnalysis")
      .populate("medicalReports")
      .populate("prescription");

  if (activeCase) {
    console.log(
      "Active patient case found:",
      activeCase._id.toString()
    );
  }

  return activeCase;
};

// ======================================================
// GENERATE PERSONALIZED RECOMMENDATIONS
// ======================================================

const generateRecommendationsController =
  async (
    req,
    res,
    next
  ) => {
    try {
      console.log(
        "=========================================="
      );

      console.log(
        "PERSONALIZED RECOMMENDATION REQUEST"
      );

      console.log(
        "=========================================="
      );

      // ==================================================
      // USER
      // ==================================================

      const userId =
        getUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message:
            "Authentication required.",
        });
      }

      console.log(
        "User ID:",
        userId.toString
          ? userId.toString()
          : userId
      );

      // ==================================================
      // CASE ID
      // ==================================================

      const {
        caseId,
      } = req.body || {};

      console.log(
        "Requested Case ID:",
        caseId || "Not supplied"
      );

      // ==================================================
      // LOAD PATIENT CASE
      // ==================================================

      const patientCase =
        await loadPatientCase(
          caseId,
          userId
        );

      // ==================================================
      // CASE NOT FOUND
      // ==================================================

      if (!patientCase) {
        return res.status(404).json({
          success: false,
          message:
            "Patient case was not found. Please complete the patient case first.",
        });
      }

      console.log(
        "Using Patient Case:",
        patientCase._id.toString()
      );

      // ==================================================
      // PATIENT PROFILE
      // ==================================================

      const profile =
        patientCase.patientSnapshot ||
        {};

      const patientInfo = {
        age:
          profile.age ??
          null,

        gender:
          profile.gender ||
          null,

        medicalHistory:
          profile.medicalHistory ||
          "",

        previousSymptoms:
          profile.previousSymptoms ||
          "",

        allergies:
          profile.allergies ||
          "",

        currentMedicines:
          profile.currentMedicines ||
          "",
      };

      // ==================================================
      // SYMPTOMS
      // ==================================================

      const symptomsArray =
        Array.isArray(
          patientCase.symptoms
        )
          ? patientCase.symptoms
          : [];

      const symptoms =
        [
          symptomsArray.join(", "),

          patientCase.duration
            ? `Duration: ${patientCase.duration}`
            : "",

          patientCase.severity
            ? `Severity: ${patientCase.severity}`
            : "",

          patientCase.additionalInfo
            ? `Additional information: ${patientCase.additionalInfo}`
            : "",
        ]
          .filter(Boolean)
          .join("\n");

      // ==================================================
      // SYMPTOM ANALYSIS
      // ==================================================

      const symptomAnalysis =
        patientCase.symptomAnalysis ||
        null;

      // ==================================================
      // MRI
      // ==================================================

      const mri =
        patientCase.mriAnalysis ||
        null;

      const mriInformation =
        mri
          ? {
              prediction:
                mri.prediction ||
                mri.diagnosis ||
                mri.result ||
                mri.finding ||
                mri.label ||
                mri.class ||
                "",

              confidence:
                mri.confidence ??
                mri.confidencePercent ??
                null,

              result:
                mri.result ||
                null,
            }
          : null;

      // ==================================================
      // X-RAY
      // ==================================================

      const xray =
        patientCase.xrayAnalysis ||
        null;

      const xrayInformation =
        xray
          ? {
              prediction:
                xray.prediction ||
                xray.diagnosis ||
                xray.result ||
                xray.finding ||
                xray.label ||
                xray.class ||
                "",

              confidence:
                xray.confidence ??
                xray.confidencePercent ??
                null,

              result:
                xray.result ||
                null,
            }
          : null;

      // ==================================================
      // HOSPITAL
      // ==================================================

      const selectedHospital =
        patientCase.selectedHospital ||
        null;

      const hospitalInformation =
        selectedHospital
          ? {
              name:
                selectedHospital.name ||
                "",

              address:
                selectedHospital.address ||
                "",

              phone:
                selectedHospital.phone ||
                "",

              specialty:
                selectedHospital.specialty ||
                "",
            }
          : null;

      // ==================================================
      // PRESCRIPTION
      // ==================================================

      const prescription =
        patientCase.prescription ||
        null;

      const prescriptionInformation =
        prescription
          ? {
              doctorName:
                prescription.doctorName ||
                "",

              hospitalName:
                prescription.hospitalName ||
                "",

              prescriptionDate:
                prescription.prescriptionDate ||
                "",
            }
          : null;

      // ==================================================
      // MEDICINES
      // ==================================================

      const medicines =
        Array.isArray(
          patientCase.medicines
        )
          ? patientCase.medicines.map(
              (medicine) => ({
                name:
                  medicine.name ||
                  medicine.medicineName ||
                  "",

                dosage:
                  medicine.dosage ||
                  "",

                frequency:
                  medicine.frequency ||
                  "",

                duration:
                  medicine.duration ||
                  "",

                instructions:
                  medicine.instructions ||
                  "",
              })
            )
          : [];

      // ==================================================
      // MEDICAL REPORTS
      // ==================================================

      const medicalReports =
        Array.isArray(
          patientCase.medicalReports
        )
          ? patientCase.medicalReports
          : [];

      // ==================================================
      // PREVIOUS ANALYSIS
      // ==================================================

      const previousAnalysis =
        JSON.stringify(
          {
            symptomAnalysis,

            MRI:
              mriInformation,

            XRay:
              xrayInformation,

            selectedHospital:
              hospitalInformation,

            prescription:
              prescriptionInformation,

            medicines,

            medicalReportCount:
              medicalReports.length,
          },
          null,
          2
        );

      // ==================================================
      // COMPLETE PATIENT INFORMATION
      // ==================================================

      const completePatientInfo = {
        ...patientInfo,

        caseId:
          String(
            patientCase._id
          ),

        symptomDetails: {
          symptoms:
            symptomsArray,

          duration:
            patientCase.duration ||
            "",

          severity:
            patientCase.severity ||
            "",

          additionalInfo:
            patientCase.additionalInfo ||
            "",
        },

        symptomAnalysis,

        medicalImaging: {
          MRI:
            mriInformation,

          XRay:
            xrayInformation,
        },

        selectedHospital:
          hospitalInformation,

        prescription:
          prescriptionInformation,

        medicines,
      };

      // ==================================================
      // DEBUG INFORMATION
      // ==================================================

      console.log(
        "------------------------------------------"
      );

      console.log(
        "PATIENT CASE ID:",
        patientCase._id.toString()
      );

      console.log(
        "SYMPTOMS:",
        symptoms
      );

      console.log(
        "MRI:",
        mriInformation
      );

      console.log(
        "X-RAY:",
        xrayInformation
      );

      console.log(
        "HOSPITAL:",
        hospitalInformation
      );

      console.log(
        "PRESCRIPTION:",
        prescriptionInformation
      );

      console.log(
        "MEDICINES:",
        medicines.length
      );

      console.log(
        "------------------------------------------"
      );

      // ==================================================
      // GENERAL RECOMMENDATIONS
      // ==================================================

      console.log(
        "Generating general recommendations..."
      );

      const generalResult =
        await processRecommendations(
          completePatientInfo,
          symptoms,
          previousAnalysis
        );

      // ==================================================
      // HEALTH CONDITION FOR DIET
      // ==================================================

      let healthCondition =
        "";

      if (
        mriInformation?.prediction
      ) {
        healthCondition =
          mriInformation.prediction;
      } else if (
        xrayInformation?.prediction
      ) {
        healthCondition =
          xrayInformation.prediction;
      } else if (
        symptomAnalysis
      ) {
        healthCondition =
          cleanText(
            symptomAnalysis
          );
      }

      // ==================================================
      // DIET RECOMMENDATIONS
      // ==================================================

      console.log(
        "Generating diet recommendations..."
      );

      const dietResult =
        await processDietRecommendations(
          completePatientInfo,
          healthCondition,
          symptoms
        );

      // ==================================================
      // EXTRACT GENERAL RECOMMENDATIONS
      // ==================================================

      const generalRecommendations =
        extractRecommendationArray(
          generalResult?.recommendations
        );

      // ==================================================
      // EXTRACT DIET RECOMMENDATIONS
      // ==================================================

      const dietRecommendations =
        extractRecommendationArray(
          dietResult?.recommendations
        );

      // ==================================================
      // SAVE SIMPLE RECOMMENDATIONS
      // ==================================================

      patientCase.recommendations =
        generalRecommendations
          .map(
            (item) => {
              if (
                typeof item ===
                "string"
              ) {
                return item;
              }

              return (
                item?.description ||
                item?.recommendation ||
                item?.text ||
                item?.title ||
                ""
              );
            }
          )
          .filter(Boolean);

      // ==================================================
      // IMPORTANT:
      // DO NOT COMPLETE THE CASE HERE
      // ==================================================
      //
      // Hospital selection already moves:
      //
      // Hospital
      //    ↓
      // Prescription
      //    ↓
      // Medicine
      //    ↓
      // Complete
      //
      // Therefore recommendations should NOT change
      // the workflow status to "completed".
      // ==================================================

      console.log(
        "Current case status:",
        patientCase.status
      );

      // ==================================================
      // SAVE
      // ==================================================

      await patientCase.save();

      console.log(
        "Personalized recommendations saved."
      );

      // ==================================================
      // RESPONSE
      // ==================================================

      return res.status(200).json({
        success: true,

        message:
          "Personalized healthcare recommendations generated successfully.",

        caseId:
          patientCase._id,

        recommendations:
          generalRecommendations,

        dietRecommendations,

        general:
          generalResult,

        diet:
          dietResult,

        patientCase,

        status:
          patientCase.status,

        nextStep:
          patientCase.nextStep,

        disclaimer:
          "AI-assisted healthcare information only. Not a clinical diagnosis or prescription. Always consult a qualified healthcare professional.",
      });
    } catch (error) {
      console.error(
        "=========================================="
      );

      console.error(
        "PERSONALIZED RECOMMENDATION CONTROLLER ERROR"
      );

      console.error(
        error
      );

      console.error(
        "=========================================="
      );

      next(error);
    }
  };

module.exports = {
  generateRecommendationsController,
};