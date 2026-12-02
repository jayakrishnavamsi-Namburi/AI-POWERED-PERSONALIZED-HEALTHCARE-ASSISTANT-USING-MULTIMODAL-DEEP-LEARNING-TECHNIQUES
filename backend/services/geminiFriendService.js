// const { friendGeminiModel: geminiModel } = require("../config/gemini");

// // ==========================================
// // GENERATE GEMINI RESPONSE
// // ==========================================

// const generateFriendGeminiResponse = async (prompt) => {
//   try {
//     if (!prompt || typeof prompt !== "string") {
//       throw new Error("Prompt is required");
//     }

//     console.log("Sending request to Gemini...");

//     const result = await geminiModel.generateContent(prompt);

//     const response = result.response;
//     const text = response.text();

//     if (!text) {
//       throw new Error("Gemini returned an empty response");
//     }

//     console.log("Gemini response received.");

//     return text;
//   } catch (error) {
//     console.error(
//       "Friend Gemini API Error:",
//       error.message
//     );

//     throw new Error(
//       "Failed to generate response from Gemini API"
//     );
//   }
// };

// // ==========================================
// // ANALYZE PATIENT SYMPTOMS
// // ==========================================

// const analyzeSymptoms = async (
//   symptoms,
//   patientInfo = {}
// ) => {
//   try {
//     if (
//       !symptoms ||
//       typeof symptoms !== "string" ||
//       symptoms.trim().length === 0
//     ) {
//       throw new Error("Symptoms are required");
//     }

//     const safePatientInfo = {
//       age: patientInfo.age || null,
//       gender: patientInfo.gender || null,
//       existingConditions:
//         patientInfo.existingConditions || [],
//       allergies:
//         patientInfo.allergies || [],
//     };

//     const prompt = `
// You are a friendly AI healthcare assistant.

// Your job is to help the patient understand their symptoms
// in simple and clear language.

// PATIENT INFORMATION:
// ${JSON.stringify(safePatientInfo, null, 2)}

// PATIENT SYMPTOMS:
// ${symptoms.trim()}

// Analyze the symptoms and provide:

// 1. Symptom Summary
// - Briefly summarize what the patient reported.

// 2. Possible Causes
// - Give a few possible causes or conditions that can sometimes
//   be associated with these symptoms.
// - Do not claim that the patient definitely has any condition.

// 3. Warning Signs
// - Mention important warning signs that may require urgent
//   medical attention.

// 4. General Guidance
// - Give safe, general health guidance.
// - Do not prescribe medicines.
// - Do not recommend changing or stopping medicines.

// 5. Questions for a Doctor
// - Give useful questions the patient can ask a healthcare professional.

// 6. Recommended Next Step
// - Explain whether the patient should consider routine,
//   soon, or urgent medical evaluation based only on the
//   information provided.

// IMPORTANT SAFETY RULES:

// - Do NOT provide a definitive diagnosis.
// - Do NOT prescribe medication.
// - Do NOT recommend medication dosage.
// - Do NOT tell the patient to stop medication.
// - Do NOT invent patient information.
// - Clearly state uncertainty when appropriate.
// - Encourage professional medical evaluation.
// - If symptoms could indicate an emergency, clearly advise
//   seeking urgent medical care.

// Use simple, patient-friendly language.

// End your response with:

// "AI-assisted health information only. Not a clinical diagnosis.
// Please consult a qualified healthcare professional."
// `;

//     return await generateFriendGeminiResponse(prompt);
//   } catch (error) {
//     console.error(
//       "Symptom Gemini Analysis Error:",
//       error.message
//     );

//     throw error;
//   }
// };

// // ==========================================
// // EXPORTS
// // ==========================================

// module.exports = {
//   generateFriendGeminiResponse,
//   analyzeSymptoms,
// };





const { friendGeminiModel: geminiModel } = require("../config/gemini");

// ==========================================
// GENERATE GEMINI RESPONSE
// ==========================================

const generateFriendGeminiResponse = async (prompt) => {
  try {
    if (!prompt || typeof prompt !== "string") {
      throw new Error("Prompt is required");
    }

    console.log("Sending request to Gemini...");

    const result = await geminiModel.generateContent(prompt);

    const response = result.response;
    const text = response.text();

    if (!text) {
      throw new Error("Gemini returned an empty response");
    }

    console.log("Gemini response received.");

    return text;
  } catch (error) {
    console.error(
      "Friend Gemini API Error:",
      error.message
    );

    throw new Error(
      "Failed to generate response from Gemini API"
    );
  }
};

// ==========================================
// ANALYZE PATIENT SYMPTOMS
// ==========================================

const analyzeSymptoms = async (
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

    const safePatientInfo = {
      age: patientInfo.age || null,
      gender: patientInfo.gender || null,
      existingConditions:
        patientInfo.existingConditions || [],
      allergies:
        patientInfo.allergies || [],
    };

    const prompt = `
You are a friendly AI healthcare assistant.

Help the patient understand their symptoms in simple language.

PATIENT INFORMATION:
${JSON.stringify(safePatientInfo, null, 2)}

PATIENT SYMPTOMS:
${symptoms.trim()}

Provide:

1. Symptom Summary
2. Possible Causes
3. Warning Signs
4. General Guidance
5. Questions for a Doctor
6. Recommended Next Step

IMPORTANT SAFETY RULES:

- Do NOT provide a definitive diagnosis.
- Do NOT prescribe medicines.
- Do NOT provide medication dosage.
- Do NOT tell the patient to stop or change medication.
- Do NOT invent patient information.
- Clearly explain uncertainty.
- Encourage professional medical evaluation.
- Clearly identify emergency warning signs.

Use simple, patient-friendly language.

End with:

"AI-assisted health information only. Not a clinical diagnosis.
Please consult a qualified healthcare professional."
`;

    return await generateFriendGeminiResponse(prompt);
  } catch (error) {
    console.error(
      "Symptom Gemini Analysis Error:",
      error.message
    );

    throw error;
  }
};

// ==========================================
// GENERAL HEALTH RECOMMENDATIONS
// ==========================================

const generateRecommendations = async (
  patientInfo = {},
  symptoms = "",
  previousAnalysis = ""
) => {
  try {
    const safePatientInfo = {
      age: patientInfo.age || null,
      gender: patientInfo.gender || null,
      existingConditions:
        patientInfo.existingConditions || [],
      allergies:
        patientInfo.allergies || [],
    };

    const prompt = `
You are a friendly AI healthcare assistant.

Provide general health guidance based on the available
patient information.

PATIENT INFORMATION:
${JSON.stringify(safePatientInfo, null, 2)}

CURRENT SYMPTOMS:
${symptoms || "No symptoms provided"}

PREVIOUS ANALYSIS:
${previousAnalysis || "No previous analysis provided"}

Provide:

1. General Health Guidance
2. Lifestyle Recommendations
3. Rest and Hydration Guidance
4. General Self-Care Suggestions
5. When to Contact a Doctor
6. Warning Signs Requiring Urgent Medical Attention
7. Questions to Discuss With a Doctor

IMPORTANT SAFETY RULES:

- Do NOT provide a definitive diagnosis.
- Do NOT prescribe medication.
- Do NOT provide medication dosage.
- Do NOT recommend starting, stopping, or changing medication.
- Do NOT invent medical history.
- Keep recommendations general and safe.
- Encourage professional medical evaluation when appropriate.

Use simple patient-friendly language.

End with:

"AI-assisted general health information only.
Not a clinical diagnosis or prescription."
`;

    return await generateFriendGeminiResponse(prompt);
  } catch (error) {
    console.error(
      "General Recommendation Gemini Error:",
      error.message
    );

    throw error;
  }
};

// ==========================================
// DIET RECOMMENDATIONS
// ==========================================

const generateDietRecommendations = async (
  patientInfo = {},
  healthCondition = "",
  symptoms = ""
) => {
  try {
    const safePatientInfo = {
      age: patientInfo.age || null,
      gender: patientInfo.gender || null,
      existingConditions:
        patientInfo.existingConditions || [],
      allergies:
        patientInfo.allergies || [],
    };

    const prompt = `
You are a friendly AI healthcare assistant providing
general nutritional information.

PATIENT INFORMATION:
${JSON.stringify(safePatientInfo, null, 2)}

HEALTH CONDITION:
${healthCondition || "No confirmed condition provided"}

SYMPTOMS:
${symptoms || "No symptoms provided"}

Provide:

1. General Food Guidance
2. Foods That May Be Suitable
3. Foods or Drinks to Limit
4. Hydration Guidance
5. Simple Meal Ideas
6. When Professional Nutritional Advice Is Needed

IMPORTANT SAFETY RULES:

- Do NOT prescribe a medical diet.
- Do NOT claim that food can cure a disease.
- Do NOT recommend unsafe restrictive diets.
- Do NOT invent medical conditions.
- Consider the provided allergies and existing conditions.
- Keep recommendations general.
- Encourage consultation with a doctor or registered dietitian
  for condition-specific dietary advice.

Use simple and practical language.

End with:

"AI-assisted general nutritional information only.
Consult a qualified doctor or registered dietitian for
personalized medical nutrition advice."
`;

    return await generateFriendGeminiResponse(prompt);
  } catch (error) {
    console.error(
      "Diet Recommendation Gemini Error:",
      error.message
    );

    throw error;
  }
};


// ==========================================
// MEDICINE INFORMATION
// ==========================================

const getMedicineInformation = async (
  medicineName,
  patientInfo = {}
) => {
  try {
    if (
      !medicineName ||
      typeof medicineName !== "string" ||
      medicineName.trim().length === 0
    ) {
      throw new Error("Medicine name is required");
    }

    const safePatientInfo = {
      age: patientInfo.age || null,
      gender: patientInfo.gender || null,
      existingConditions:
        patientInfo.existingConditions || [],
      allergies:
        patientInfo.allergies || [],
    };

    const prompt = `
You are a friendly AI healthcare information assistant.

Provide general, educational information about the medicine
provided below.

MEDICINE:
${medicineName.trim()}

PATIENT INFORMATION:
${JSON.stringify(safePatientInfo, null, 2)}

Provide the following sections:

1. Medicine Name
2. General Purpose
3. Common Uses
4. General Precautions
5. Common Side Effects
6. Important Warnings
7. When to Contact a Doctor
8. Questions to Ask a Healthcare Professional

IMPORTANT SAFETY RULES:

- Do NOT prescribe this medicine.
- Do NOT recommend a personalized dosage.
- Do NOT tell the patient to start or stop the medicine.
- Do NOT claim that the medicine is appropriate for this patient.
- Do NOT diagnose the patient.
- Do NOT invent information.
- Consider allergies and existing conditions when explaining
  general precautions.
- Clearly state that a doctor or pharmacist should confirm
  whether the medicine is appropriate.

Use simple, patient-friendly language.

End with:

"AI-assisted medicine information only. Not a prescription
or medical diagnosis. Consult a qualified healthcare
professional or pharmacist."
`;

    return await generateFriendGeminiResponse(prompt);
  } catch (error) {
    console.error(
      "Medicine Information Gemini Error:",
      error.message
    );

    throw error;
  }
};


// ==========================================
// PATIENT ASSISTANT CHAT
// ==========================================

const patientChat = async (
  message,
  patientInfo = {},
  conversationHistory = []
) => {
  try {
    if (
      !message ||
      typeof message !== "string" ||
      message.trim().length === 0
    ) {
      throw new Error("Message is required");
    }

    const safeHistory = Array.isArray(conversationHistory)
      ? conversationHistory.slice(-10)
      : [];

    const prompt = `
You are HealthAI Pulse, a compassionate, highly knowledgeable AI clinical healthcare assistant.

You have authorized access to the patient's verified medical record and memory below. Use this context to answer their questions accurately, explain their reports or imaging results in patient-friendly terms, compare previous and latest scans when requested, and provide safe health education.

PATIENT CLINICAL MEMORY & PROFILE:
${JSON.stringify(patientInfo, null, 2)}

CONVERSATION HISTORY:
${JSON.stringify(safeHistory, null, 2)}

CURRENT PATIENT MESSAGE:
${message.trim()}

INSTRUCTIONS:
1. When asked about their medical history, conditions, medications, or reports, reference the specific records from their clinical memory above.
2. When asked to explain or compare scans (e.g. MRI brain tumor predictions or X-Ray fracture evaluations), explain the findings, dates, and significance clearly.
3. If the user mentions emergency red-flag symptoms (e.g., severe chest pain, sudden numbness/paralysis, difficulty breathing, coughing blood), immediately urge them to contact emergency medical services (911 or local emergency room).
4. Strictly observe clinical boundaries:
   - Do NOT provide a definitive medical diagnosis.
   - Do NOT prescribe or modify medication dosages.
   - Remind the patient that AI predictions and document analyses must be reviewed by their attending physician.

Format your response cleanly using markdown with clear headings, bullet points, and an encouraging, empathetic tone.

End with:
"AI-assisted health information only. Not a clinical diagnosis. Please consult a qualified physician for clinical evaluation."
`;

    return await generateFriendGeminiResponse(prompt);
  } catch (error) {
    console.error(
      "Patient Chat Gemini Error:",
      error.message
    );

    throw error;
  }
};


// ==========================================
// PRESCRIPTION ANALYSIS
// ==========================================

const analyzePrescription = async (
  prescriptionText
) => {
  const prompt = `
You are a healthcare information assistant.

Analyze the following prescription text and extract
the information in a structured, easy-to-understand way.

IMPORTANT:
- Do not prescribe medicines.
- Do not change the doctor's prescription.
- Do not recommend starting or stopping medication.
- Extract only information present in the prescription.
- If something is unclear, say "Not clearly specified".
- This is for educational/information purposes only.

PRESCRIPTION TEXT:
${prescriptionText}

Provide:

1. Doctor Name
2. Hospital/Clinic Name
3. Prescription Date
4. Medicines

For every medicine provide:
- Medicine Name
- Dosage
- Frequency
- Duration
- Instructions

5. Important Notes
6. General Safety Information

If the prescription contains unclear information,
clearly mention it instead of guessing.

End with:

"AI-assisted prescription information only.
Do not change or follow medication instructions
without consulting your doctor or pharmacist."
`;

  return await generateText(prompt);
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  generateFriendGeminiResponse,
  analyzeSymptoms,
  generateRecommendations,
  generateDietRecommendations,
  getMedicineInformation,
  patientChat,
  analyzePrescription
};