// // const path = require("path");

// // const { runXrayPrediction } = require("./mlService");
// // const { generateGeminiResponse } = require("./geminiService");

// // const analyzeXray = async (imagePath, patientInfo = {}) => {
// //   try {
// //     // Step 1: Run X-ray ML model
// //     const mlResult = await runXrayPrediction(imagePath);

// //     if (!mlResult || !mlResult.success) {
// //       throw new Error("X-ray ML prediction failed");
// //     }

// //     // Step 2: Prepare ML information for Gemini
// //     const predictionData = {
// //       bodyPart: mlResult.bodyPart,
// //       fracture: mlResult.fracture,
// //       localization: mlResult.localization,
// //       pipeline: mlResult.pipeline,
// //     };

// //     // Step 3: Send ML result to YOUR Gemini API
// //     const prompt = `
// // You are an AI medical imaging assistant.

// // You are given the output of an X-ray machine-learning model.

// // Your task is to explain the ML result in simple, patient-friendly language.

// // IMPORTANT SAFETY RULES:
// // - This is a research/demo prototype.
// // - Do NOT provide a definitive medical diagnosis.
// // - Do NOT claim that the patient definitely has or does not have a disease.
// // - Do NOT replace a radiologist or doctor.
// // - Clearly recommend professional medical review.
// // - Do not invent findings that are not present in the ML result.
// // - If the result indicates a possible abnormality, explain that it requires professional confirmation.

// // PATIENT INFORMATION:
// // ${JSON.stringify(patientInfo, null, 2)}

// // X-RAY ML RESULT:
// // ${JSON.stringify(predictionData, null, 2)}

// // Provide the response using this structure:

// // 1. X-Ray Summary
// // 2. Detected Body Part
// // 3. Fracture Model Result
// // 4. Localization Result
// // 5. What These Results May Indicate
// // 6. Important Limitations
// // 7. Recommended Next Step

// // Keep the explanation clear and understandable.

// // Remember:
// // This is AI-assisted analysis only and must not be treated as a clinical diagnosis.
// // `;

// //     const geminiExplanation = await generateGeminiResponse(prompt);

// //     // Step 4: Return combined result
// //     return {
// //       success: true,

// //       image: {
// //         filename: path.basename(imagePath),
// //       },

// //       mlPrediction: mlResult,

// //       aiExplanation: geminiExplanation,

// //       disclaimer:
// //         "AI-assisted research/demo result. Not a clinical diagnosis. Please consult a qualified healthcare professional.",
// //     };
// //   } catch (error) {
// //     console.error("X-Ray Service Error:", error.message);
// //     throw error;
// //   }
// // };

// // module.exports = {
// //   analyzeXray,
// // };


// const path = require("path");

// const { runXrayPrediction } = require("./mlService");
// const { generateGeminiResponse } = require("./geminiService");
// const Analysis = require("../models/Analysis");

// const analyzeXray = async (imagePath, patientInfo = {}) => {
//   try {
//     // ==========================================
//     // 1. RUN PYTHON X-RAY MODEL
//     // ==========================================

//     console.log("Starting X-ray ML analysis...");

//     const mlResult = await runXrayPrediction(imagePath);

//     if (!mlResult || !mlResult.success) {
//       throw new Error("X-ray ML prediction failed");
//     }

//     console.log("X-ray ML analysis completed.");

//     // ==========================================
//     // 2. PREPARE DATA FOR GEMINI
//     // ==========================================

//     const predictionData = {
//       bodyPart: mlResult.bodyPart,
//       fracture: mlResult.fracture,
//       localization: mlResult.localization,
//       pipeline: mlResult.pipeline,
//     };

//     // ==========================================
//     // 3. YOUR GEMINI API
//     // ==========================================

//     const prompt = `
// You are an AI medical imaging assistant.

// Analyze the following X-ray machine-learning result.

// IMPORTANT:
// - This is a research/demo healthcare AI system.
// - Do NOT provide a definitive medical diagnosis.
// - Do NOT replace a qualified doctor or radiologist.
// - Do NOT invent findings.
// - Explain the ML result clearly.
// - Professional medical review is required.

// PATIENT INFORMATION:
// ${JSON.stringify(patientInfo, null, 2)}

// X-RAY ML RESULT:
// ${JSON.stringify(predictionData, null, 2)}

// Provide your response with these sections:

// 1. X-Ray Summary
// 2. Detected Body Part
// 3. Fracture Analysis
// 4. Localization Analysis
// 5. Possible Interpretation
// 6. Important Limitations
// 7. Recommended Next Step

// Keep the explanation simple and patient-friendly.

// End with:
// "AI-assisted analysis only. Not a clinical diagnosis."
// `;

//     console.log("Sending X-ray result to Gemini...");

//     const geminiExplanation = await generateGeminiResponse(prompt);

//     console.log("Gemini analysis completed.");

//     // ==========================================
//     // 4. PREPARE DATABASE DATA
//     // ==========================================

//     const findings = [];

//     if (mlResult.bodyPart?.label) {
//       findings.push(
//         `Detected body part: ${mlResult.bodyPart.label}`
//       );
//     }

//     if (mlResult.fracture) {
//       findings.push(
//         `Fracture detection: ${
//           mlResult.fracture.detected
//             ? "Possible fracture detected"
//             : "No fracture detected by the model"
//         }`
//       );

//       findings.push(
//         `Fracture probability: ${
//           mlResult.fracture.probability
//         }`
//       );
//     }

//     if (mlResult.localization) {
//       findings.push(
//         `Localization status: ${
//           mlResult.localization.status
//         }`
//       );

//       if (mlResult.localization.count !== undefined) {
//         findings.push(
//           `Localized regions: ${mlResult.localization.count}`
//         );
//       }
//     }

//     const recommendations = [
//       "Consult a qualified doctor or radiologist for professional interpretation.",
//       "Do not use this AI result as a definitive medical diagnosis.",
//       "If you have pain, swelling, loss of movement, or worsening symptoms, seek medical evaluation."
//     ];

//     // ==========================================
//     // 5. SAVE ANALYSIS TO MONGODB
//     // ==========================================

//     let savedAnalysis = null;

//     if (patientInfo.userId) {
//       savedAnalysis = await Analysis.create({
//         user: patientInfo.userId,

//         analysisType: "xray",

//         prediction:
//           mlResult.bodyPart?.label || "Unknown",

//         confidence:
//           mlResult.bodyPart?.confidence || 0,

//         findings,

//         summary:
//           `The X-ray model detected the body part as ${
//             mlResult.bodyPart?.label || "Unknown"
//           }. Fracture detection result: ${
//             mlResult.fracture?.detected
//               ? "possible fracture detected"
//               : "no fracture detected by the model"
//           }.`,

//         explanation: geminiExplanation,

//         recommendations,

//         aiProvider: "gemini",

//         status: "completed",
//       });

//       console.log(
//         `X-ray analysis saved. ID: ${savedAnalysis._id}`
//       );
//     }

//     // ==========================================
//     // 6. RETURN FINAL RESPONSE
//     // ==========================================

//     return {
//       success: true,

//       image: {
//         filename: path.basename(imagePath),
//       },

//       mlPrediction: mlResult,

//       aiExplanation: geminiExplanation,

//       database: {
//         saved: !!savedAnalysis,
//         analysisId: savedAnalysis?._id || null,
//       },

//       disclaimer:
//         "AI-assisted research/demo result. Not a clinical diagnosis.",
//     };
//   } catch (error) {
//     console.error(
//       "X-Ray Service Error:",
//       error.message
//     );

//     throw error;
//   }
// };

// module.exports = {
//   analyzeXray,
// };





// backend/services/xrayService.js

const path = require("path");

const {
  runXrayPrediction,
} = require("./mlService");

const {
  generateGeminiResponse,
} = require("./geminiService");

const Analysis = require("../models/Analysis");

const {
  attachXrayContext,
} = require("./patientContextService");

// =====================================================
// ANALYZE X-RAY
// =====================================================

const analyzeXray = async (
  imagePath,
  patientInfo = {},
  caseId = null
) => {
  try {
    // ==========================================
    // VALIDATION
    // ==========================================

    if (!imagePath) {
      throw new Error(
        "X-ray image path is required."
      );
    }

    // ==========================================
    // 1. RUN PYTHON X-RAY MODEL
    // ==========================================

    console.log(
      "\n========================================"
    );

    console.log(
      "X-RAY ANALYSIS"
    );

    console.log(
      "========================================"
    );

    console.log(
      "Starting X-ray ML analysis..."
    );

    const mlResult =
      await runXrayPrediction(
        imagePath
      );

    if (
      !mlResult ||
      !mlResult.success
    ) {
      throw new Error(
        "X-ray ML prediction failed"
      );
    }

    console.log(
      "X-ray ML analysis completed."
    );

    // ==========================================
    // 2. PREPARE DATA FOR GEMINI
    // ==========================================

    const predictionData = {
      bodyPart:
        mlResult.bodyPart,

      fracture:
        mlResult.fracture,

      localization:
        mlResult.localization,

      pipeline:
        mlResult.pipeline,
    };

    // ==========================================
    // 3. GEMINI EXPLANATION
    // ==========================================

    const prompt = `
You are an AI medical imaging assistant.

Analyze the following X-ray machine-learning result.

IMPORTANT:
- This is a research/demo healthcare AI system.
- Do NOT provide a definitive medical diagnosis.
- Do NOT replace a qualified doctor or radiologist.
- Do NOT invent findings.
- Explain the ML result clearly.
- Professional medical review is required.
- If an abnormality is suggested, describe it as a possible model finding and not as a confirmed diagnosis.

PATIENT INFORMATION:
${JSON.stringify(
  patientInfo,
  null,
  2
)}

X-RAY ML RESULT:
${JSON.stringify(
  predictionData,
  null,
  2
)}

Provide your response with these sections:

1. X-Ray Summary
2. Detected Body Part
3. Fracture Analysis
4. Localization Analysis
5. Possible Interpretation
6. Important Limitations
7. Recommended Next Step

Keep the explanation simple and patient-friendly.

End with:
"AI-assisted analysis only. Not a clinical diagnosis."
`;

    console.log(
      "Sending X-ray result to Gemini..."
    );

    let geminiExplanation = "";

    try {
      geminiExplanation =
        await generateGeminiResponse(
          prompt
        );

      console.log(
        "Gemini analysis completed."
      );
    } catch (geminiError) {
      console.error(
        "X-ray Gemini analysis failed:",
        geminiError.message
      );

      /*
       * Gemini is an explanation layer.
       *
       * If Gemini fails, the trained X-ray
       * model result should still be available.
       */

      geminiExplanation =
        "Gemini explanation is currently unavailable. The result below is based on the trained X-ray machine-learning model.";
    }

    // ==========================================
    // 4. PREPARE DATABASE DATA
    // ==========================================

    const findings = [];

    // ------------------------------------------
    // Body part
    // ------------------------------------------

    if (
      mlResult.bodyPart?.label
    ) {
      findings.push(
        `Detected body part: ${mlResult.bodyPart.label}`
      );
    }

    // ------------------------------------------
    // Body part confidence
    // ------------------------------------------

    if (
      mlResult.bodyPart?.confidence !==
      undefined
    ) {
      findings.push(
        `Body part confidence: ${mlResult.bodyPart.confidence}`
      );
    }

    // ------------------------------------------
    // Fracture
    // ------------------------------------------

    if (mlResult.fracture) {
      findings.push(
        `Fracture detection: ${
          mlResult.fracture.detected
            ? "Possible fracture detected"
            : "No fracture detected by the model"
        }`
      );

      if (
        mlResult.fracture.probability !==
        undefined
      ) {
        findings.push(
          `Fracture probability: ${mlResult.fracture.probability}`
        );
      }
    }

    // ------------------------------------------
    // Localization
    // ------------------------------------------

    if (
      mlResult.localization
    ) {
      findings.push(
        `Localization status: ${
          mlResult.localization.status
        }`
      );

      if (
        mlResult.localization.count !==
        undefined
      ) {
        findings.push(
          `Localized regions: ${mlResult.localization.count}`
        );
      }
    }

    // ==========================================
    // 5. RECOMMENDATIONS
    // ==========================================

    const recommendations = [
      "Consult a qualified doctor or radiologist for professional interpretation.",
      "Do not use this AI result as a definitive medical diagnosis.",
      "If you have pain, swelling, loss of movement, or worsening symptoms, seek medical evaluation.",
    ];

    // ==========================================
    // 6. SUMMARY
    // ==========================================

    const summary =
      `The X-ray model detected the body part as ${
        mlResult.bodyPart?.label ||
        "Unknown"
      }. Fracture detection result: ${
        mlResult.fracture?.detected
          ? "possible fracture detected"
          : "no fracture detected by the model"
      }.`;

    // ==========================================
    // 7. SAVE ANALYSIS TO MONGODB
    // ==========================================

    let savedAnalysis = null;

    if (patientInfo.userId) {
      savedAnalysis =
        await Analysis.create({
          user:
            patientInfo.userId,

          patientId:
            patientInfo.patientId || null,

          analysisType:
            "xray",

          prediction:
            mlResult.bodyPart?.label ||
            "Unknown",

          confidence:
            mlResult.bodyPart?.confidence ||
            0,

          findings,

          summary,

          explanation:
            geminiExplanation,

          recommendations,

          aiProvider:
            geminiExplanation &&
            !geminiExplanation.startsWith(
              "Gemini explanation is currently unavailable"
            )
              ? "gemini"
              : "ml_model",

          status:
            "completed",
        });

      console.log(
        `X-ray analysis saved. ID: ${savedAnalysis._id}`
      );
    }

    // ==========================================
    // 8. CONNECT TO PATIENT CASE
    // ==========================================

    let caseConnection = {
      connected: false,
      caseId: null,
    };

    /*
     * X-ray remains fully independent when
     * caseId is not provided.
     *
     * When caseId is provided, the analysis
     * is connected to PatientCase.xrayAnalysis.
     */

    if (
      caseId &&
      savedAnalysis
    ) {
      try {
        const patientCase =
          await attachXrayContext(
            patientInfo.userId,
            savedAnalysis._id,
            caseId
          );

        caseConnection = {
          connected: true,

          caseId:
            patientCase._id,
        };

        console.log(
          "X-ray connected to PatientCase:",
          patientCase._id
        );
      } catch (caseError) {
        console.error(
          "PatientCase X-ray connection failed:",
          caseError.message
        );

        /*
         * Do not destroy a successful
         * X-ray analysis if only the
         * case connection failed.
         */

        caseConnection = {
          connected: false,

          caseId,

          error:
            caseError.message,
        };
      }
    }

    // ==========================================
    // 9. RETURN FINAL RESULT
    // ==========================================

    return {
      success: true,

      mode:
        caseId
          ? "personalized"
          : "standalone",

      image: {
        filename:
          path.basename(
            imagePath
          ),
        url:
          `/uploads/xray/${path.basename(imagePath)}`,
        annotatedUrl:
          mlResult.localization?.annotatedImage
            ? `/api_predictions/${path.basename(mlResult.localization.annotatedImage)}`
            : null,
        width:
          mlResult.image?.width || null,
        height:
          mlResult.image?.height || null,
      },

      // ----------------------------------------
      // ML RESULT
      // ----------------------------------------

      mlPrediction:
        mlResult,

      // ----------------------------------------
      // GEMINI RESULT
      // ----------------------------------------

      aiExplanation:
        geminiExplanation,

      // ----------------------------------------
      // DATABASE
      // ----------------------------------------

      database: {
        saved:
          !!savedAnalysis,

        analysisId:
          savedAnalysis?._id ||
          null,
      },

      // ----------------------------------------
      // PATIENT CASE
      // ----------------------------------------

      caseConnection,

      // ----------------------------------------
      // DATABASE FIELDS
      // ----------------------------------------

      findings,

      summary,

      recommendations,

      // ----------------------------------------
      // DISCLAIMER
      // ----------------------------------------

      disclaimer:
        "AI-assisted research/demo result. Not a clinical diagnosis. Please consult a qualified healthcare professional.",

      // ----------------------------------------
      // COMPLETE ANALYSIS
      // ----------------------------------------

      analysis:
        savedAnalysis,
    };
  } catch (error) {
    console.error(
      "X-Ray Service Error:",
      error.message
    );

    throw error;
  }
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  analyzeXray,
};