
// // const fs = require("fs");
// // const path = require("path");

// // const pdfParse = require("pdf-parse");

// // const {
// //   analyzeMedicalReport,
// //   analyzeMedicalReportImage,
// // } = require("./geminiService");

// // const MedicalReport =
// //   require("../models/MedicalReport");

// // const Analysis =
// //   require("../models/Analysis");

// // // ==========================================
// // // EXTRACT TEXT FROM PDF
// // // ==========================================

// // const extractPdfText = async (filePath) => {
// //   try {

// //     if (!fs.existsSync(filePath)) {
// //       throw new Error(
// //         "PDF file not found"
// //       );
// //     }

// //     const dataBuffer =
// //       fs.readFileSync(filePath);

// //     /*
// //       pdf-parse v2.x uses PDFParse.
// //     */

// //     const parser =
// //       new pdfParse.PDFParse({
// //         data: dataBuffer,
// //       });

// //     const result =
// //       await parser.getText();

// //     await parser.destroy();

// //     const text =
// //       result.text
// //         ? result.text.trim()
// //         : "";

// //     if (!text) {
// //       throw new Error(
// //         "No readable text found in PDF"
// //       );
// //     }

// //     return text;

// //   } catch (error) {

// //     console.error(
// //       "PDF Text Extraction Error:",
// //       error.message
// //     );

// //     throw new Error(
// //       "Failed to extract text from PDF"
// //     );
// //   }
// // };

// // // ==========================================
// // // DETERMINE FILE TYPE
// // // ==========================================

// // const determineFileType = (file) => {

// //   if (!file || !file.mimetype) {
// //     return "unknown";
// //   }

// //   if (
// //     file.mimetype ===
// //     "application/pdf"
// //   ) {
// //     return "pdf";
// //   }

// //   if (
// //     file.mimetype ===
// //     "text/plain"
// //   ) {
// //     return "text";
// //   }

// //   if (
// //     file.mimetype.startsWith("image/")
// //   ) {
// //     return "image";
// //   }

// //   return "other";
// // };

// // // ==========================================
// // // COMPLETE MEDICAL REPORT PROCESS
// // // ==========================================

// // const processMedicalReport = async (
// //   file,
// //   userId,
// //   patientInfo = {},
// //   reportType = "general"
// // ) => {

// //   try {

// //     // ==========================================
// //     // 1. VALIDATE FILE
// //     // ==========================================

// //     if (!file) {
// //       throw new Error(
// //         "Medical report file is required"
// //       );
// //     }

// //     if (!userId) {
// //       throw new Error(
// //         "User ID is required"
// //       );
// //     }

// //     if (!fs.existsSync(file.path)) {
// //       throw new Error(
// //         "Uploaded report file not found"
// //       );
// //     }

// //     console.log(
// //       "Processing medical report:",
// //       file.originalname
// //     );

// //     // ==========================================
// //     // 2. DETERMINE FILE TYPE
// //     // ==========================================

// //     const fileType =
// //       determineFileType(file);

// //     console.log(
// //       "Detected file type:",
// //       fileType
// //     );

// //     // ==========================================
// //     // 3. VALIDATE REPORT TYPE
// //     // ==========================================

// //     const allowedReportTypes = [
// //       "blood_test",
// //       "radiology",
// //       "pathology",
// //       "prescription",
// //       "general",
// //       "other",
// //     ];

// //     if (
// //       !allowedReportTypes.includes(
// //         reportType
// //       )
// //     ) {
// //       reportType = "general";
// //     }

// //     // ==========================================
// //     // 4. EXTRACT / PREPARE REPORT CONTENT
// //     // ==========================================

// //     let extractedText = "";

// //     if (fileType === "pdf") {

// //       console.log(
// //         "Extracting text from PDF..."
// //       );

// //       extractedText =
// //         await extractPdfText(
// //           file.path
// //         );

// //       console.log(
// //         "PDF text extraction completed."
// //       );

// //     } else if (fileType === "text") {

// //       extractedText =
// //         fs.readFileSync(
// //           file.path,
// //           "utf8"
// //         ).trim();

// //       if (!extractedText) {
// //         throw new Error(
// //           "Text report is empty"
// //         );
// //       }

// //     } else if (fileType === "image") {

// //       /*
// //         Image reports are analyzed directly
// //         by Gemini Vision.
// //       */

// //       console.log(
// //         "Image report detected."
// //       );

// //       extractedText =
// //         "Medical report image analyzed using Gemini Vision.";

// //     } else {

// //       throw new Error(
// //         "Unsupported medical report file type"
// //       );
// //     }

// //     // ==========================================
// //     // 5. SAVE MEDICAL REPORT
// //     // ==========================================

// //     const medicalReport =
// //       await MedicalReport.create({

// //         user: userId,

// //         fileName:
// //           file.originalname,

// //         filePath:
// //           file.path,

// //         fileType,

// //         extractedText,

// //         reportType,
// //       });

// //     console.log(
// //       `Medical report saved: ${medicalReport._id}`
// //     );

// //     // ==========================================
// //     // 6. GEMINI ANALYSIS
// //     // ==========================================

// //     let explanation;

// //     if (fileType === "image") {

// //       console.log(
// //         "Sending medical report image to Gemini..."
// //       );

// //       explanation =
// //         await analyzeMedicalReportImage(
// //           file.path,
// //           file.mimetype,
// //           patientInfo
// //         );

// //     } else {

// //       console.log(
// //         "Sending medical report text to Gemini..."
// //       );

// //       explanation =
// //         await analyzeMedicalReport(
// //           extractedText,
// //           patientInfo
// //         );
// //     }

// //     console.log(
// //       "Medical report Gemini analysis completed."
// //     );

// //     // ==========================================
// //     // 7. SAVE AI ANALYSIS
// //     // ==========================================

// //     const analysis =
// //       await Analysis.create({

// //         user: userId,

// //         medicalReport:
// //           medicalReport._id,

// //         analysisType:
// //           "medical_report",

// //         prediction:
// //           "Medical Report Analysis",

// //         findings: [
// //           "Medical report analyzed using AI assistance.",
// //         ],

// //         summary:
// //           "The uploaded medical report was processed and analyzed using the healthcare AI system.",

// //         explanation,

// //         recommendations: [
// //           "Review the report with a qualified healthcare professional.",
// //           "Do not make medical decisions based only on this AI analysis.",
// //         ],

// //         aiProvider:
// //           "gemini",

// //         status:
// //           "completed",
// //       });

// //     console.log(
// //       `Medical report analysis saved: ${analysis._id}`
// //     );

// //     // ==========================================
// //     // 8. RETURN RESULT
// //     // ==========================================

// //     return {

// //       success: true,

// //       report: {

// //         id:
// //           medicalReport._id,

// //         filename:
// //           medicalReport.fileName,

// //         fileType:
// //           medicalReport.fileType,

// //         reportType:
// //           medicalReport.reportType,
// //       },

// //       extractedText,

// //       analysis: {

// //         id:
// //           analysis._id,

// //         explanation:
// //           analysis.explanation,
// //       },

// //       disclaimer:
// //         "AI-assisted research/demo result. Not a clinical diagnosis.",
// //     };

// //   } catch (error) {

// //     console.error(
// //       "Medical Report Service Error:",
// //       error.message
// //     );

// //     throw error;
// //   }
// // };

// // // ==========================================
// // // EXPORT
// // // ==========================================

// // module.exports = {

// //   extractPdfText,

// //   analyzeMedicalReport,

// //   processMedicalReport,

// // };


// const fs = require("fs");
// const path = require("path");

// const pdfParse = require("pdf-parse");

// const {
//   analyzeMedicalReport,
//   analyzeMedicalReportImage,
// } = require("./geminiService");

// const MedicalReport = require("../models/MedicalReport");
// const Analysis = require("../models/Analysis");

// // ======================================================
// // EXTRACT TEXT FROM PDF
// // ======================================================

// const extractPdfText = async (filePath) => {
//   try {
//     if (!fs.existsSync(filePath)) {
//       throw new Error("PDF file not found");
//     }

//     const dataBuffer = fs.readFileSync(filePath);

//     const parser = new pdfParse.PDFParse({
//       data: dataBuffer,
//     });

//     const result = await parser.getText();

//     await parser.destroy();

//     const text = result.text
//       ? result.text.trim()
//       : "";

//     if (!text) {
//       throw new Error(
//         "No readable text found in PDF"
//       );
//     }

//     return text;
//   } catch (error) {
//     console.error(
//       "PDF Text Extraction Error:",
//       error.message
//     );

//     throw new Error(
//       "Failed to extract text from PDF"
//     );
//   }
// };

// // ======================================================
// // DETERMINE FILE TYPE
// // ======================================================

// const determineFileType = (file) => {
//   if (!file || !file.mimetype) {
//     return "unknown";
//   }

//   if (
//     file.mimetype ===
//     "application/pdf"
//   ) {
//     return "pdf";
//   }

//   if (
//     file.mimetype ===
//     "text/plain"
//   ) {
//     return "text";
//   }

//   if (
//     file.mimetype.startsWith("image/")
//   ) {
//     return "image";
//   }

//   return "other";
// };

// // ======================================================
// // PROCESS MEDICAL REPORT
// // ======================================================

// const processMedicalReport = async (
//   file,
//   userId,
//   patientInfo = {},
//   reportType = "general"
// ) => {
//   let medicalReport = null;
//   let analysis = null;

//   try {
//     // ==================================================
//     // 1. VALIDATION
//     // ==================================================

//     if (!file) {
//       throw new Error(
//         "Medical report file is required"
//       );
//     }

//     if (!userId) {
//       throw new Error(
//         "User ID is required"
//       );
//     }

//     if (!fs.existsSync(file.path)) {
//       throw new Error(
//         "Uploaded report file not found"
//       );
//     }

//     console.log(
//       "=========================================="
//     );

//     console.log(
//       "MEDICAL REPORT ANALYSIS"
//     );

//     console.log(
//       "=========================================="
//     );

//     console.log(
//       "File:",
//       file.originalname
//     );

//     console.log(
//       "User:",
//       userId
//     );

//     // ==================================================
//     // 2. DETERMINE FILE TYPE
//     // ==================================================

//     const fileType =
//       determineFileType(file);

//     console.log(
//       "File type:",
//       fileType
//     );

//     // ==================================================
//     // 3. VALIDATE REPORT TYPE
//     // ==================================================

//     const allowedReportTypes = [
//       "blood_test",
//       "radiology",
//       "pathology",
//       "prescription",
//       "general",
//       "other",
//     ];

//     if (
//       !allowedReportTypes.includes(
//         reportType
//       )
//     ) {
//       reportType = "general";
//     }

//     // ==================================================
//     // 4. EXTRACT TEXT
//     // ==================================================

//     let extractedText = "";

//     if (fileType === "pdf") {
//       console.log(
//         "Extracting PDF text..."
//       );

//       extractedText =
//         await extractPdfText(
//           file.path
//         );

//       console.log(
//         "PDF text extracted:",
//         extractedText.length,
//         "characters"
//       );
//     }

//     else if (fileType === "text") {
//       extractedText =
//         fs.readFileSync(
//           file.path,
//           "utf8"
//         ).trim();

//       if (!extractedText) {
//         throw new Error(
//           "Text report is empty"
//         );
//       }
//     }

//     else if (fileType === "image") {
//       console.log(
//         "Medical image detected."
//       );

//       /*
//        * For images Gemini Vision will analyze
//        * the original image directly.
//        */

//       extractedText = "";
//     }

//     else {
//       throw new Error(
//         "Unsupported medical report file type"
//       );
//     }

//     // ==================================================
//     // 5. SAVE MEDICAL REPORT
//     // ==================================================

//     medicalReport =
//       await MedicalReport.create({
//         user: userId,

//         fileName:
//           file.originalname,

//         filePath:
//           file.path,

//         fileType,

//         extractedText,

//         reportType,

//         analysisStatus:
//           "processing",
//       });

//     console.log(
//       "Medical Report saved:",
//       medicalReport._id.toString()
//     );

//     // ==================================================
//     // 6. GENERATE GEMINI ANALYSIS
//     // ==================================================

//     let explanation = "";

//     if (fileType === "image") {
//       console.log(
//         "Sending image to Gemini..."
//       );

//       explanation =
//         await analyzeMedicalReportImage(
//           file.path,
//           file.mimetype,
//           patientInfo
//         );
//     }

//     else {
//       console.log(
//         "Sending extracted text to Gemini..."
//       );

//       explanation =
//         await analyzeMedicalReport(
//           extractedText,
//           patientInfo
//         );
//     }

//     console.log(
//       "Gemini analysis completed."
//     );

//     // ==================================================
//     // 7. SAVE ANALYSIS
//     // ==================================================

//     analysis =
//       await Analysis.create({
//         user: userId,

//         medicalReport:
//           medicalReport._id,

//         analysisType:
//           "medical_report",

//         prediction:
//           "Medical Report Analysis",

//         findings: [
//           "Medical report analyzed using AI assistance.",
//         ],

//         summary:
//           "The uploaded medical report was processed and analyzed using the healthcare AI system.",

//         explanation:
//           explanation || "",

//         recommendations: [
//           "Review the report with a qualified healthcare professional.",
//           "Do not make medical decisions based only on this AI analysis.",
//         ],

//         aiProvider:
//           "gemini",

//         status:
//           "completed",
//       });

//     console.log(
//       "Analysis saved:",
//       analysis._id.toString()
//     );

//     // ==================================================
//     // 8. LINK ANALYSIS TO MEDICAL REPORT
//     // ==================================================

//     medicalReport.analysis =
//       analysis._id;

//     medicalReport.analysisStatus =
//       "completed";

//     await medicalReport.save();

//     console.log(
//       "Analysis linked to Medical Report."
//     );

//     // ==================================================
//     // 9. RETURN COMPLETE DATA
//     // ==================================================

//     return {
//       success: true,

//       report: {
//         id:
//           medicalReport._id,

//         _id:
//           medicalReport._id,

//         filename:
//           medicalReport.fileName,

//         fileName:
//           medicalReport.fileName,

//         fileType:
//           medicalReport.fileType,

//         reportType:
//           medicalReport.reportType,

//         extractedText:
//           medicalReport.extractedText,

//         analysisStatus:
//           medicalReport.analysisStatus,

//         uploadDate:
//           medicalReport.uploadDate,

//         createdAt:
//           medicalReport.createdAt,

//         analysis:
//           {
//             id:
//               analysis._id,

//             _id:
//               analysis._id,

//             analysisType:
//               analysis.analysisType,

//             prediction:
//               analysis.prediction,

//             confidence:
//               analysis.confidence,

//             findings:
//               analysis.findings,

//             summary:
//               analysis.summary,

//             explanation:
//               analysis.explanation,

//             recommendations:
//               analysis.recommendations,

//             aiProvider:
//               analysis.aiProvider,

//             status:
//               analysis.status,

//             createdAt:
//               analysis.createdAt,
//           },
//       },

//       extractedText,

//       analysis: {
//         id:
//           analysis._id,

//         _id:
//           analysis._id,

//         explanation:
//           analysis.explanation,

//         prediction:
//           analysis.prediction,

//         confidence:
//           analysis.confidence,

//         findings:
//           analysis.findings,

//         summary:
//           analysis.summary,

//         recommendations:
//           analysis.recommendations,

//         aiProvider:
//           analysis.aiProvider,

//         status:
//           analysis.status,
//       },

//       disclaimer:
//         "AI-assisted health information only. Not a clinical diagnosis. Please consult a qualified healthcare professional.",
//     };
//   } catch (error) {
//     console.error(
//       "=========================================="
//     );

//     console.error(
//       "MEDICAL REPORT ANALYSIS ERROR"
//     );

//     console.error(
//       error.message
//     );

//     console.error(
//       "=========================================="
//     );

//     // ==================================================
//     // MARK REPORT AS FAILED
//     // ==================================================

//     if (medicalReport) {
//       try {
//         medicalReport.analysisStatus =
//           "failed";

//         await medicalReport.save();
//       } catch (updateError) {
//         console.error(
//           "Failed to update report status:",
//           updateError.message
//         );
//       }
//     }

//     // ==================================================
//     // MARK ANALYSIS AS FAILED
//     // ==================================================

//     if (analysis) {
//       try {
//         analysis.status =
//           "failed";

//         await analysis.save();
//       } catch (analysisError) {
//         console.error(
//           "Failed to update analysis status:",
//           analysisError.message
//         );
//       }
//     }

//     throw error;
//   }
// };

// // ======================================================
// // EXPORTS
// // ======================================================

// module.exports = {
//   extractPdfText,
//   determineFileType,
//   processMedicalReport,
// };



const fs = require("fs");
const path = require("path");

const pdfParse = require("pdf-parse");

const {
  analyzeMedicalReport,
  analyzeMedicalReportImage,
} = require("./geminiService");

const MedicalReport = require("../models/MedicalReport");
const Analysis = require("../models/Analysis");

const {
  attachMedicalReportContext,
} = require("./patientContextService");

// ======================================================
// EXTRACT TEXT FROM PDF
// ======================================================

const extractPdfText = async (filePath) => {
  try {
    if (!fs.existsSync(filePath)) {
      throw new Error("PDF file not found");
    }

    const dataBuffer = fs.readFileSync(filePath);

    const parser = new pdfParse.PDFParse({
      data: dataBuffer,
    });

    const result = await parser.getText();

    await parser.destroy();

    const text = result.text
      ? result.text.trim()
      : "";

    if (!text) {
      throw new Error("No readable text found in PDF");
    }

    return text;
  } catch (error) {
    console.error(
      "PDF Text Extraction Error:",
      error.message
    );

    throw new Error(
      "Failed to extract text from PDF"
    );
  }
};

// ======================================================
// DETERMINE FILE TYPE
// ======================================================

const determineFileType = (file) => {
  if (!file || !file.mimetype) {
    return "unknown";
  }

  if (file.mimetype === "application/pdf") {
    return "pdf";
  }

  if (file.mimetype === "text/plain") {
    return "text";
  }

  if (file.mimetype.startsWith("image/")) {
    return "image";
  }

  return "other";
};

// ======================================================
// PROCESS MEDICAL REPORT
// ======================================================

const processMedicalReport = async (
  file,
  userId,
  patientInfo = {},
  reportType = "general",
  caseId = null
) => {
  let medicalReport = null;
  let analysis = null;

  try {
    // ==================================================
    // 1. VALIDATION
    // ==================================================

    if (!file) {
      throw new Error(
        "Medical report file is required"
      );
    }

    if (!userId) {
      throw new Error(
        "User ID is required"
      );
    }

    if (!fs.existsSync(file.path)) {
      throw new Error(
        "Uploaded report file not found"
      );
    }

    console.log(
      "=========================================="
    );

    console.log(
      "MEDICAL REPORT ANALYSIS"
    );

    console.log(
      "=========================================="
    );

    console.log(
      "File:",
      file.originalname
    );

    console.log(
      "User:",
      userId
    );

    console.log(
      "Case:",
      caseId || "Standalone"
    );

    // ==================================================
    // 2. DETERMINE FILE TYPE
    // ==================================================

    const fileType =
      determineFileType(file);

    console.log(
      "File type:",
      fileType
    );

    // ==================================================
    // 3. VALIDATE REPORT TYPE
    // ==================================================

    const allowedReportTypes = [
      "blood_test",
      "radiology",
      "pathology",
      "prescription",
      "general",
      "other",
    ];

    if (
      !allowedReportTypes.includes(
        reportType
      )
    ) {
      reportType = "general";
    }

    // ==================================================
    // 4. EXTRACT TEXT
    // ==================================================

    let extractedText = "";

    if (fileType === "pdf") {
      console.log(
        "Extracting PDF text..."
      );

      extractedText =
        await extractPdfText(
          file.path
        );

      console.log(
        "PDF text extracted:",
        extractedText.length,
        "characters"
      );
    }

    else if (fileType === "text") {
      extractedText =
        fs.readFileSync(
          file.path,
          "utf8"
        ).trim();

      if (!extractedText) {
        throw new Error(
          "Text report is empty"
        );
      }
    }

    else if (fileType === "image") {
      console.log(
        "Medical image detected."
      );

      // Image will be analyzed directly
      // using Gemini Vision.
      extractedText = "";
    }

    else {
      throw new Error(
        "Unsupported medical report file type"
      );
    }

    // ==================================================
    // 5. SAVE MEDICAL REPORT
    // ==================================================

    medicalReport =
      await MedicalReport.create({
        user: userId,

        fileName:
          file.originalname,

        filePath:
          file.path,

        fileType,

        extractedText,

        reportType,

        analysisStatus:
          "processing",
      });

    console.log(
      "Medical Report saved:",
      medicalReport._id.toString()
    );

    // ==================================================
    // 6. GENERATE GEMINI ANALYSIS
    // ==================================================

    let explanation = "";

    if (fileType === "image") {
      console.log(
        "Sending image to Gemini..."
      );

      explanation =
        await analyzeMedicalReportImage(
          file.path,
          file.mimetype,
          patientInfo
        );
    }

    else {
      console.log(
        "Sending extracted text to Gemini..."
      );

      explanation =
        await analyzeMedicalReport(
          extractedText,
          patientInfo
        );
    }

    console.log(
      "Gemini analysis completed."
    );

    // ==================================================
    // 7. SAVE AI ANALYSIS
    // ==================================================

    analysis =
      await Analysis.create({
        user: userId,

        medicalReport:
          medicalReport._id,

        analysisType:
          "medical_report",

        prediction:
          "Medical Report Analysis",

        findings: [
          "Medical report analyzed using AI assistance.",
        ],

        summary:
          "The uploaded medical report was processed and analyzed using the healthcare AI system.",

        explanation:
          explanation || "",

        recommendations: [
          "Review the report with a qualified healthcare professional.",
          "Do not make medical decisions based only on this AI analysis.",
        ],

        aiProvider:
          "gemini",

        status:
          "completed",
      });

    console.log(
      "Analysis saved:",
      analysis._id.toString()
    );

    // ==================================================
    // 8. LINK ANALYSIS TO MEDICAL REPORT
    // ==================================================

    medicalReport.analysis =
      analysis._id;

    medicalReport.analysisStatus =
      "completed";

    await medicalReport.save();

    console.log(
      "Analysis linked to Medical Report."
    );

    // ==================================================
    // 9. CONNECT TO PATIENT CASE
    // ==================================================

    let caseConnection = null;

    if (caseId) {
      try {
        caseConnection =
          await attachMedicalReportContext(
            userId,
            medicalReport._id,
            caseId
          );

        console.log(
          "Medical report connected to PatientCase:",
          caseId
        );
      } catch (caseError) {
        console.error(
          "PatientCase connection failed:",
          caseError.message
        );

        // Do NOT fail the medical report analysis
        // just because case connection failed.
        caseConnection = {
          success: false,
          message:
            "Medical report analyzed successfully, but it could not be connected to the patient case.",
        };
      }
    }

    // ==================================================
    // 10. RETURN COMPLETE DATA
    // ==================================================

    return {
      success: true,

      mode:
        caseId
          ? "personalized"
          : "standalone",

      caseId:
        caseId || null,

      caseConnection,

      report: {
        id:
          medicalReport._id,

        _id:
          medicalReport._id,

        filename:
          medicalReport.fileName,

        fileName:
          medicalReport.fileName,

        fileType:
          medicalReport.fileType,

        reportType:
          medicalReport.reportType,

        extractedText:
          medicalReport.extractedText,

        analysisStatus:
          medicalReport.analysisStatus,

        uploadDate:
          medicalReport.uploadDate,

        createdAt:
          medicalReport.createdAt,
      },

      extractedText,

      analysis: {
        id:
          analysis._id,

        _id:
          analysis._id,

        analysisType:
          analysis.analysisType,

        prediction:
          analysis.prediction,

        confidence:
          analysis.confidence,

        findings:
          analysis.findings,

        summary:
          analysis.summary,

        explanation:
          analysis.explanation,

        recommendations:
          analysis.recommendations,

        aiProvider:
          analysis.aiProvider,

        status:
          analysis.status,

        createdAt:
          analysis.createdAt,
      },

      disclaimer:
        "AI-assisted health information only. Not a clinical diagnosis. Please consult a qualified healthcare professional.",
    };
  } catch (error) {
    console.error(
      "=========================================="
    );

    console.error(
      "MEDICAL REPORT ANALYSIS ERROR"
    );

    console.error(
      "=========================================="
    );

    console.error(
      error.message
    );

    // ==================================================
    // MARK REPORT AS FAILED
    // ==================================================

    if (medicalReport) {
      try {
        medicalReport.analysisStatus =
          "failed";

        await medicalReport.save();
      } catch (updateError) {
        console.error(
          "Failed to update report status:",
          updateError.message
        );
      }
    }

    // ==================================================
    // MARK ANALYSIS AS FAILED
    // ==================================================

    if (analysis) {
      try {
        analysis.status =
          "failed";

        await analysis.save();
      } catch (analysisError) {
        console.error(
          "Failed to update analysis status:",
          analysisError.message
        );
      }
    }

    throw error;
  }
};

// ======================================================
// EXPORTS
// ======================================================

module.exports = {
  extractPdfText,
  determineFileType,
  processMedicalReport,
};