// const Analysis = require("../models/Analysis");

// const {
//   runMRIPrediction,
// } = require("./mriMLService");

// const {
//   analyzeMRIWithGemini,
// } = require("./mriGeminiService");


// // =====================================================
// // ANALYZE MRI
// // =====================================================

// const analyzeMRI = async (file, userId) => {
//   if (!file) {
//     throw new Error("MRI image is required.");
//   }

//   if (!userId) {
//     throw new Error(
//       "User authentication is required."
//     );
//   }

//   console.log("\n========================================");
//   console.log("MRI TWO-STEP ANALYSIS");
//   console.log("========================================");

//   console.log(
//     "Original file:",
//     file.originalname
//   );

//   console.log(
//     "Saved file:",
//     file.filename
//   );

//   console.log(
//     "File path:",
//     file.path
//   );


//   // ===================================================
//   // STEP 1 — YOUR TRAINED MRI MODEL
//   // ===================================================

//   console.log("\n----------------------------------------");
//   console.log("STEP 1: MRI DEEP LEARNING MODEL");
//   console.log("----------------------------------------");

//   const mlResult =
//     await runMRIPrediction(file.path);


//   // Check ML result

//   if (
//     !mlResult ||
//     !mlResult.success ||
//     !mlResult.prediction
//   ) {
//     throw new Error(
//       mlResult?.error ||
//         "MRI model prediction failed."
//     );
//   }


//   const prediction =
//     mlResult.prediction;


//   console.log(
//     "Predicted class:",
//     prediction.class
//   );

//   console.log(
//     "Result type:",
//     prediction.resultType
//   );

//   console.log(
//     "Confidence:",
//     prediction.confidencePercent + "%"
//   );


//   console.log(
//     "Probabilities:",
//     mlResult.probabilities
//   );


//   // ===================================================
//   // STEP 2 — GEMINI MULTIMODAL EXPLANATION
//   // ===================================================

//   console.log("\n----------------------------------------");
//   console.log("STEP 2: GEMINI MRI EXPLANATION");
//   console.log("----------------------------------------");


//   let geminiResult = null;


//   try {

//     geminiResult =
//       await analyzeMRIWithGemini({
//         imagePath: file.path,
//         mlResult,
//       });


//     console.log(
//       "Gemini analysis completed successfully."
//     );

//   } catch (geminiError) {

//     console.error(
//       "Gemini MRI analysis failed:",
//       geminiError.message
//     );


//     /*
//      * IMPORTANT:
//      *
//      * Gemini is the second stage.
//      *
//      * If Gemini fails, we still return
//      * the trained ML model result.
//      *
//      * We do NOT fail the entire MRI
//      * analysis just because Gemini
//      * is unavailable.
//      */

//     geminiResult = {
//       success: false,

//       assessment:
//         "Gemini explanation is currently unavailable. The result below is based on the trained MRI deep learning model.",

//       imageObservations: [],

//       modelInterpretation:
//         "The trained MRI classification model produced the prediction shown above.",

//       confidenceInterpretation:
//         `The model confidence is ${prediction.confidencePercent}%. This confidence should not be interpreted as clinical certainty.`,

//       possibleConsiderations: [],

//       recommendedNextSteps: [
//         "Review the MRI with a qualified healthcare professional.",
//       ],

//       limitations: [
//         "Gemini explanation service was unavailable.",
//         "AI model predictions may contain errors.",
//       ],

//       safetyNote:
//         "This is an AI-assisted research/demo result and is not a clinical diagnosis.",
//     };
//   }


//   // ===================================================
//   // CREATE FINDINGS
//   // ===================================================

//   const findings = [];


//   // ML finding

//   findings.push(
//     `ML predicted class: ${prediction.class}`
//   );


//   findings.push(
//     `ML confidence: ${prediction.confidencePercent}%`
//   );


//   // Gemini image observations

//   if (
//     Array.isArray(
//       geminiResult?.imageObservations
//     )
//   ) {

//     findings.push(
//       ...geminiResult.imageObservations
//     );

//   }


//   // ===================================================
//   // CREATE SUMMARY
//   // ===================================================

//   let summary;


//   if (
//     geminiResult?.assessment
//   ) {

//     summary =
//       geminiResult.assessment;

//   } else {

//     summary =
//       `The trained MRI deep learning model predicted "${prediction.resultType}" with ${prediction.confidencePercent}% confidence.`;

//   }


//   // ===================================================
//   // CREATE EXPLANATION
//   // ===================================================

//   const explanationParts = [];


//   if (
//     geminiResult?.modelInterpretation
//   ) {

//     explanationParts.push(
//       geminiResult.modelInterpretation
//     );

//   }


//   if (
//     geminiResult?.confidenceInterpretation
//   ) {

//     explanationParts.push(
//       geminiResult.confidenceInterpretation
//     );

//   }


//   const explanation =
//     explanationParts.join("\n\n");


//   // ===================================================
//   // RECOMMENDATIONS
//   // ===================================================

//   const recommendations =
//     Array.isArray(
//       geminiResult?.recommendedNextSteps
//     )
//       ? geminiResult.recommendedNextSteps
//       : [];


//   // ===================================================
//   // SAVE COMPLETE ANALYSIS TO MONGODB
//   // ===================================================

//   const analysis =
//     await Analysis.create({

//       // -----------------------------------------------
//       // USER
//       // -----------------------------------------------

//       user: userId,


//       // -----------------------------------------------
//       // ANALYSIS TYPE
//       // -----------------------------------------------

//       analysisType: "mri",


//       // -----------------------------------------------
//       // ML PREDICTION
//       // -----------------------------------------------

//       prediction:
//         prediction.class,


//       // -----------------------------------------------
//       // ML CONFIDENCE
//       // -----------------------------------------------

//       confidence:
//         prediction.confidence,


//       // -----------------------------------------------
//       // FINDINGS
//       // -----------------------------------------------

//       findings,


//       // -----------------------------------------------
//       // SUMMARY
//       // -----------------------------------------------

//       summary,


//       // -----------------------------------------------
//       // GEMINI EXPLANATION
//       // -----------------------------------------------

//       explanation,


//       // -----------------------------------------------
//       // GEMINI RECOMMENDATIONS
//       // -----------------------------------------------

//       recommendations,


//       // -----------------------------------------------
//       // AI PROVIDER
//       // -----------------------------------------------

//       aiProvider:
//         geminiResult?.success
//           ? "gemini"
//           : "ml_model",


//       // -----------------------------------------------
//       // STATUS
//       // -----------------------------------------------

//       status: "completed",
//     });


//   console.log("\n========================================");
//   console.log("MRI ANALYSIS SAVED");
//   console.log("========================================");

//   console.log(
//     "Analysis ID:",
//     analysis._id
//   );


//   // ===================================================
//   // RETURN COMPLETE TWO-STEP RESULT
//   // ===================================================

//   return {

//     success: true,


//     // =================================================
//     // DATABASE ID
//     // =================================================

//     analysisId:
//       analysis._id,


//     // =================================================
//     // STEP 1 — ML MODEL RESULT
//     // =================================================

//     mlPrediction: {

//       class:
//         prediction.class,

//       classIndex:
//         prediction.classIndex,

//       confidence:
//         prediction.confidence,

//       confidencePercent:
//         prediction.confidencePercent,

//       resultType:
//         prediction.resultType,
//     },


//     // =================================================
//     // ALL CLASS PROBABILITIES
//     // =================================================

//     probabilities:
//       mlResult.probabilities,


//     // =================================================
//     // TOP PREDICTIONS
//     // =================================================

//     topPredictions:
//       mlResult.topPredictions,


//     // =================================================
//     // MODEL INFORMATION
//     // =================================================

//     model:
//       mlResult.model,


//     // =================================================
//     // STEP 2 — GEMINI RESULT
//     // =================================================

//     geminiAnalysis: {

//       available:
//         geminiResult?.success === true,


//       assessment:
//         geminiResult?.assessment ||
//         "",


//       imageObservations:
//         geminiResult?.imageObservations ||
//         [],


//       modelInterpretation:
//         geminiResult?.modelInterpretation ||
//         "",


//       confidenceInterpretation:
//         geminiResult?.confidenceInterpretation ||
//         "",


//       possibleConsiderations:
//         geminiResult?.possibleConsiderations ||
//         [],


//       recommendedNextSteps:
//         geminiResult?.recommendedNextSteps ||
//         [],


//       limitations:
//         geminiResult?.limitations ||
//         [],


//       safetyNote:
//         geminiResult?.safetyNote ||
//         "AI-assisted research/demo output only. Not a clinical diagnosis.",
//     },


//     // =================================================
//     // DATABASE FIELDS
//     // =================================================

//     findings,

//     summary,

//     explanation,

//     recommendations,


//     // =================================================
//     // SAFETY DISCLAIMER
//     // =================================================

//     disclaimer:
//       "This system provides AI-assisted research/demo analysis and is not a clinical diagnosis. MRI results should be reviewed by a qualified healthcare professional.",


//     // =================================================
//     // COMPLETE DATABASE DOCUMENT
//     // =================================================

//     analysis,
//   };
// };


// // =====================================================
// // GET ALL MRI ANALYSES
// // =====================================================

// const getMRIAnalyses = async (userId) => {

//   const analyses =
//     await Analysis.find({

//       user: userId,

//       analysisType: "mri",

//     }).sort({
//       createdAt: -1,
//     });


//   return analyses;
// };


// // =====================================================
// // GET SINGLE MRI ANALYSIS
// // =====================================================

// const getMRIAnalysis = async (
//   analysisId,
//   userId
// ) => {

//   const analysis =
//     await Analysis.findOne({

//       _id: analysisId,

//       user: userId,

//       analysisType: "mri",

//     });


//   if (!analysis) {

//     throw new Error(
//       "MRI analysis not found."
//     );

//   }


//   return analysis;
// };


// // =====================================================
// // DELETE MRI ANALYSIS
// // =====================================================

// const deleteMRIAnalysis = async (
//   analysisId,
//   userId
// ) => {

//   const analysis =
//     await Analysis.findOneAndDelete({

//       _id: analysisId,

//       user: userId,

//       analysisType: "mri",

//     });


//   if (!analysis) {

//     throw new Error(
//       "MRI analysis not found."
//     );

//   }


//   return analysis;
// };


// // =====================================================
// // EXPORTS
// // =====================================================

// module.exports = {

//   analyzeMRI,

//   getMRIAnalyses,

//   getMRIAnalysis,

//   deleteMRIAnalysis,

// };



// backend/services/mriService.js

const Analysis = require("../models/Analysis");

const {
  runMRIPrediction,
} = require("./mriMLService");

const {
  analyzeMRIWithGemini,
} = require("./mriGeminiService");

const {
  attachMRIContext,
} = require("./patientContextService");

// =====================================================
// ANALYZE MRI
// =====================================================

const analyzeMRI = async (
  file,
  userId,
  caseId = null,
  patientId = null
) => {
  if (!file) {
    throw new Error("MRI image is required.");
  }

  if (!userId) {
    throw new Error(
      "User authentication is required."
    );
  }

  console.log(
    "\n========================================"
  );
  console.log(
    "MRI TWO-STEP ANALYSIS"
  );
  console.log(
    "========================================"
  );

  console.log(
    "Original file:",
    file.originalname
  );

  console.log(
    "Saved file:",
    file.filename
  );

  console.log(
    "File path:",
    file.path
  );

  if (caseId) {
    console.log(
      "Patient Case ID:",
      caseId
    );
  } else {
    console.log(
      "Mode: Standalone MRI analysis"
    );
  }

  // ===================================================
  // STEP 1 — YOUR TRAINED MRI MODEL
  // ===================================================

  console.log(
    "\n----------------------------------------"
  );

  console.log(
    "STEP 1: MRI DEEP LEARNING MODEL"
  );

  console.log(
    "----------------------------------------"
  );

  const mlResult =
    await runMRIPrediction(
      file.path
    );

  // ===================================================
  // CHECK ML RESULT
  // ===================================================

  if (
    !mlResult ||
    !mlResult.success ||
    !mlResult.prediction
  ) {
    throw new Error(
      mlResult?.error ||
        "MRI model prediction failed."
    );
  }

  const prediction =
    mlResult.prediction;

  console.log(
    "Predicted class:",
    prediction.class
  );

  console.log(
    "Result type:",
    prediction.resultType
  );

  console.log(
    "Confidence:",
    prediction.confidencePercent +
      "%"
  );

  console.log(
    "Probabilities:",
    mlResult.probabilities
  );

  // ===================================================
  // STEP 2 — GEMINI MULTIMODAL EXPLANATION
  // ===================================================

  console.log(
    "\n----------------------------------------"
  );

  console.log(
    "STEP 2: GEMINI MRI EXPLANATION"
  );

  console.log(
    "----------------------------------------"
  );

  let geminiResult = null;

  try {
    geminiResult =
      await analyzeMRIWithGemini({
        imagePath: file.path,
        mlResult,
      });

    console.log(
      "Gemini analysis completed successfully."
    );
  } catch (geminiError) {
    console.error(
      "Gemini MRI analysis failed:",
      geminiError.message
    );

    /*
     * IMPORTANT:
     *
     * Gemini is the second stage.
     *
     * If Gemini fails, we still return
     * the trained ML model result.
     *
     * We do NOT fail the entire MRI
     * analysis just because Gemini
     * is unavailable.
     */

    geminiResult = {
      success: false,

      assessment:
        "Gemini explanation is currently unavailable. The result below is based on the trained MRI deep learning model.",

      imageObservations: [],

      modelInterpretation:
        "The trained MRI classification model produced the prediction shown above.",

      confidenceInterpretation:
        `The model confidence is ${prediction.confidencePercent}%. This confidence should not be interpreted as clinical certainty.`,

      possibleConsiderations: [],

      recommendedNextSteps: [
        "Review the MRI with a qualified healthcare professional.",
      ],

      limitations: [
        "Gemini explanation service was unavailable.",
        "AI model predictions may contain errors.",
      ],

      safetyNote:
        "This is an AI-assisted research/demo result and is not a clinical diagnosis.",
    };
  }

  // ===================================================
  // CREATE FINDINGS
  // ===================================================

  const findings = [];

  // ---------------------------------------------------
  // ML finding
  // ---------------------------------------------------

  findings.push(
    `ML predicted class: ${prediction.class}`
  );

  findings.push(
    `ML confidence: ${prediction.confidencePercent}%`
  );

  // ---------------------------------------------------
  // Gemini image observations
  // ---------------------------------------------------

  if (
    Array.isArray(
      geminiResult?.imageObservations
    )
  ) {
    findings.push(
      ...geminiResult.imageObservations
    );
  }

  // ===================================================
  // CREATE SUMMARY
  // ===================================================

  let summary;

  if (
    geminiResult?.assessment
  ) {
    summary =
      geminiResult.assessment;
  } else {
    summary =
      `The trained MRI deep learning model predicted "${prediction.resultType}" with ${prediction.confidencePercent}% confidence.`;
  }

  // ===================================================
  // CREATE EXPLANATION
  // ===================================================

  const explanationParts = [];

  if (
    geminiResult?.modelInterpretation
  ) {
    explanationParts.push(
      geminiResult.modelInterpretation
    );
  }

  if (
    geminiResult?.confidenceInterpretation
  ) {
    explanationParts.push(
      geminiResult.confidenceInterpretation
    );
  }

  const explanation =
    explanationParts.join("\n\n");

  // ===================================================
  // RECOMMENDATIONS
  // ===================================================

  const recommendations =
    Array.isArray(
      geminiResult?.recommendedNextSteps
    )
      ? geminiResult.recommendedNextSteps
      : [];

  // ===================================================
  // SAVE COMPLETE ANALYSIS TO MONGODB
  // ===================================================

  const analysis =
    await Analysis.create({
      user: userId,

      patientId: patientId || null,

      analysisType: "mri",

      prediction:
        prediction.class,

      confidence:
        prediction.confidence,

      findings,

      summary,

      explanation,

      recommendations,

      aiProvider:
        geminiResult?.success
          ? "gemini"
          : "ml_model",

      status: "completed",
    });

  console.log(
    "\n========================================"
  );

  console.log(
    "MRI ANALYSIS SAVED"
  );

  console.log(
    "========================================"
  );

  console.log(
    "Analysis ID:",
    analysis._id
  );

  // ===================================================
  // CONNECT ANALYSIS TO PATIENT CASE
  // ===================================================

  let caseConnection = {
    connected: false,
    caseId: null,
  };

  /*
   * IMPORTANT:
   *
   * MRI can still work independently.
   *
   * We only connect it to PatientCase
   * when caseId is provided.
   */

  if (caseId) {
    try {
      const patientCase =
        await attachMRIContext(
          userId,
          analysis._id,
          caseId
        );

      caseConnection = {
        connected: true,
        caseId:
          patientCase._id,
      };

      console.log(
        "MRI connected to PatientCase:",
        patientCase._id
      );
    } catch (caseError) {
      console.error(
        "PatientCase MRI connection failed:",
        caseError.message
      );

      /*
       * Do not destroy a successful MRI
       * analysis if the case connection fails.
       */

      caseConnection = {
        connected: false,
        caseId,
        error:
          caseError.message,
      };
    }
  }

  // ===================================================
  // RETURN COMPLETE TWO-STEP RESULT
  // ===================================================

  return {
    success: true,

    message:
      geminiResult?.success
        ? "MRI analyzed successfully using the trained ML model and Gemini."
        : "MRI analyzed successfully using the trained ML model. Gemini explanation was unavailable.",

    // =================================================
    // DATABASE ID
    // =================================================

    analysisId:
      analysis._id,

    image: {
      filename: file.filename || file.originalname,
      url: `/uploads/mri/${file.filename}`,
    },

    // =================================================
    // MODE
    // =================================================

    mode:
      caseId
        ? "personalized"
        : "standalone",

    // =================================================
    // PATIENT CASE CONNECTION
    // =================================================

    caseConnection,

    // =================================================
    // STEP 1 — ML MODEL RESULT
    // =================================================

    mlPrediction: {
      class:
        prediction.class,

      classIndex:
        prediction.classIndex,

      confidence:
        prediction.confidence,

      confidencePercent:
        prediction.confidencePercent,

      resultType:
        prediction.resultType,
    },

    // =================================================
    // ALL CLASS PROBABILITIES
    // =================================================

    probabilities:
      mlResult.probabilities,

    // =================================================
    // TOP PREDICTIONS
    // =================================================

    topPredictions:
      mlResult.topPredictions,

    // =================================================
    // MODEL INFORMATION
    // =================================================

    model:
      mlResult.model,

    // =================================================
    // STEP 2 — GEMINI RESULT
    // =================================================

    geminiAnalysis: {
      available:
        geminiResult?.success === true,

      assessment:
        geminiResult?.assessment ||
        "",

      imageObservations:
        geminiResult?.imageObservations ||
        [],

      modelInterpretation:
        geminiResult?.modelInterpretation ||
        "",

      confidenceInterpretation:
        geminiResult?.confidenceInterpretation ||
        "",

      possibleConsiderations:
        geminiResult?.possibleConsiderations ||
        [],

      recommendedNextSteps:
        geminiResult?.recommendedNextSteps ||
        [],

      limitations:
        geminiResult?.limitations ||
        [],

      safetyNote:
        geminiResult?.safetyNote ||
        "AI-assisted research/demo output only. Not a clinical diagnosis.",
    },

    // =================================================
    // DATABASE FIELDS
    // =================================================

    findings,

    summary,

    explanation,

    recommendations,

    // =================================================
    // SAFETY DISCLAIMER
    // =================================================

    disclaimer:
      "This system provides AI-assisted research/demo analysis and is not a clinical diagnosis. MRI results should be reviewed by a qualified healthcare professional.",

    // =================================================
    // COMPLETE DATABASE DOCUMENT
    // =================================================

    analysis,
  };
};

// =====================================================
// GET ALL MRI ANALYSES
// =====================================================

const getMRIAnalyses = async (
  userId,
  patientId = null
) => {
  const query = {
    user: userId,
    analysisType: "mri",
  };

  if (patientId) {
    query.patientId = patientId;
  }

  const analyses =
    await Analysis.find(query).sort({
      createdAt: -1,
    });

  return analyses;
};

// =====================================================
// GET SINGLE MRI ANALYSIS
// =====================================================

const getMRIAnalysis = async (
  analysisId,
  userId
) => {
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

  return analysis;
};

// =====================================================
// DELETE MRI ANALYSIS
// =====================================================

const deleteMRIAnalysis = async (
  analysisId,
  userId
) => {
  const analysis =
    await Analysis.findOneAndDelete({
      _id: analysisId,
      user: userId,
      analysisType: "mri",
    });

  if (!analysis) {
    throw new Error(
      "MRI analysis not found."
    );
  }

  return analysis;
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  analyzeMRI,

  getMRIAnalyses,

  getMRIAnalysis,

  deleteMRIAnalysis,
};