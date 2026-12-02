

// // const fs = require("fs");
// // const path = require("path");

// // const MedicalReport = require("../models/MedicalReport");
// // const Analysis = require("../models/Analysis");

// // const {
// //   analyzeMedicalReport,
// //   extractTextFromMedicalImage,
// // } = require("../services/geminiService");

// // // ======================================================
// // // UPLOAD MEDICAL REPORT
// // // ======================================================

// // const uploadReportController = async (req, res) => {
// //   try {
// //     // --------------------------------------------------
// //     // Check file
// //     // --------------------------------------------------

// //     if (!req.file) {
// //       return res.status(400).json({
// //         success: false,
// //         message: "Please upload a medical report file.",
// //       });
// //     }

// //     console.log("==========================================");
// //     console.log("MEDICAL REPORT UPLOAD");
// //     console.log("==========================================");

// //     console.log("Original file:", req.file.originalname);
// //     console.log("Saved file:", req.file.path);
// //     console.log("MIME type:", req.file.mimetype);
// //     console.log("Size:", req.file.size);

// //     // --------------------------------------------------
// //     // Determine file type
// //     // --------------------------------------------------

// //     const extension = path
// //       .extname(req.file.originalname)
// //       .toLowerCase();

// //     let fileType = "image";

// //     if (extension === ".pdf") {
// //       fileType = "pdf";
// //     } else if (
// //       [".jpg", ".jpeg", ".png", ".webp"].includes(extension)
// //     ) {
// //       fileType = "image";
// //     } else if (
// //       [".txt"].includes(extension)
// //     ) {
// //       fileType = "text";
// //     }

// //     // --------------------------------------------------
// //     // Create database record
// //     // --------------------------------------------------

// //     const report = await MedicalReport.create({
// //       user: req.user._id,

// //       fileName: req.file.originalname,

// //       filePath: req.file.path,

// //       fileType,

// //       extractedText: "",

// //       reportType: "general",
// //     });

// //     console.log("Report saved:", report._id);

// //     // --------------------------------------------------
// //     // IMPORTANT:
// //     // Return reportId directly.
// //     // Frontend needs this for /analyze
// //     // --------------------------------------------------

// //     return res.status(201).json({
// //       success: true,

// //       message: "Medical report uploaded successfully.",

// //       reportId: report._id,

// //       report: {
// //         _id: report._id,
// //         id: report._id,

// //         fileName: report.fileName,

// //         filePath: report.filePath,

// //         fileType: report.fileType,

// //         reportType: report.reportType,

// //         extractedText: report.extractedText,

// //         createdAt: report.createdAt,
// //       },
// //     });
// //   } catch (error) {
// //     console.error("==========================================");
// //     console.error("UPLOAD REPORT ERROR");
// //     console.error("==========================================");
// //     console.error(error);

// //     return res.status(500).json({
// //       success: false,
// //       message: "Failed to upload medical report.",
// //       error: error.message,
// //     });
// //   }
// // };

// // // ======================================================
// // // ANALYZE MEDICAL REPORT
// // // ======================================================

// // const analyzeReportController = async (req, res) => {
// //   try {
// //     const { reportId, reportText } = req.body || {} ;

// //     console.log("==========================================");
// //     console.log("MEDICAL REPORT ANALYSIS");
// //     console.log("==========================================");
// //     console.log("Report ID:", reportId);

// //     if (!reportId && !reportText) {
// //       return res.status(400).json({
// //         success: false,
// //         message: "Please provide reportId or reportText.",
// //       });
// //     }

// //     let report = null;
// //     let text = reportText || "";

// //     // ==================================================
// //     // FIND REPORT
// //     // ==================================================

// //     if (reportId) {
// //       report = await MedicalReport.findOne({
// //         _id: reportId,
// //         user: req.user._id,
// //       });

// //       if (!report) {
// //         return res.status(404).json({
// //           success: false,
// //           message: "Medical report not found.",
// //         });
// //       }

// //       console.log("Report found:", report.fileName);
// //       console.log("File type:", report.fileType);
// //       console.log("File path:", report.filePath);

// //       // ==================================================
// //       // EXISTING EXTRACTED TEXT
// //       // ==================================================

// //       if (
// //         report.extractedText &&
// //         report.extractedText.trim()
// //       ) {
// //         text = report.extractedText;
// //       }

// //       // ==================================================
// //       // PDF EXTRACTION
// //       // ==================================================

// //       if (
// //         !text.trim() &&
// //         report.fileType === "pdf"
// //       ) {
// //         console.log("Extracting PDF text...");

// //         if (!fs.existsSync(report.filePath)) {
// //           return res.status(404).json({
// //             success: false,
// //             message: "Report file not found on server.",
// //           });
// //         }

// //         const pdfBuffer = fs.readFileSync(
// //           report.filePath
// //         );

// //         const pdfParseModule =
// //           require("pdf-parse");

// //         const pdfParse =
// //           pdfParseModule.default ||
// //           pdfParseModule;

// //         const pdfData =
// //           await pdfParse(pdfBuffer);

// //         text = pdfData.text || "";

// //         console.log(
// //           "PDF extracted characters:",
// //           text.length
// //         );

// //         // Save extracted text
// //         report.extractedText = text.trim();

// //         await report.save();

// //         console.log(
// //           "Extracted text saved to MongoDB."
// //         );
// //       }

// //       // ==================================================
// //       // IMAGE OCR USING GEMINI
// //       // ==================================================

// //       if (
// //         !text.trim() &&
// //         report.fileType === "image"
// //       ) {
// //         console.log(
// //           "No text available. Sending image to Gemini OCR..."
// //         );

// //         if (!fs.existsSync(report.filePath)) {
// //           return res.status(404).json({
// //             success: false,
// //             message: "Report image not found on server.",
// //           });
// //         }

// //         text =
// //           await extractTextFromMedicalImage(
// //             report.filePath
// //           );

// //         if (text) {
// //           text = text.trim();

// //           report.extractedText = text;

// //           await report.save();

// //           console.log(
// //             "Gemini OCR text saved to MongoDB."
// //           );
// //         }
// //       }
// //     }

// //     // ==================================================
// //     // FINAL TEXT CHECK
// //     // ==================================================

// //     if (!text || !text.trim()) {
// //       return res.status(400).json({
// //         success: false,

// //         message:
// //           "Could not extract text from this medical report.",

// //         reportId: report
// //           ? report._id
// //           : null,

// //         hint:
// //           "The uploaded file may be scanned/image-only or contain no readable text.",
// //       });
// //     }

// //     console.log(
// //       "Text available for Gemini:",
// //       text.length,
// //       "characters"
// //     );

// //     // ==================================================
// //     // GEMINI ANALYSIS
// //     // ==================================================

// //     console.log(
// //       "Sending extracted report to Gemini..."
// //     );

// //     const aiResult =
// //       await analyzeMedicalReport(text);

// //     console.log(
// //       "Gemini analysis completed."
// //     );

// //     // ==================================================
// //     // SAVE ANALYSIS
// //     // ==================================================

// //     const analysis = await Analysis.create({
// //   user: req.user._id,

// //   medicalReport: report
// //     ? report._id
// //     : undefined,

// //   analysisType: "medical_report",

// //   prediction:
// //     aiResult?.prediction ||
// //     "Medical Report",

// //   confidence:
// //     typeof aiResult?.confidence === "number"
// //       ? aiResult.confidence
// //       : null,

// //   findings:
// //     Array.isArray(aiResult?.findings)
// //       ? aiResult.findings
// //       : [],

// //   summary:
// //     aiResult?.summary || "",

// //   explanation:
// //     aiResult?.explanation ||
// //     aiResult?.analysis ||
// //     "",

// //   recommendations:
// //     Array.isArray(
// //       aiResult?.recommendations
// //     )
// //       ? aiResult.recommendations
// //       : [],

// //   aiProvider: "gemini",

// //   status: "completed",
// // });

// //     // ==================================================
// //     // RESPONSE
// //     // ==================================================

// //     return res.status(200).json({
// //       success: true,

// //       message:
// //         "Medical report analyzed successfully.",

// //       reportId: report
// //         ? report._id
// //         : null,

// //       analysisId:
// //         analysis._id,

// //       extractedText: text,

// //       analysis: {
// //         id: analysis._id,

// //         prediction:
// //           analysis.prediction,

// //         confidence:
// //           analysis.confidence,

// //         findings:
// //           analysis.findings,

// //         summary:
// //           analysis.summary,

// //         explanation:
// //           analysis.explanation,

// //         recommendations:
// //           analysis.recommendations,

// //         status:
// //           analysis.status,
// //       },

// //       aiProvider: "gemini",

// //       disclaimer:
// //         "AI-assisted health information only. Not a clinical diagnosis.",
// //     });
// //   } catch (error) {
// //     console.error(
// //       "=========================================="
// //     );

// //     console.error(
// //       "ANALYZE REPORT ERROR"
// //     );

// //     console.error(
// //       "=========================================="
// //     );

// //     console.error(error);

// //     return res.status(500).json({
// //       success: false,

// //       message:
// //         "Failed to analyze medical report.",

// //       error:
// //         error.message,
// //     });
// //   }
// // };

// // // ======================================================
// // // GET ALL REPORTS
// // // ======================================================

// // const getReportsController = async (req, res) => {
// //   try {
// //     const reports = await MedicalReport.find({
// //       user: req.user._id,
// //     }).sort({
// //       createdAt: -1,
// //     });

// //     return res.status(200).json({
// //       success: true,

// //       count: reports.length,

// //       reports,
// //     });
// //   } catch (error) {
// //     console.error("Get reports error:", error);

// //     return res.status(500).json({
// //       success: false,
// //       message: "Failed to load reports.",
// //       error: error.message,
// //     });
// //   }
// // };

// // // ======================================================
// // // GET ONE REPORT
// // // ======================================================

// // // ======================================================
// // // GET ONE REPORT WITH ANALYSIS
// // // ======================================================

// // const getReportController = async (req, res) => {
// //   try {
// //     const report = await MedicalReport.findOne({
// //       _id: req.params.id,
// //       user: req.user._id,
// //     });

// //     if (!report) {
// //       return res.status(404).json({
// //         success: false,
// //         message: "Medical report not found.",
// //       });
// //     }

// //     // Find analysis belonging to this report
// //     const analysis = await Analysis.findOne({
// //       medicalReport: report._id,
// //       user: req.user._id,
// //     }).sort({
// //       createdAt: -1,
// //     });

// //     return res.status(200).json({
// //       success: true,

// //       report: {
// //         id: report._id,
// //         fileName: report.fileName,
// //         filePath: report.filePath,
// //         fileType: report.fileType,
// //         reportType: report.reportType,
// //         extractedText: report.extractedText,
// //         uploadDate: report.uploadDate,
// //         createdAt: report.createdAt,
// //         updatedAt: report.updatedAt,
// //       },

// //       analysis: analysis
// //         ? {
// //             id: analysis._id,
// //             analysisType: analysis.analysisType,
// //             prediction: analysis.prediction,
// //             confidence: analysis.confidence,
// //             findings: analysis.findings,
// //             summary: analysis.summary,
// //             explanation: analysis.explanation,
// //             recommendations: analysis.recommendations,
// //             aiProvider: analysis.aiProvider,
// //             status: analysis.status,
// //             createdAt: analysis.createdAt,
// //             updatedAt: analysis.updatedAt,
// //           }
// //         : null,
// //     });
// //   } catch (error) {
// //     console.error("Get report with analysis error:", error);

// //     return res.status(500).json({
// //       success: false,
// //       message: "Failed to load report.",
// //       error: error.message,
// //     });
// //   }
// // };

// // // ======================================================
// // // DELETE REPORT
// // // ======================================================

// // const deleteReportController = async (req, res) => {
// //   try {
// //     const report = await MedicalReport.findOne({
// //       _id: req.params.id,
// //       user: req.user._id,
// //     });

// //     if (!report) {
// //       return res.status(404).json({
// //         success: false,
// //         message: "Medical report not found.",
// //       });
// //     }

// //     // --------------------------------------------------
// //     // Delete physical file
// //     // --------------------------------------------------

// //     if (
// //       report.filePath &&
// //       fs.existsSync(report.filePath)
// //     ) {
// //       fs.unlinkSync(report.filePath);

// //       console.log(
// //         "Deleted file:",
// //         report.filePath
// //       );
// //     }

// //     // --------------------------------------------------
// //     // Delete database record
// //     // --------------------------------------------------

// //     await MedicalReport.deleteOne({
// //       _id: report._id,
// //     });

// //     // --------------------------------------------------
// //     // Delete related analyses
// //     // --------------------------------------------------

// //     await Analysis.deleteMany({
// //       medicalReport: report._id,
// //       user: req.user._id,
// //     });

// //     return res.status(200).json({
// //       success: true,

// //       message:
// //         "Medical report deleted successfully.",
// //     });
// //   } catch (error) {
// //     console.error("Delete report error:", error);

// //     return res.status(500).json({
// //       success: false,
// //       message: "Failed to delete report.",
// //       error: error.message,
// //     });
// //   }
// // };

// // // ======================================================
// // // EXPORT
// // // ======================================================

// // module.exports = {
// //   uploadReportController,
// //   analyzeReportController,
// //   getReportsController,
// //   getReportController,
// //   deleteReportController,
// // };




// const fs = require("fs");
// const path = require("path");

// const MedicalReport = require("../models/MedicalReport");
// const Analysis = require("../models/Analysis");

// const {
//   analyzeMedicalReport,
//   extractTextFromMedicalImage,
// } = require("../services/geminiService");

// // ======================================================
// // UPLOAD MEDICAL REPORT
// // ======================================================

// const uploadReportController = async (req, res) => {
//   try {
//     // --------------------------------------------------
//     // Check file
//     // --------------------------------------------------

//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message: "Please upload a medical report file.",
//       });
//     }

//     console.log("==========================================");
//     console.log("MEDICAL REPORT UPLOAD");
//     console.log("==========================================");

//     console.log("Original file:", req.file.originalname);
//     console.log("Saved file:", req.file.path);
//     console.log("MIME type:", req.file.mimetype);
//     console.log("Size:", req.file.size);

//     // --------------------------------------------------
//     // Determine file type
//     // --------------------------------------------------

//     const extension = path
//       .extname(req.file.originalname)
//       .toLowerCase();

//     let fileType = "image";

//     if (extension === ".pdf") {
//       fileType = "pdf";
//     } else if (
//       [".jpg", ".jpeg", ".png", ".webp"].includes(extension)
//     ) {
//       fileType = "image";
//     } else if (
//       [".txt"].includes(extension)
//     ) {
//       fileType = "text";
//     }

//     // --------------------------------------------------
//     // Create database record
//     // --------------------------------------------------

//     const report = await MedicalReport.create({
//       user: req.user._id,

//       fileName: req.file.originalname,

//       filePath: req.file.path,

//       fileType,

//       extractedText: "",

//       reportType: "general",
//     });

//     console.log("Report saved:", report._id);

//     // --------------------------------------------------
//     // IMPORTANT:
//     // Return reportId directly.
//     // Frontend needs this for /analyze
//     // --------------------------------------------------

//     return res.status(201).json({
//       success: true,

//       message: "Medical report uploaded successfully.",

//       reportId: report._id,

//       report: {
//         _id: report._id,
//         id: report._id,

//         fileName: report.fileName,

//         filePath: report.filePath,

//         fileType: report.fileType,

//         reportType: report.reportType,

//         extractedText: report.extractedText,

//         createdAt: report.createdAt,
//       },
//     });
//   } catch (error) {
//     console.error("==========================================");
//     console.error("UPLOAD REPORT ERROR");
//     console.error("==========================================");
//     console.error(error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to upload medical report.",
//       error: error.message,
//     });
//   }
// };

// // ======================================================
// // ANALYZE MEDICAL REPORT
// // ======================================================

// const analyzeReportController = async (req, res) => {
//   try {
//     const { reportId, reportText } = req.body || {} ;

//     console.log("==========================================");
//     console.log("MEDICAL REPORT ANALYSIS");
//     console.log("==========================================");
//     console.log("Report ID:", reportId);

//     if (!reportId && !reportText) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide reportId or reportText.",
//       });
//     }

//     let report = null;
//     let text = reportText || "";

//     // ==================================================
//     // FIND REPORT
//     // ==================================================

//     if (reportId) {
//       report = await MedicalReport.findOne({
//         _id: reportId,
//         user: req.user._id,
//       });

//       if (!report) {
//         return res.status(404).json({
//           success: false,
//           message: "Medical report not found.",
//         });
//       }

//       console.log("Report found:", report.fileName);
//       console.log("File type:", report.fileType);
//       console.log("File path:", report.filePath);

//       // ==================================================
//       // EXISTING EXTRACTED TEXT
//       // ==================================================

//       if (
//         report.extractedText &&
//         report.extractedText.trim()
//       ) {
//         text = report.extractedText;
//       }

//       // ==================================================
//       // PDF EXTRACTION
//       // ==================================================

//       if (
//         !text.trim() &&
//         report.fileType === "pdf"
//       ) {
//         console.log("Extracting PDF text...");

//         if (!fs.existsSync(report.filePath)) {
//           return res.status(404).json({
//             success: false,
//             message: "Report file not found on server.",
//           });
//         }

//         const pdfBuffer = fs.readFileSync(
//           report.filePath
//         );

//         const pdfParseModule =
//           require("pdf-parse");

//         const pdfParse =
//           pdfParseModule.default ||
//           pdfParseModule;

//         const pdfData =
//           await pdfParse(pdfBuffer);

//         text = pdfData.text || "";

//         console.log(
//           "PDF extracted characters:",
//           text.length
//         );

//         // Save extracted text
//         report.extractedText = text.trim();

//         await report.save();

//         console.log(
//           "Extracted text saved to MongoDB."
//         );
//       }

//       // ==================================================
//       // IMAGE OCR USING GEMINI
//       // ==================================================

//       if (
//         !text.trim() &&
//         report.fileType === "image"
//       ) {
//         console.log(
//           "No text available. Sending image to Gemini OCR..."
//         );

//         if (!fs.existsSync(report.filePath)) {
//           return res.status(404).json({
//             success: false,
//             message: "Report image not found on server.",
//           });
//         }

//         text =
//           await extractTextFromMedicalImage(
//             report.filePath
//           );

//         if (text) {
//           text = text.trim();

//           report.extractedText = text;

//           await report.save();

//           console.log(
//             "Gemini OCR text saved to MongoDB."
//           );
//         }
//       }
//     }

//     // ==================================================
//     // FINAL TEXT CHECK
//     // ==================================================

//     if (!text || !text.trim()) {
//       return res.status(400).json({
//         success: false,

//         message:
//           "Could not extract text from this medical report.",

//         reportId: report
//           ? report._id
//           : null,

//         hint:
//           "The uploaded file may be scanned/image-only or contain no readable text.",
//       });
//     }

//     console.log(
//       "Text available for Gemini:",
//       text.length,
//       "characters"
//     );

//     // ==================================================
//     // GEMINI ANALYSIS
//     // ==================================================

//     console.log(
//       "Sending extracted report to Gemini..."
//     );

//     const aiResult =
//       await analyzeMedicalReport(text);

//     console.log(
//       "Gemini analysis completed."
//     );

//     // ==================================================
//     // SAVE ANALYSIS
//     // ==================================================

//     const analysis = await Analysis.create({
//   user: req.user._id,

//   medicalReport: report
//     ? report._id
//     : undefined,

//   analysisType: "medical_report",

//   prediction:
//     aiResult?.prediction ||
//     "Medical Report",

//   confidence:
//     typeof aiResult?.confidence === "number"
//       ? aiResult.confidence
//       : null,

//   findings:
//     Array.isArray(aiResult?.findings)
//       ? aiResult.findings
//       : [],

//   summary:
//     aiResult?.summary || "",

//   explanation:
//     aiResult?.explanation ||
//     aiResult?.analysis ||
//     "",

//   recommendations:
//     Array.isArray(
//       aiResult?.recommendations
//     )
//       ? aiResult.recommendations
//       : [],

//   aiProvider: "gemini",

//   status: "completed",
// });

//     // ==================================================
//     // RESPONSE
//     // ==================================================

//     return res.status(200).json({
//       success: true,

//       message:
//         "Medical report analyzed successfully.",

//       reportId: report
//         ? report._id
//         : null,

//       analysisId:
//         analysis._id,

//       extractedText: text,

//       analysis: {
//         id: analysis._id,

//         prediction:
//           analysis.prediction,

//         confidence:
//           analysis.confidence,

//         findings:
//           analysis.findings,

//         summary:
//           analysis.summary,

//         explanation:
//           analysis.explanation,

//         recommendations:
//           analysis.recommendations,

//         status:
//           analysis.status,
//       },

//       aiProvider: "gemini",

//       disclaimer:
//         "AI-assisted health information only. Not a clinical diagnosis.",
//     });
//   } catch (error) {
//     console.error(
//       "=========================================="
//     );

//     console.error(
//       "ANALYZE REPORT ERROR"
//     );

//     console.error(
//       "=========================================="
//     );

//     console.error(error);

//     return res.status(500).json({
//       success: false,

//       message:
//         "Failed to analyze medical report.",

//       error:
//         error.message,
//     });
//   }
// };

// // ======================================================
// // GET ALL REPORTS
// // ======================================================

// const getReportsController = async (req, res) => {
//   try {
//     const reports = await MedicalReport.find({
//       user: req.user._id,
//     }).sort({
//       createdAt: -1,
//     });

//     return res.status(200).json({
//       success: true,

//       count: reports.length,

//       reports,
//     });
//   } catch (error) {
//     console.error("Get reports error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to load reports.",
//       error: error.message,
//     });
//   }
// };

// // ======================================================
// // GET ONE REPORT
// // ======================================================

// // ======================================================
// // GET ONE REPORT WITH ANALYSIS
// // ======================================================

// const getReportController = async (req, res) => {
//   try {
//     const report = await MedicalReport.findOne({
//       _id: req.params.id,
//       user: req.user._id,
//     });

//     if (!report) {
//       return res.status(404).json({
//         success: false,
//         message: "Medical report not found.",
//       });
//     }

//     // Find analysis belonging to this report
//     const analysis = await Analysis.findOne({
//       medicalReport: report._id,
//       user: req.user._id,
//     }).sort({
//       createdAt: -1,
//     });

//     return res.status(200).json({
//       success: true,

//       report: {
//         id: report._id,
//         fileName: report.fileName,
//         filePath: report.filePath,
//         fileType: report.fileType,
//         reportType: report.reportType,
//         extractedText: report.extractedText,
//         uploadDate: report.uploadDate,
//         createdAt: report.createdAt,
//         updatedAt: report.updatedAt,
//       },

//       analysis: analysis
//         ? {
//             id: analysis._id,
//             analysisType: analysis.analysisType,
//             prediction: analysis.prediction,
//             confidence: analysis.confidence,
//             findings: analysis.findings,
//             summary: analysis.summary,
//             explanation: analysis.explanation,
//             recommendations: analysis.recommendations,
//             aiProvider: analysis.aiProvider,
//             status: analysis.status,
//             createdAt: analysis.createdAt,
//             updatedAt: analysis.updatedAt,
//           }
//         : null,
//     });
//   } catch (error) {
//     console.error("Get report with analysis error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to load report.",
//       error: error.message,
//     });
//   }
// };

// // ======================================================
// // DELETE REPORT
// // ======================================================

// const deleteReportController = async (req, res) => {
//   try {
//     const report = await MedicalReport.findOne({
//       _id: req.params.id,
//       user: req.user._id,
//     });

//     if (!report) {
//       return res.status(404).json({
//         success: false,
//         message: "Medical report not found.",
//       });
//     }

//     // --------------------------------------------------
//     // Delete physical file
//     // --------------------------------------------------

//     if (
//       report.filePath &&
//       fs.existsSync(report.filePath)
//     ) {
//       fs.unlinkSync(report.filePath);

//       console.log(
//         "Deleted file:",
//         report.filePath
//       );
//     }

//     // --------------------------------------------------
//     // Delete database record
//     // --------------------------------------------------

//     await MedicalReport.deleteOne({
//       _id: report._id,
//     });

//     // --------------------------------------------------
//     // Delete related analyses
//     // --------------------------------------------------

//     await Analysis.deleteMany({
//       medicalReport: report._id,
//       user: req.user._id,
//     });

//     return res.status(200).json({
//       success: true,

//       message:
//         "Medical report deleted successfully.",
//     });
//   } catch (error) {
//     console.error("Delete report error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to delete report.",
//       error: error.message,
//     });
//   }
// };

// // ======================================================
// // EXPORT
// // ======================================================

// module.exports = {
//   uploadReportController,
//   analyzeReportController,
//   getReportsController,
//   getReportController,
//   deleteReportController,
// };


const fs = require("fs");
const path = require("path");

const MedicalReport =
  require("../models/MedicalReport");

const Analysis =
  require("../models/Analysis");

const {
  analyzeMedicalReport,
  extractTextFromMedicalImage,
} = require("../services/geminiService");

const {
  attachMedicalReportContext,
} = require("../services/patientContextService");

// ======================================================
// UPLOAD MEDICAL REPORT
// ======================================================

const uploadReportController = async (
  req,
  res
) => {
  try {
    // --------------------------------------------------
    // Check file
    // --------------------------------------------------

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message:
          "Please upload a medical report file.",
      });
    }

    console.log(
      "=========================================="
    );

    console.log(
      "MEDICAL REPORT UPLOAD"
    );

    console.log(
      "=========================================="
    );

    console.log(
      "Original file:",
      req.file.originalname
    );

    console.log(
      "Saved file:",
      req.file.path
    );

    console.log(
      "MIME type:",
      req.file.mimetype
    );

    console.log(
      "Size:",
      req.file.size
    );

    // --------------------------------------------------
    // Determine file type
    // --------------------------------------------------

    const extension = path
      .extname(req.file.originalname)
      .toLowerCase();

    let fileType = "image";

    if (extension === ".pdf") {
      fileType = "pdf";
    }

    else if (
      [".jpg", ".jpeg", ".png", ".webp"]
        .includes(extension)
    ) {
      fileType = "image";
    }

    else if (
      [".txt"].includes(extension)
    ) {
      fileType = "text";
    }

    // --------------------------------------------------
    // Create database record
    // --------------------------------------------------

    const patientId =
      req.body?.patientId ||
      req.headers["x-patient-id"] ||
      req.user?.activePatientId ||
      null;

    const report =
      await MedicalReport.create({
        user: req.user._id,

        patientId: patientId,

        fileName:
          req.file.originalname,

        filePath:
          req.file.path,

        fileType,

        extractedText: "",

        reportType:
          "general",

        analysisStatus:
          "processing",
      });

    console.log(
      "Report saved:",
      report._id
    );

    // --------------------------------------------------
    // Return report ID
    // --------------------------------------------------

    return res.status(201).json({
      success: true,

      message:
        "Medical report uploaded successfully.",

      reportId:
        report._id,

      report: {
        _id:
          report._id,

        id:
          report._id,

        fileName:
          report.fileName,

        filePath:
          report.filePath,

        fileType:
          report.fileType,

        reportType:
          report.reportType,

        extractedText:
          report.extractedText,

        analysisStatus:
          report.analysisStatus,

        createdAt:
          report.createdAt,
      },
    });
  } catch (error) {
    console.error(
      "=========================================="
    );

    console.error(
      "UPLOAD REPORT ERROR"
    );

    console.error(
      "=========================================="
    );

    console.error(error);

    return res.status(500).json({
      success: false,

      message:
        "Failed to upload medical report.",

      error:
        error.message,
    });
  }
};

// ======================================================
// ANALYZE MEDICAL REPORT
// ======================================================

const analyzeReportController = async (
  req,
  res
) => {
  try {
    const {
      reportId,
      reportText,
      caseId,
    } = req.body || {};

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
      "Report ID:",
      reportId
    );

    console.log(
      "Case ID:",
      caseId || "Standalone"
    );

    // --------------------------------------------------
    // Validation
    // --------------------------------------------------

    if (!reportId && !reportText) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide reportId or reportText.",
      });
    }

    let report = null;

    let text =
      reportText || "";

    // ==================================================
    // FIND REPORT
    // ==================================================

    if (reportId) {
      report =
        await MedicalReport.findOne({
          _id: reportId,
          user: req.user._id,
        });

      if (!report) {
        return res.status(404).json({
          success: false,
          message:
            "Medical report not found.",
        });
      }

      console.log(
        "Report found:",
        report.fileName
      );

      console.log(
        "File type:",
        report.fileType
      );

      console.log(
        "File path:",
        report.filePath
      );

      // ==================================================
      // EXISTING EXTRACTED TEXT
      // ==================================================

      if (
        report.extractedText &&
        report.extractedText.trim()
      ) {
        text =
          report.extractedText;
      }

      // ==================================================
      // PDF EXTRACTION
      // ==================================================

      if (
        !text.trim() &&
        report.fileType === "pdf"
      ) {
        console.log(
          "Extracting PDF text..."
        );

        if (
          !fs.existsSync(
            report.filePath
          )
        ) {
          return res.status(404).json({
            success: false,
            message:
              "Report file not found on server.",
          });
        }

        const pdfBuffer =
          fs.readFileSync(
            report.filePath
          );

        const pdfParseModule =
          require("pdf-parse");

        const pdfParse =
          pdfParseModule.default ||
          pdfParseModule;

        const pdfData =
          await pdfParse(
            pdfBuffer
          );

        text =
          pdfData.text || "";

        console.log(
          "PDF extracted characters:",
          text.length
        );

        // Save extracted text
        report.extractedText =
          text.trim();

        await report.save();

        console.log(
          "Extracted text saved to MongoDB."
        );
      }

      // ==================================================
      // IMAGE OCR USING GEMINI
      // ==================================================

      if (
        !text.trim() &&
        report.fileType === "image"
      ) {
        console.log(
          "No text available. Sending image to Gemini OCR..."
        );

        if (
          !fs.existsSync(
            report.filePath
          )
        ) {
          return res.status(404).json({
            success: false,
            message:
              "Report image not found on server.",
          });
        }

        text =
          await extractTextFromMedicalImage(
            report.filePath
          );

        if (text) {
          text =
            text.trim();

          report.extractedText =
            text;

          await report.save();

          console.log(
            "Gemini OCR text saved to MongoDB."
          );
        }
      }
    }

    // ==================================================
    // FINAL TEXT CHECK
    // ==================================================

    if (
      !text ||
      !text.trim()
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Could not extract text from this medical report.",

        reportId:
          report
            ? report._id
            : null,

        hint:
          "The uploaded file may be scanned/image-only or contain no readable text.",
      });
    }

    console.log(
      "Text available for Gemini:",
      text.length,
      "characters"
    );

    // ==================================================
    // GEMINI ANALYSIS
    // ==================================================

    console.log(
      "Sending extracted report to Gemini..."
    );

    const aiResult =
      await analyzeMedicalReport(
        text
      );

    console.log(
      "Gemini analysis completed."
    );

    // ==================================================
    // SAVE ANALYSIS
    // ==================================================

    const analysis =
      await Analysis.create({
        user:
          req.user._id,

        medicalReport:
          report
            ? report._id
            : undefined,

        analysisType:
          "medical_report",

        prediction:
          aiResult?.prediction ||
          "Medical Report",

        confidence:
          typeof aiResult?.confidence ===
          "number"
            ? aiResult.confidence
            : null,

        findings:
          Array.isArray(
            aiResult?.findings
          )
            ? aiResult.findings
            : [],

        summary:
          aiResult?.summary ||
          "",

        explanation:
          aiResult?.explanation ||
          aiResult?.analysis ||
          "",

        recommendations:
          Array.isArray(
            aiResult?.recommendations
          )
            ? aiResult.recommendations
            : [],

        aiProvider:
          "gemini",

        status:
          "completed",
      });

    console.log(
      "Analysis saved:",
      analysis._id
    );

    // ==================================================
    // UPDATE REPORT STATUS
    // ==================================================

    if (report) {
      report.analysis =
        analysis._id;

      report.analysisStatus =
        "completed";

      await report.save();

      console.log(
        "Analysis linked to report."
      );
    }

    // ==================================================
    // CONNECT TO PATIENT CASE
    // ==================================================

    let caseConnection =
      null;

    if (
      caseId &&
      report
    ) {
      try {
        caseConnection =
          await attachMedicalReportContext(
            req.user._id,
            report._id,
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

        caseConnection = {
          success: false,

          message:
            "Medical report analyzed successfully, but it could not be connected to the patient case.",
        };
      }
    }

    // ==================================================
    // RESPONSE
    // ==================================================

    return res.status(200).json({
      success: true,

      message:
        "Medical report analyzed successfully.",

      mode:
        caseId
          ? "personalized"
          : "standalone",

      caseId:
        caseId || null,

      caseConnection,

      reportId:
        report
          ? report._id
          : null,

      analysisId:
        analysis._id,

      extractedText:
        text,

      analysis: {
        id:
          analysis._id,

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
      },

      aiProvider:
        "gemini",

      disclaimer:
        "AI-assisted health information only. Not a clinical diagnosis.",
    });
  } catch (error) {
    console.error(
      "=========================================="
    );

    console.error(
      "ANALYZE REPORT ERROR"
    );

    console.error(
      "=========================================="
    );

    console.error(error);

    return res.status(500).json({
      success: false,

      message:
        "Failed to analyze medical report.",

      error:
        error.message,
    });
  }
};

// ======================================================
// GET ALL REPORTS
// ======================================================

const getReportsController = async (
  req,
  res
) => {
  try {
    const patientId =
      req.query?.patientId ||
      req.headers["x-patient-id"] ||
      null;

    const query = {
      user: req.user._id,
    };

    if (patientId) {
      query.patientId = patientId;
    }

    const reports =
      await MedicalReport.find(query).sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,

      count:
        reports.length,

      reports,
    });
  } catch (error) {
    console.error(
      "Get reports error:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to load reports.",

      error:
        error.message,
    });
  }
};

// ======================================================
// GET ONE REPORT WITH ANALYSIS
// ======================================================

const getReportController = async (
  req,
  res
) => {
  try {
    const report =
      await MedicalReport.findOne({
        _id:
          req.params.id,

        user:
          req.user._id,
      });

    if (!report) {
      return res.status(404).json({
        success: false,

        message:
          "Medical report not found.",
      });
    }

    const analysis =
      await Analysis.findOne({
        medicalReport:
          report._id,

        user:
          req.user._id,
      }).sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,

      report: {
        id:
          report._id,

        fileName:
          report.fileName,

        filePath:
          report.filePath,

        fileType:
          report.fileType,

        reportType:
          report.reportType,

        extractedText:
          report.extractedText,

        uploadDate:
          report.uploadDate,

        createdAt:
          report.createdAt,

        updatedAt:
          report.updatedAt,
      },

      analysis:
        analysis
          ? {
              id:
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

              updatedAt:
                analysis.updatedAt,
            }
          : null,
    });
  } catch (error) {
    console.error(
      "Get report with analysis error:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to load report.",

      error:
        error.message,
    });
  }
};

// ======================================================
// DELETE REPORT
// ======================================================

const deleteReportController = async (
  req,
  res
) => {
  try {
    const report =
      await MedicalReport.findOne({
        _id:
          req.params.id,

        user:
          req.user._id,
      });

    if (!report) {
      return res.status(404).json({
        success: false,

        message:
          "Medical report not found.",
      });
    }

    // --------------------------------------------------
    // Delete physical file
    // --------------------------------------------------

    if (
      report.filePath &&
      fs.existsSync(
        report.filePath
      )
    ) {
      fs.unlinkSync(
        report.filePath
      );

      console.log(
        "Deleted file:",
        report.filePath
      );
    }

    // --------------------------------------------------
    // Delete database record
    // --------------------------------------------------

    await MedicalReport.deleteOne({
      _id:
        report._id,
    });

    // --------------------------------------------------
    // Delete related analyses
    // --------------------------------------------------

    await Analysis.deleteMany({
      medicalReport:
        report._id,

      user:
        req.user._id,
    });

    return res.status(200).json({
      success: true,

      message:
        "Medical report deleted successfully.",
    });
  } catch (error) {
    console.error(
      "Delete report error:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to delete report.",

      error:
        error.message,
    });
  }
};

// ======================================================
// EXPORT
// ======================================================

module.exports = {
  uploadReportController,
  analyzeReportController,
  getReportsController,
  getReportController,
  deleteReportController,
};