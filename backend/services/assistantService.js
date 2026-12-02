const FamilyMember = require("../models/FamilyMember");
const MedicalReport = require("../models/MedicalReport");
const Prescription = require("../models/Prescription");
const Analysis = require("../models/Analysis");
const HospitalVisit = require("../models/HospitalVisit");
const User = require("../models/User");
const { patientChat } = require("./geminiFriendService");

// ==========================================
// PATIENT ASSISTANT WITH FULL MEDICAL MEMORY
// ==========================================

const processPatientMessage = async (
  userId,
  message,
  conversationHistory = [],
  patientId = null
) => {
  try {
    if (
      !message ||
      typeof message !== "string" ||
      message.trim().length === 0
    ) {
      throw new Error("Message is required");
    }

    // 1. Resolve target patient
    let targetPatient = null;
    if (patientId) {
      targetPatient = await FamilyMember.findOne({
        _id: patientId,
        user: userId,
        isActive: true,
      });
    }

    if (!targetPatient) {
      const user = await User.findById(userId);
      if (user?.activePatientId) {
        targetPatient = await FamilyMember.findOne({
          _id: user.activePatientId,
          user: userId,
          isActive: true,
        });
      }
    }

    if (!targetPatient) {
      targetPatient = await FamilyMember.findOne({
        user: userId,
        isActive: true,
      }).sort({ isSelf: -1, createdAt: 1 });
    }

    // 2. Fetch medical memory records for target patient
    const patientFilter = targetPatient
      ? { user: userId, $or: [{ patientId: targetPatient._id }, { patientId: { $exists: false } }] }
      : { user: userId };

    const [reports, prescriptions, analyses, visits] = await Promise.all([
      MedicalReport.find(patientFilter).sort({ createdAt: -1 }).limit(5),
      Prescription.find(patientFilter).sort({ createdAt: -1 }).limit(5),
      Analysis.find(patientFilter).sort({ createdAt: -1 }).limit(5),
      targetPatient
        ? HospitalVisit.find({ user: userId, patientId: targetPatient._id }).sort({ visitDate: -1 }).limit(5)
        : [],
    ]);

    // 3. Assemble structured patient medical memory
    const medicalMemory = {
      patientProfile: targetPatient
        ? {
            name: targetPatient.fullName,
            relationship: targetPatient.relationship,
            age: targetPatient.age,
            gender: targetPatient.gender,
            bloodGroup: targetPatient.bloodGroup,
            heightCm: targetPatient.height,
            weightKg: targetPatient.weight,
            bmi: targetPatient.bmi,
            allergies: targetPatient.allergies || [],
            existingConditions: targetPatient.existingConditions || [],
            currentMedications: targetPatient.currentMedications || [],
            previousSurgeries: targetPatient.previousSurgeries || [],
            familyMedicalHistory: targetPatient.familyMedicalHistory || [],
          }
        : {
            name: "Patient",
          },
      recentReports: reports.map((r) => ({
        fileName: r.fileName,
        type: r.reportType,
        date: r.createdAt,
        extractedSummary: r.extractedText ? r.extractedText.slice(0, 300) : "No OCR text",
      })),
      recentXrays: analyses
        .filter((a) => a.analysisType === "xray")
        .map((a) => ({
          date: a.createdAt,
          prediction: a.prediction,
          confidence: a.confidence,
          summary: a.summary,
        })),
      recentMRIs: analyses
        .filter((a) => a.analysisType === "mri")
        .map((a) => ({
          date: a.createdAt,
          classification: a.prediction,
          confidence: a.confidence,
          summary: a.summary,
        })),
      recentPrescriptions: prescriptions.map((p) => ({
        doctor: p.doctorName,
        hospital: p.hospitalName,
        date: p.prescriptionDate || p.createdAt,
        medicines: p.medicines?.map((m) => `${m.medicineName} (${m.dosage || ""}, ${m.frequency || ""})`) || [],
      })),
      recentHospitalVisits: visits.map((v) => ({
        hospital: v.hospitalName,
        doctor: v.doctorName,
        date: v.visitDate,
        reason: v.visitReason,
        diagnosis: v.diagnosis,
        treatment: v.treatment,
      })),
    };

    console.log(
      `Processing AI assistant message for patient: ${medicalMemory.patientProfile.name}`
    );

    // 4. Send to patientChat with properly ordered parameters and full medical memory
    const response = await patientChat(
      message.trim(),
      medicalMemory,
      conversationHistory
    );

    return {
      success: true,
      reply: response,
      response,
      userMessage: message.trim(),
      patientName: medicalMemory.patientProfile.name,
      aiProvider: "friend_gemini",
      disclaimer:
        "AI-assisted health information only. Not a clinical diagnosis or medical prescription. Always consult a qualified healthcare professional.",
    };
  } catch (error) {
    console.error("Assistant Service Error:", error.message);
    throw error;
  }
};

module.exports = {
  processPatientMessage,
};
