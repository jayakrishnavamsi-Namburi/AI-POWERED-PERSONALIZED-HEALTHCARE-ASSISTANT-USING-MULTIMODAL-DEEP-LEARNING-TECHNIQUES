// // const Prescription = require("../models/Prescription");

// // const {
// //   analyzePrescription,
// // } = require("./geminiFriendService");

// // // ==========================================
// // // CREATE PRESCRIPTION
// // // ==========================================

// // const createPrescription = async (userId, data) => {
// //   const {
// //     doctorName,
// //     hospitalName,
// //     prescriptionFile,
// //     prescriptionText,
// //     medicines,
// //     prescriptionDate,
// //   } = data;

// //   if (
// //     !medicines ||
// //     !Array.isArray(medicines) ||
// //     medicines.length === 0
// //   ) {
// //     throw new Error(
// //       "At least one medicine is required"
// //     );
// //   }

// //   const prescription =
// //     await Prescription.create({
// //       user: userId,
// //       doctorName,
// //       hospitalName,
// //       prescriptionFile,
// //       prescriptionText,
// //       medicines,
// //       prescriptionDate,
// //     });

// //   return prescription;
// // };

// // // ==========================================
// // // ANALYZE PRESCRIPTION WITH FRIEND GEMINI
// // // ==========================================

// // const analyzePrescriptionWithAI = async (
// //   prescriptionText
// // ) => {
// //   if (
// //     !prescriptionText ||
// //     prescriptionText.trim().length === 0
// //   ) {
// //     throw new Error(
// //       "Prescription text is required"
// //     );
// //   }

// //   const analysis =
// //     await analyzePrescription(
// //       prescriptionText
// //     );

// //   return {
// //     success: true,
// //     analysis,
// //     aiProvider: "friend_gemini",
// //     disclaimer:
// //       "AI-assisted prescription information only. Not a medical diagnosis or prescription.",
// //   };
// // };

// // // ==========================================
// // // GET ALL USER PRESCRIPTIONS
// // // ==========================================

// // const getUserPrescriptions = async (userId) => {
// //   return await Prescription.find({
// //     user: userId,
// //   }).sort({
// //     prescriptionDate: -1,
// //   });
// // };

// // // ==========================================
// // // GET SINGLE PRESCRIPTION
// // // ==========================================

// // const getPrescriptionById = async (
// //   userId,
// //   prescriptionId
// // ) => {
// //   const prescription =
// //     await Prescription.findOne({
// //       _id: prescriptionId,
// //       user: userId,
// //     });

// //   if (!prescription) {
// //     throw new Error(
// //       "Prescription not found"
// //     );
// //   }

// //   return prescription;
// // };

// // // ==========================================
// // // DELETE PRESCRIPTION
// // // ==========================================

// // const deletePrescription = async (
// //   userId,
// //   prescriptionId
// // ) => {
// //   const prescription =
// //     await Prescription.findOneAndDelete({
// //       _id: prescriptionId,
// //       user: userId,
// //     });

// //   if (!prescription) {
// //     throw new Error(
// //       "Prescription not found"
// //     );
// //   }

// //   return prescription;
// // };

// // module.exports = {
// //   createPrescription,
// //   analyzePrescriptionWithAI,
// //   getUserPrescriptions,
// //   getPrescriptionById,
// //   deletePrescription,
// // };


// // =====================================================
// // services/prescriptionService.js
// // =====================================================

// const fs = require("fs");
// const path = require("path");

// const {
//   GoogleGenerativeAI,
// } = require("@google/generative-ai");

// // =====================================================
// // GEMINI CONFIGURATION
// // =====================================================

// const API_KEY =
//   process.env.FRIEND_GEMINI_API_KEY;

// const MODEL_NAME =
//   process.env.FRIEND_GEMINI_MODEL ||
//   "gemini-2.5-flash";

// if (!API_KEY) {
//   console.warn(
//     "WARNING: FRIEND_GEMINI_API_KEY is missing from .env"
//   );
// }

// const genAI =
//   new GoogleGenerativeAI(API_KEY);

// const model =
//   genAI.getGenerativeModel({
//     model: MODEL_NAME,
//   });

// // =====================================================
// // MIME TYPE
// // =====================================================

// const getMimeType = (filePath) => {
//   const extension = path
//     .extname(filePath)
//     .toLowerCase();

//   const mimeTypes = {
//     ".jpg": "image/jpeg",
//     ".jpeg": "image/jpeg",
//     ".png": "image/png",
//     ".webp": "image/webp",
//     ".pdf": "application/pdf",
//   };

//   return (
//     mimeTypes[extension] ||
//     "application/octet-stream"
//   );
// };

// // =====================================================
// // FILE → GEMINI PART
// // =====================================================

// const fileToGenerativePart = (
//   filePath
// ) => {
//   if (!fs.existsSync(filePath)) {
//     throw new Error(
//       `Prescription file not found: ${filePath}`
//     );
//   }

//   const fileBuffer =
//     fs.readFileSync(filePath);

//   return {
//     inlineData: {
//       data:
//         fileBuffer.toString("base64"),

//       mimeType:
//         getMimeType(filePath),
//     },
//   };
// };

// // =====================================================
// // CLEAN GEMINI JSON
// // =====================================================

// const cleanJsonResponse = (text) => {
//   if (!text) {
//     return "";
//   }

//   let cleaned = text.trim();

//   // Remove markdown code block
//   cleaned = cleaned.replace(
//     /^```json\s*/i,
//     ""
//   );

//   cleaned = cleaned.replace(
//     /^```\s*/i,
//     ""
//   );

//   cleaned = cleaned.replace(
//     /\s*```$/i,
//     ""
//   );

//   return cleaned.trim();
// };

// // =====================================================
// // SAFE JSON PARSER
// // =====================================================

// const parseGeminiJson = (text) => {
//   try {
//     const cleaned =
//       cleanJsonResponse(text);

//     return JSON.parse(cleaned);
//   } catch (error) {
//     console.error(
//       "Gemini JSON parse error:",
//       error.message
//     );

//     return null;
//   }
// };

// // =====================================================
// // NORMALIZE MEDICINES
// // =====================================================

// const normalizeMedicines = (
//   medicines
// ) => {
//   if (!Array.isArray(medicines)) {
//     return [];
//   }

//   return medicines.map(
//     (medicine) => ({
//       medicineName:
//         medicine?.medicineName ||
//         medicine?.name ||
//         "",

//       dosage:
//         medicine?.dosage ||
//         "",

//       frequency:
//         medicine?.frequency ||
//         medicine?.doseFrequency ||
//         "",

//       duration:
//         medicine?.duration ||
//         "",

//       instructions:
//         medicine?.instructions ||
//         medicine?.instruction ||
//         medicine?.notes ||
//         "",
//     })
//   ).filter(
//     (medicine) =>
//       medicine.medicineName.trim()
//         .length > 0
//   );
// };

// // =====================================================
// // NORMALIZE RESULT
// // =====================================================

// const normalizeResult = (
//   result
// ) => {
//   if (!result || typeof result !== "object") {
//     return {
//       success: false,

//       prescriptionText: "",

//       doctorName: "",

//       hospitalName: "",

//       prescriptionDate: "",

//       medicines: [],

//       summary: "",

//       findings: [],

//       recommendations: [],

//       explanation: "",
//     };
//   }

//   return {
//     success: true,

//     prescriptionText:
//       result.prescriptionText ||
//       result.extractedText ||
//       result.text ||
//       "",

//     doctorName:
//       result.doctorName ||
//       "",

//     hospitalName:
//       result.hospitalName ||
//       "",

//     prescriptionDate:
//       result.prescriptionDate ||
//       "",

//     medicines:
//       normalizeMedicines(
//         result.medicines
//       ),

//     summary:
//       result.summary ||
//       "",

//     findings:
//       Array.isArray(
//         result.findings
//       )
//         ? result.findings
//         : [],

//     recommendations:
//       Array.isArray(
//         result.recommendations
//       )
//         ? result.recommendations
//         : [],

//     explanation:
//       result.explanation ||
//       result.analysis ||
//       "",
//   };
// };

// // =====================================================
// // ANALYZE PRESCRIPTION FILE
// // =====================================================

// const analyzePrescriptionFile =
//   async (filePath) => {
//     try {
//       console.log(
//         "=========================================="
//       );

//       console.log(
//         "PRESCRIPTION GEMINI ANALYSIS"
//       );

//       console.log(
//         "File:",
//         filePath
//       );

//       // -------------------------------------------------
//       // CHECK FILE
//       // -------------------------------------------------

//       if (!filePath) {
//         throw new Error(
//           "Prescription file path is required."
//         );
//       }

//       if (!fs.existsSync(filePath)) {
//         throw new Error(
//           `Prescription file does not exist: ${filePath}`
//         );
//       }

//       // -------------------------------------------------
//       // CONVERT FILE
//       // -------------------------------------------------

//       const filePart =
//         fileToGenerativePart(
//           filePath
//         );

//       // -------------------------------------------------
//       // PROMPT
//       // -------------------------------------------------

//       const prompt = `
// You are a medical prescription assistant.

// Analyze the uploaded prescription carefully.

// Your task is to:

// 1. Read the prescription.
// 2. Extract the visible prescription text.
// 3. Identify the doctor name if visible.
// 4. Identify the hospital/clinic name if visible.
// 5. Identify the prescription date if visible.
// 6. Identify every medicine.
// 7. Extract dosage.
// 8. Extract frequency.
// 9. Extract duration.
// 10. Extract instructions.
// 11. Give a simple summary.
// 12. Give general recommendations.

// IMPORTANT:

// - Do NOT invent medicines.
// - Do NOT invent dosage.
// - Do NOT invent doctor names.
// - Do NOT invent hospital names.
// - If something cannot be read, return an empty string.
// - Preserve the medicine names as accurately as possible.
// - If handwriting is unclear, say it is unclear instead of guessing.
// - This is an AI-assisted extraction system.
// - Do not provide a medical diagnosis.
// - Do not change the doctor's prescription.

// Return ONLY valid JSON.

// Use exactly this structure:

// {
//   "prescriptionText": "",
//   "doctorName": "",
//   "hospitalName": "",
//   "prescriptionDate": "",
//   "medicines": [
//     {
//       "medicineName": "",
//       "dosage": "",
//       "frequency": "",
//       "duration": "",
//       "instructions": ""
//     }
//   ],
//   "summary": "",
//   "findings": [],
//   "recommendations": [],
//   "explanation": ""
// }

// For "findings":

// Return short observations about what was successfully extracted.

// For "recommendations":

// Return only general safety guidance such as:
// - Follow the prescribed dosage.
// - Follow the doctor's instructions.
// - Do not change or stop medication without consulting the prescribing doctor.
// - Ask a pharmacist/doctor if any medicine name or dosage is unclear.

// Do not diagnose the patient.
// `;

// // -------------------------------------------------
// // GEMINI REQUEST
// // -------------------------------------------------

//       console.log(
//         "Sending prescription to Gemini..."
//       );

//       const result =
//         await model.generateContent([
//           prompt,
//           filePart,
//         ]);

//       const response =
//         await result.response;

//       const responseText =
//         response.text();

//       console.log(
//         "Gemini raw response received."
//       );

//       // -------------------------------------------------
//       // PARSE JSON
//       // -------------------------------------------------

//       const parsed =
//         parseGeminiJson(
//           responseText
//         );

//       if (!parsed) {
//         console.warn(
//           "Gemini did not return valid JSON."
//         );

//         return {
//           success: true,

//           prescriptionText:
//             responseText,

//           doctorName: "",

//           hospitalName: "",

//           prescriptionDate: "",

//           medicines: [],

//           summary:
//             "Prescription text was extracted, but structured medicine information could not be parsed.",

//           findings: [],

//           recommendations: [
//             "Please verify the prescription manually with the original document.",
//           ],

//           explanation:
//             responseText,
//         };
//       }

//       // -------------------------------------------------
//       // NORMALIZE
//       // -------------------------------------------------

//       const normalized =
//         normalizeResult(
//           parsed
//         );

//       console.log(
//         "Prescription analysis completed."
//       );

//       console.log(
//         "Medicines found:",
//         normalized.medicines.length
//       );

//       console.log(
//         "=========================================="
//       );

//       return normalized;
//     } catch (error) {
//       console.error(
//         "=========================================="
//       );

//       console.error(
//         "PRESCRIPTION GEMINI ERROR"
//       );

//       console.error(
//         error
//       );

//       console.error(
//         "=========================================="
//       );

//       throw error;
//     }
//   };

// // =====================================================
// // ANALYZE PRESCRIPTION TEXT
// // =====================================================

// const analyzePrescriptionText =
//   async (prescriptionText) => {
//     try {
//       if (
//         !prescriptionText ||
//         !prescriptionText.trim()
//       ) {
//         throw new Error(
//           "Prescription text is required."
//         );
//       }

//       const prompt = `
// You are a medical prescription information extraction assistant.

// Analyze the following prescription text.

// Extract:

// - Doctor name
// - Hospital/clinic name
// - Prescription date
// - Medicines
// - Dosage
// - Frequency
// - Duration
// - Instructions

// Do NOT invent missing information.

// Return ONLY valid JSON.

// Format:

// {
//   "prescriptionText": "",
//   "doctorName": "",
//   "hospitalName": "",
//   "prescriptionDate": "",
//   "medicines": [
//     {
//       "medicineName": "",
//       "dosage": "",
//       "frequency": "",
//       "duration": "",
//       "instructions": ""
//     }
//   ],
//   "summary": "",
//   "findings": [],
//   "recommendations": [],
//   "explanation": ""
// }

// Prescription text:

// ${prescriptionText}
// `;

//       const result =
//         await model.generateContent(
//           prompt
//         );

//       const response =
//         await result.response;

//       const responseText =
//         response.text();

//       const parsed =
//         parseGeminiJson(
//           responseText
//         );

//       if (!parsed) {
//         return {
//           success: true,

//           prescriptionText,

//           doctorName: "",

//           hospitalName: "",

//           prescriptionDate: "",

//           medicines: [],

//           summary:
//             "The prescription text was received but could not be converted into structured data.",

//           findings: [],

//           recommendations: [],

//           explanation:
//             responseText,
//         };
//       }

//       return normalizeResult(
//         parsed
//       );
//     } catch (error) {
//       console.error(
//         "Prescription text analysis error:",
//         error
//       );

//       throw error;
//     }
//   };

// // =====================================================
// // MAIN FUNCTION
// // =====================================================
// //
// // This is the function your controller can call:
// //
// // analyzePrescription(filePath)
// //
// // If filePath is a file → Gemini analyzes the file.
// // If filePath is text → Gemini analyzes the text.
// //

// const analyzePrescription =
//   async (input) => {
//     if (!input) {
//       throw new Error(
//         "Prescription file path or text is required."
//       );
//     }

//     // Existing file
//     if (
//       typeof input === "string" &&
//       fs.existsSync(input)
//     ) {
//       return analyzePrescriptionFile(
//         input
//       );
//     }

//     // Otherwise treat as text
//     return analyzePrescriptionText(
//       input
//     );
//   };

// // =====================================================
// // EXPORT
// // =====================================================

// module.exports = {
//   analyzePrescription,
//   analyzePrescriptionFile,
//   analyzePrescriptionText,
// };


const fs = require("fs");
const path = require("path");

const {
  GoogleGenerativeAI,
} = require("@google/generative-ai");

const Prescription =
  require("../models/Prescription");

const {
  attachPrescriptionContext,
} = require("./patientContextService");

// =====================================================
// GEMINI CONFIGURATION (Resilient Multi-Model & Retry)
// =====================================================

const { geminiModel: model } = require("../config/gemini");
const { extractTextFromMedicalImage } = require("./geminiService");

// =====================================================
// MIME TYPE
// =====================================================

const getMimeType = (filePath) => {
  const extension = path
    .extname(filePath)
    .toLowerCase();

  const mimeTypes = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".pdf": "application/pdf",
  };

  return (
    mimeTypes[extension] ||
    "application/octet-stream"
  );
};

// =====================================================
// FILE → GEMINI PART
// =====================================================

const fileToGenerativePart = (
  filePath
) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Prescription file not found: ${filePath}`
    );
  }

  const fileBuffer =
    fs.readFileSync(filePath);

  return {
    inlineData: {
      data:
        fileBuffer.toString("base64"),

      mimeType:
        getMimeType(filePath),
    },
  };
};

// =====================================================
// CLEAN GEMINI JSON
// =====================================================

const cleanJsonResponse = (text) => {
  if (!text) {
    return "";
  }

  let cleaned =
    text.trim();

  cleaned =
    cleaned.replace(
      /^```json\s*/i,
      ""
    );

  cleaned =
    cleaned.replace(
      /^```\s*/i,
      ""
    );

  cleaned =
    cleaned.replace(
      /\s*```$/i,
      ""
    );

  return cleaned.trim();
};

// =====================================================
// SAFE JSON PARSER
// =====================================================

const parseGeminiJson = (
  text
) => {
  try {
    const cleaned =
      cleanJsonResponse(text);

    return JSON.parse(cleaned);
  } catch (error) {
    console.error(
      "Gemini JSON parse error:",
      error.message
    );

    return null;
  }
};

// =====================================================
// NORMALIZE MEDICINES
// =====================================================

const normalizeMedicines = (
  medicines
) => {
  if (!Array.isArray(medicines)) {
    return [];
  }

  return medicines
    .map((medicine) => ({
      medicineName:
        medicine?.medicineName ||
        medicine?.name ||
        "",

      dosage:
        medicine?.dosage ||
        "",

      frequency:
        medicine?.frequency ||
        medicine?.doseFrequency ||
        "",

      duration:
        medicine?.duration ||
        "",

      instructions:
        medicine?.instructions ||
        medicine?.instruction ||
        medicine?.notes ||
        "",
    }))
    .filter(
      (medicine) =>
        medicine.medicineName
          .trim()
          .length > 0
    );
};

// =====================================================
// NORMALIZE RESULT
// =====================================================

const normalizeResult = (
  result
) => {
  if (
    !result ||
    typeof result !== "object"
  ) {
    return {
      success: false,
      prescriptionText: "",
      doctorName: "",
      hospitalName: "",
      prescriptionDate: "",
      medicines: [],
      summary: "",
      findings: [],
      recommendations: [],
      explanation: "",
    };
  }

  return {
    success: true,

    prescriptionText:
      result.prescriptionText ||
      result.extractedText ||
      result.text ||
      "",

    doctorName:
      result.doctorName ||
      "",

    hospitalName:
      result.hospitalName ||
      "",

    prescriptionDate:
      result.prescriptionDate ||
      "",

    medicines:
      normalizeMedicines(
        result.medicines
      ),

    summary:
      result.summary ||
      "",

    findings:
      Array.isArray(
        result.findings
      )
        ? result.findings
        : [],

    recommendations:
      Array.isArray(
        result.recommendations
      )
        ? result.recommendations
        : [],

    explanation:
      result.explanation ||
      result.analysis ||
      "",
  };
};

// =====================================================
// ANALYZE PRESCRIPTION FILE
// =====================================================

const analyzePrescriptionFile =
  async (filePath) => {
    try {
      console.log(
        "=========================================="
      );

      console.log(
        "PRESCRIPTION GEMINI ANALYSIS"
      );

      console.log(
        "=========================================="
      );

      console.log(
        "File:",
        filePath
      );

      // -------------------------------------------------
      // CHECK FILE
      // -------------------------------------------------

      if (!filePath) {
        throw new Error(
          "Prescription file path is required."
        );
      }

      if (!fs.existsSync(filePath)) {
        throw new Error(
          `Prescription file does not exist: ${filePath}`
        );
      }

      const extension = path.extname(filePath).toLowerCase();

      // -------------------------------------------------
      // STRATEGY 1: OCR TEXT EXTRACTION (Fast & Reliable)
      // -------------------------------------------------
      let extractedText = "";

      if (extension === ".pdf") {
        try {
          const pdfParse = require("pdf-parse");
          const fileBuffer = fs.readFileSync(filePath);
          const parsedPdf = await pdfParse(fileBuffer);
          if (parsedPdf?.text?.trim()) {
            extractedText = parsedPdf.text.trim();
            console.log(`Extracted ${extractedText.length} characters from prescription PDF.`);
          }
        } catch (pdfErr) {
          console.warn("PDF extraction fallback:", pdfErr.message);
        }
      } else if ([".png", ".jpg", ".jpeg", ".webp"].includes(extension)) {
        try {
          console.log("Extracting prescription text via Gemini OCR...");
          const ocrText = await extractTextFromMedicalImage(filePath);
          if (ocrText && ocrText.trim().length > 10) {
            extractedText = ocrText.trim();
            console.log(`Prescription OCR succeeded: ${extractedText.length} characters extracted.`);
          }
        } catch (ocrErr) {
          console.warn("Prescription OCR extraction fallback:", ocrErr.message);
        }
      }

      // If text was extracted via OCR or PDF, run structured text extraction
      if (extractedText && extractedText.length > 10) {
        console.log("Analyzing extracted prescription text with structured JSON model...");
        try {
          const textResult = await analyzePrescriptionText(extractedText);
          if (textResult && (textResult.medicines?.length > 0 || textResult.doctorName || textResult.summary)) {
            return textResult;
          }
        } catch (textErr) {
          console.warn("Structured text analysis fallback:", textErr.message);
        }
      }

      // -------------------------------------------------
      // STRATEGY 2: DIRECT MULTIMODAL VISION EXTRACTION
      // -------------------------------------------------
      console.log("Running direct multimodal prescription analysis...");
      const filePart =
        fileToGenerativePart(
          filePath
        );

      // -------------------------------------------------
      // PROMPT
      // -------------------------------------------------

      const prompt = `
You are an AI-assisted medical prescription information extraction system.

Analyze the uploaded prescription carefully.

Your task is to:

1. Read the prescription.
2. Extract the visible prescription text.
3. Identify the doctor name if visible.
4. Identify the hospital or clinic name if visible.
5. Identify the prescription date if visible.
6. Identify every medicine.
7. Extract dosage.
8. Extract frequency.
9. Extract duration.
10. Extract instructions.
11. Give a simple summary.
12. Give general safety recommendations.

IMPORTANT:

- Do NOT invent medicines.
- Do NOT invent dosage.
- Do NOT invent frequency.
- Do NOT invent duration.
- Do NOT invent doctor names.
- Do NOT invent hospital names.
- If something cannot be read, return an empty string.
- If handwriting is unclear, say it is unclear instead of guessing.
- Preserve medicine names as accurately as possible.
- Do not change the doctor's prescription.
- Do not recommend a different medicine.
- Do not diagnose the patient.
- Do not prescribe medicines.
- This is an AI-assisted information extraction system.

Return ONLY valid JSON.

Use exactly this structure:

{
  "prescriptionText": "",
  "doctorName": "",
  "hospitalName": "",
  "prescriptionDate": "",
  "medicines": [
    {
      "medicineName": "",
      "dosage": "",
      "frequency": "",
      "duration": "",
      "instructions": ""
    }
  ],
  "summary": "",
  "findings": [],
  "recommendations": [],
  "explanation": ""
}

For recommendations, provide only general safety guidance such as:

- Follow the prescribed dosage.
- Follow the doctor's instructions.
- Do not change or stop medication without consulting the prescribing doctor.
- Ask a pharmacist or doctor if any medicine name or dosage is unclear.
`;

      // -------------------------------------------------
      // GEMINI REQUEST
      // -------------------------------------------------

      console.log(
        "Sending prescription to Gemini..."
      );

      const result =
        await model.generateContent([
          prompt,
          filePart,
        ]);

      const response =
        await result.response;

      const responseText =
        response.text();

      console.log(
        "Gemini response received."
      );

      // -------------------------------------------------
      // PARSE JSON
      // -------------------------------------------------

      const parsed =
        parseGeminiJson(
          responseText
        );

      if (!parsed) {
        console.warn(
          "Gemini did not return valid JSON."
        );

        return {
          success: true,

          prescriptionText:
            responseText,

          doctorName: "",

          hospitalName: "",

          prescriptionDate: "",

          medicines: [],

          summary:
            "Prescription text was received, but structured medicine information could not be parsed.",

          findings: [],

          recommendations: [
            "Please verify the prescription manually with the original document.",
          ],

          explanation:
            responseText,
        };
      }

      // -------------------------------------------------
      // NORMALIZE
      // -------------------------------------------------

      const normalized =
        normalizeResult(
          parsed
        );

      console.log(
        "Prescription analysis completed."
      );

      console.log(
        "Medicines found:",
        normalized.medicines.length
      );

      return normalized;
    } catch (error) {
      console.error(
        "PRESCRIPTION GEMINI ERROR:",
        error
      );

      throw error;
    }
  };

// =====================================================
// ANALYZE PRESCRIPTION TEXT
// =====================================================

const analyzePrescriptionText =
  async (
    prescriptionText
  ) => {
    try {
      if (
        !prescriptionText ||
        !prescriptionText.trim()
      ) {
        throw new Error(
          "Prescription text is required."
        );
      }

      const prompt = `
You are an AI-assisted medical prescription information extraction system.

Analyze the following prescription text.

Extract:

- Doctor name
- Hospital or clinic name
- Prescription date
- Medicines
- Dosage
- Frequency
- Duration
- Instructions

IMPORTANT:

- Do NOT invent missing information.
- Do NOT change the prescription.
- Do NOT diagnose the patient.
- Do NOT prescribe medicines.

Return ONLY valid JSON.

Format:

{
  "prescriptionText": "",
  "doctorName": "",
  "hospitalName": "",
  "prescriptionDate": "",
  "medicines": [
    {
      "medicineName": "",
      "dosage": "",
      "frequency": "",
      "duration": "",
      "instructions": ""
    }
  ],
  "summary": "",
  "findings": [],
  "recommendations": [],
  "explanation": ""
}

Prescription text:

${prescriptionText}
`;

      const result =
        await model.generateContent(
          prompt
        );

      const response =
        await result.response;

      const responseText =
        response.text();

      const parsed =
        parseGeminiJson(
          responseText
        );

      if (!parsed) {
        return {
          success: true,

          prescriptionText,

          doctorName: "",

          hospitalName: "",

          prescriptionDate: "",

          medicines: [],

          summary:
            "The prescription text was received but could not be converted into structured data.",

          findings: [],

          recommendations: [],

          explanation:
            responseText,
        };
      }

      return normalizeResult(
        parsed
      );
    } catch (error) {
      console.error(
        "Prescription text analysis error:",
        error
      );

      throw error;
    }
  };

// =====================================================
// MAIN FUNCTION
// =====================================================

const analyzePrescription =
  async (input) => {
    if (!input) {
      throw new Error(
        "Prescription file path or text is required."
      );
    }

    // File path
    if (
      typeof input === "string" &&
      fs.existsSync(input)
    ) {
      return analyzePrescriptionFile(
        input
      );
    }

    // Otherwise text
    return analyzePrescriptionText(
      input
    );
  };

// =====================================================
// SAVE PRESCRIPTION
// =====================================================

const savePrescription = async (
  userId,
  data
) => {
  const {
    doctorName,
    hospitalName,
    prescriptionFile,
    prescriptionText,
    medicines,
    prescriptionDate,
  } = data;

  const prescription =
    await Prescription.create({
      user: userId,

      doctorName:
        doctorName || "",

      hospitalName:
        hospitalName || "",

      prescriptionFile:
        prescriptionFile || "",

      prescriptionText:
        prescriptionText || "",

      medicines:
        Array.isArray(medicines)
          ? medicines
          : [],

      prescriptionDate:
        prescriptionDate ||
        new Date(),
    });

  return prescription;
};

// =====================================================
// CONNECT PRESCRIPTION TO PATIENT CASE
// =====================================================

const connectPrescriptionToCase =
  async (
    userId,
    prescriptionId,
    caseId
  ) => {
    if (!caseId) {
      return null;
    }

    try {
      return await attachPrescriptionContext(
        userId,
        prescriptionId,
        caseId
      );
    } catch (error) {
      console.error(
        "Prescription → PatientCase connection error:",
        error.message
      );

      return {
        success: false,

        message:
          "Prescription was saved successfully, but it could not be connected to the patient case.",
      };
    }
  };

// =====================================================
// GET ALL PRESCRIPTIONS
// =====================================================

const getUserPrescriptions =
  async (userId, patientId = null) => {
    const query = {
      user: userId,
    };

    if (patientId) {
      query.$or = [
        { patientId: patientId },
        { patientId: null },
        { patientId: { $exists: false } },
      ];
    }

    return await Prescription.find(query).sort({
      createdAt: -1,
      prescriptionDate: -1,
    });
  };

// =====================================================
// GET ONE PRESCRIPTION
// =====================================================

const getPrescriptionById =
  async (
    userId,
    prescriptionId
  ) => {
    const prescription =
      await Prescription.findOne({
        _id: prescriptionId,
        user: userId,
      });

    if (!prescription) {
      throw new Error(
        "Prescription not found"
      );
    }

    return prescription;
  };

// =====================================================
// DELETE PRESCRIPTION
// =====================================================

const deletePrescription =
  async (
    userId,
    prescriptionId
  ) => {
    const prescription =
      await Prescription.findOneAndDelete({
        _id: prescriptionId,
        user: userId,
      });

    if (!prescription) {
      throw new Error(
        "Prescription not found"
      );
    }

    return prescription;
  };

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  analyzePrescription,
  analyzePrescriptionFile,
  analyzePrescriptionText,

  savePrescription,
  connectPrescriptionToCase,

  getUserPrescriptions,
  getPrescriptionById,
  deletePrescription,
};