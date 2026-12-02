// const { geminiModel } = require("../config/gemini");

// const generateGeminiResponse = async (prompt) => {
//   try {
//     if (!prompt || typeof prompt !== "string") {
//       throw new Error("Prompt is required");
//     }

//     const result = await geminiModel.generateContent(prompt);

//     const response = result.response;
//     const text = response.text();

//     return text;
//   } catch (error) {
//     console.error("Gemini API Error:", error.message);

//     throw new Error("Failed to generate response from Gemini API");
//   }
// };

// const analyzeMedicalReport = async (reportText, patientInfo = {}) => {
//   const prompt = `
// You are an AI healthcare assistant.

// Analyze the following medical report and explain it in simple language.

// Patient Information:
// ${JSON.stringify(patientInfo, null, 2)}

// Medical Report:
// ${reportText}

// Provide:

// 1. Report Summary
// 2. Important Findings
// 3. Abnormal Findings
// 4. Possible Meaning
// 5. Questions to Ask the Doctor
// 6. Recommended Follow-up

// IMPORTANT:
// - Do not provide a definitive diagnosis.
// - Do not prescribe medicines.
// - Do not replace a doctor or radiologist.
// - Do not invent information.
// - Clearly mention that professional medical review is required.
// `;

//   return await generateGeminiResponse(prompt);
// };

// module.exports = {
//   generateGeminiResponse,
//   analyzeMedicalReport,
// };

const { geminiModel } = require("../config/gemini");
const fs = require("fs");

// ==========================================
// GENERATE TEXT RESPONSE
// ==========================================

const generateGeminiResponse = async (prompt) => {
  try {
    if (!prompt || typeof prompt !== "string") {
      throw new Error("Prompt is required");
    }

    const result = await geminiModel.generateContent(prompt);

    const response = result.response;

    return response.text();
  } catch (error) {
    console.error(
      "Gemini API Error:",
      error.message
    );

    throw new Error(
      "Failed to generate response from Gemini API"
    );
  }
};

// ==========================================
// ANALYZE IMAGE WITH GEMINI
// ==========================================

const analyzeGeminiImage = async (
  imagePath,
  mimeType,
  prompt
) => {
  try {
    if (!imagePath) {
      throw new Error("Image path is required");
    }

    if (!fs.existsSync(imagePath)) {
      throw new Error("Image file not found");
    }

    const imageBuffer =
      fs.readFileSync(imagePath);

    const imageBase64 =
      imageBuffer.toString("base64");

    const imagePart = {
      inlineData: {
        data: imageBase64,
        mimeType: mimeType,
      },
    };

    const result =
      await geminiModel.generateContent([
        prompt,
        imagePart,
      ]);

    const response =
      result.response;

    return response.text();

  } catch (error) {
    console.error(
      "Gemini Image Analysis Error:",
      error.message
    );

    throw new Error(
      "Failed to analyze image with Gemini"
    );
  }
};

// ==========================================
// ANALYZE MEDICAL REPORT TEXT
// ==========================================

const analyzeMedicalReport = async (
  reportText,
  patientInfo = {}
) => {

  const prompt = `
You are an AI healthcare assistant helping explain a medical report.

Analyze the medical report below and explain it in simple,
patient-friendly language.

IMPORTANT SAFETY RULES:
- This is an AI-assisted research/demo system.
- Do NOT provide a definitive diagnosis.
- Do NOT prescribe medicines.
- Do NOT recommend changing medication.
- Do NOT invent information.
- Explain only information supported by the report.
- A qualified healthcare professional must review the report.
- Clearly identify urgent warning signs when appropriate.

PATIENT INFORMATION:
${JSON.stringify(
  patientInfo,
  null,
  2
)}

MEDICAL REPORT:
${reportText}

Provide the response using these sections:

1. Report Summary
2. Important Findings
3. Abnormal Findings
4. Possible Meaning
5. Questions to Ask the Doctor
6. Recommended Follow-up
7. Important Limitations

Use simple language that a patient can understand.

End with:

"AI-assisted analysis only. Not a clinical diagnosis."
`;

  return await generateGeminiResponse(
    prompt
  );
};

// ==========================================
// ANALYZE IMAGE MEDICAL REPORT
// ==========================================

const analyzeMedicalReportImage = async (
  imagePath,
  mimeType,
  patientInfo = {}
) => {

  const prompt = `
You are an AI healthcare assistant helping explain
a medical report shown in the uploaded image.

Carefully read the medical report image.

Extract only information that is clearly visible.

IMPORTANT SAFETY RULES:

- This is an AI-assisted research/demo system.
- Do NOT provide a definitive diagnosis.
- Do NOT prescribe medicines.
- Do NOT recommend changing medication.
- Do NOT invent missing values.
- Do NOT guess unreadable text.
- Explain only information supported by the image.
- A qualified healthcare professional must review the report.
- Clearly identify urgent warning signs when appropriate.

PATIENT INFORMATION:

${JSON.stringify(
  patientInfo,
  null,
  2
)}

Analyze the uploaded medical report and provide:

1. Report Summary
2. Important Findings
3. Abnormal Findings
4. Possible Meaning
5. Questions to Ask the Doctor
6. Recommended Follow-up
7. Important Limitations

Use simple language that a patient can understand.

If a value or text cannot be read clearly,
say "Not clearly readable" instead of guessing.

End with:

"AI-assisted analysis only. Not a clinical diagnosis."
`;

  return await analyzeGeminiImage(
    imagePath,
    mimeType,
    prompt
  );
};





const extractTextFromMedicalImage = async (
  imagePath
) => {
  try {
    console.log(
      "Reading medical image:",
      imagePath
    );

    const imageBuffer =
      fs.readFileSync(imagePath);

    const base64Image =
      imageBuffer.toString("base64");

    const extension =
      imagePath
        .split(".")
        .pop()
        .toLowerCase();

    let mimeType = "image/jpeg";

    if (extension === "png") {
      mimeType = "image/png";
    } else if (extension === "webp") {
      mimeType = "image/webp";
    } else if (
      extension === "jpg" ||
      extension === "jpeg"
    ) {
      mimeType = "image/jpeg";
    }

    const prompt = `
You are a medical document OCR assistant.

Extract all readable text from this medical report image.

Return ONLY the extracted text.

Do not diagnose the patient.

Do not add explanations.

Preserve:
- Patient information
- Test names
- Values
- Units
- Reference ranges
- Doctor comments
- Dates
- Findings
- Impression
- Recommendations

If some text is unreadable, skip it rather than inventing information.
`;

    const modelsToTry = [
      process.env.GEMINI_PRIMARY_MODEL || process.env.GEMINI_MODEL || "gemini-2.5-flash",
      process.env.GEMINI_BACKUP_MODEL || "gemini-3.6-flash",
    ].filter(Boolean);

    let lastError = null;

    for (const modelToUse of modelsToTry) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelToUse}:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: prompt,
                    },
                    {
                      inline_data: {
                        mime_type: mimeType,
                        data: base64Image,
                      },
                    },
                  ],
                },
              ],
            }),
          }
        );

        const data = await response.json();

        if (response.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
          return data.candidates[0].content.parts[0].text;
        }

        if (!response.ok) {
          lastError = new Error(data?.error?.message || `Gemini OCR failed on ${modelToUse}`);
          console.warn(`[Gemini OCR] Model "${modelToUse}" failed (${response.status}). Trying next...`);
        }
      } catch (err) {
        lastError = err;
        console.warn(`[Gemini OCR] Model "${modelToUse}" network error:`, err.message);
      }
    }

    if (lastError) {
      throw lastError;
    }

    const extractedText =
      data?.candidates?.[0]
        ?.content?.parts
        ?.map(
          (part) =>
            part.text || ""
        )
        .join("\n")
        .trim();

    if (!extractedText) {
      throw new Error(
        "Gemini did not extract any text."
      );
    }

    return extractedText;
  } catch (error) {
    console.error(
      "Image OCR error:",
      error
    );

    throw error;
  }
};

// ==========================================
// ANALYZE PRESCRIPTION
// ==========================================


const path = require("path");

/*
==========================================
PRESCRIPTION IMAGE ANALYSIS
==========================================
*/

const analyzePrescription = async ({
  imagePath,
  prescriptionText = "",
  doctorName = "",
  hospitalName = "",
}) => {
  try {
    console.log("==========================================");
    console.log("PRESCRIPTION GEMINI ANALYSIS");
    console.log("==========================================");

    if (!imagePath || !fs.existsSync(imagePath)) {
      throw new Error(
        "Prescription image was not found on the server."
      );
    }

    console.log("Prescription image:", imagePath);

    const extension = path
      .extname(imagePath)
      .toLowerCase();

    let mimeType = "image/jpeg";

    if (extension === ".png") {
      mimeType = "image/png";
    } else if (extension === ".webp") {
      mimeType = "image/webp";
    } else if (extension === ".jpg" || extension === ".jpeg") {
      mimeType = "image/jpeg";
    }

    const imageBuffer = fs.readFileSync(imagePath);

    const imageBase64 = imageBuffer.toString("base64");

    console.log("Image loaded successfully");
    console.log("MIME type:", mimeType);
    console.log("Image size:", imageBuffer.length);

    const prompt = `
You are a medical prescription OCR and organization assistant.

IMPORTANT:
The prescription image is attached directly to this request.

Carefully inspect the prescription image.

The handwriting may be difficult to read.

Extract ONLY information that can reasonably be read from the prescription.

Do NOT invent or guess medicine names.

If a medicine name is unclear, write:
"Unclear - verify with doctor/pharmacist"

If dosage, frequency, duration, or instructions are unclear,
write:
"Not specified"

========================================
PRESCRIPTION INFORMATION
========================================

Doctor name provided by user:
${doctorName || "Not provided"}

Hospital / Clinic provided by user:
${hospitalName || "Not provided"}

Additional extracted text:
${prescriptionText || "None"}

========================================
RETURN ONLY VALID JSON
========================================

{
  "doctorName": "Doctor name",
  "hospitalName": "Hospital or clinic name",
  "prescriptionDate": "Date",
  "patientName": "Patient name if visible",
  "patientAge": "Age if visible",
  "patientSex": "Sex if visible",
  "summary": "Short summary",
  "medicines": [
    {
      "medicineName": "Medicine name",
      "dosage": "Dosage",
      "frequency": "Frequency",
      "duration": "Duration",
      "instructions": "Instructions"
    }
  ],
  "warnings": [
    "Important information that should be verified"
  ],
  "recommendations": [
    "General recommendations"
  ]
}

========================================
STRICT RULES
========================================

1. Read the attached image directly.
2. Extract handwritten medicines when reasonably readable.
3. Do not return an empty medicines array if medicines are visibly present.
4. Do not hallucinate medicine names.
5. Preserve the spelling as written when possible.
6. Do not prescribe anything.
7. Do not change dosage.
8. Do not recommend starting or stopping medication.
9. This is an AI-assisted extraction, not medical advice.
`;

    /*
    ==========================================
    SEND IMAGE + PROMPT TO GEMINI
    ==========================================
    */

    const result =
      await geminiModel.generateContent([
        {
          inlineData: {
            mimeType: mimeType,
            data: imageBase64,
          },
        },
        prompt,
      ]);

    let responseText = result.response.text();

    console.log("Raw Gemini response:");
    console.log(responseText);

    /*
    ==========================================
    CLEAN JSON
    ==========================================
    */

    responseText = responseText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let parsedResult;

    try {
      parsedResult = JSON.parse(responseText);
    } catch (jsonError) {
      console.error(
        "Prescription JSON parse error:",
        jsonError
      );

      /*
      Try to recover JSON if Gemini returned
      extra text around the JSON.
      */

      const start = responseText.indexOf("{");
      const end = responseText.lastIndexOf("}");

      if (start !== -1 && end !== -1) {
        const jsonString = responseText.substring(
          start,
          end + 1
        );

        try {
          parsedResult = JSON.parse(jsonString);
        } catch (secondError) {
          parsedResult = {
            doctorName:
              doctorName || "Not specified",

            hospitalName:
              hospitalName || "Not specified",

            prescriptionDate:
              "Not specified",

            patientName:
              "Not specified",

            patientAge:
              "Not specified",

            patientSex:
              "Not specified",

            summary: responseText,

            medicines: [],

            warnings: [
              "Prescription could not be structured automatically. Please verify the original prescription.",
            ],

            recommendations: [],
          };
        }
      } else {
        parsedResult = {
          doctorName:
            doctorName || "Not specified",

          hospitalName:
            hospitalName || "Not specified",

          prescriptionDate:
            "Not specified",

          patientName:
            "Not specified",

          patientAge:
            "Not specified",

          patientSex:
            "Not specified",

          summary: responseText,

          medicines: [],

          warnings: [],

          recommendations: [],
        };
      }
    }

    /*
    ==========================================
    NORMALIZE RESULT
    ==========================================
    */

    if (!Array.isArray(parsedResult.medicines)) {
      parsedResult.medicines = [];
    }

    if (!Array.isArray(parsedResult.warnings)) {
      parsedResult.warnings = [];
    }

    if (!Array.isArray(parsedResult.recommendations)) {
      parsedResult.recommendations = [];
    }

    /*
    ==========================================
    REMOVE INVALID MEDICINE OBJECTS
    ==========================================
    */

    parsedResult.medicines =
      parsedResult.medicines
        .filter((medicine) => medicine)
        .map((medicine) => ({
          medicineName:
            medicine.medicineName ||
            "Unclear - verify with doctor/pharmacist",

          dosage:
            medicine.dosage ||
            "Not specified",

          frequency:
            medicine.frequency ||
            "Not specified",

          duration:
            medicine.duration ||
            "Not specified",

          instructions:
            medicine.instructions ||
            "Not specified",
        }));

    console.log(
      "Medicines detected:",
      parsedResult.medicines.length
    );

    console.log(
      JSON.stringify(
        parsedResult.medicines,
        null,
        2
      )
    );

    console.log(
      "Prescription Gemini analysis completed."
    );

    return parsedResult;

  } catch (error) {
    console.error(
      "Prescription Gemini error:",
      error
    );

    throw error;
  }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  generateGeminiResponse,
  analyzeGeminiImage,
  analyzeMedicalReport,
  extractTextFromMedicalImage,
  analyzeMedicalReportImage,
  analyzePrescription
};