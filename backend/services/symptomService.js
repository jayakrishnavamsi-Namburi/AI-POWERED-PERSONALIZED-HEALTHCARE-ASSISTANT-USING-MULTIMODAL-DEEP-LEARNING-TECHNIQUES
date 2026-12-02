const {
  analyzeSymptoms,
} = require("./geminiFriendService");

// ==========================================
// PROCESS PATIENT SYMPTOMS
// ==========================================

const processSymptoms = async (
  symptoms,
  patientInfo = {}
) => {
  try {
    if (
      !symptoms ||
      typeof symptoms !== "string" ||
      symptoms.trim().length === 0
    ) {
      throw new Error("Symptoms are required");
    }

    console.log(
      "Starting symptom analysis..."
    );

    const result = await analyzeSymptoms(
      symptoms,
      patientInfo
    );

    console.log(
      "Symptom analysis completed."
    );

    return {
      success: true,

      symptoms: symptoms.trim(),

      analysis: result,

      aiProvider: "friend_gemini",

      disclaimer:
        "AI-assisted health information only. Not a clinical diagnosis. Consult a qualified healthcare professional for medical advice.",
    };
  } catch (error) {
    console.error(
      "Symptom Service Error:",
      error.message
    );

    throw error;
  }
};

module.exports = {
  processSymptoms,
};