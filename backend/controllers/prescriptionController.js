// // const {
// //   createPrescription,
// //   getUserPrescriptions,
// //   getPrescriptionById,
// //   deletePrescription,
// // } = require("../services/prescriptionService");

// // const {
// //   extractPrescriptionText,
// // } = require("../services/prescriptionExtractionService");

// // // ==========================================
// // // CREATE
// // // ==========================================

// // const createPrescriptionController = async (
// //   req,
// //   res,
// //   next
// // ) => {
// //   try {
// //     const prescription =
// //       await createPrescription(
// //         req.user.id,
// //         req.body
// //       );

// //     return res.status(201).json({
// //       success: true,
// //       message:
// //         "Prescription created successfully",
// //       prescription,
// //     });
// //   } catch (error) {
// //     next(error);
// //   }
// // };

// // // ==========================================
// // // GET ALL
// // // ==========================================

// // const getPrescriptionsController = async (
// //   req,
// //   res,
// //   next
// // ) => {
// //   try {
// //     const prescriptions =
// //       await getUserPrescriptions(
// //         req.user.id
// //       );

// //     return res.status(200).json({
// //       success: true,
// //       count: prescriptions.length,
// //       prescriptions,
// //     });
// //   } catch (error) {
// //     next(error);
// //   }
// // };

// // // ==========================================
// // // GET ONE
// // // ==========================================

// // const getPrescriptionController = async (
// //   req,
// //   res,
// //   next
// // ) => {
// //   try {
// //     const prescription =
// //       await getPrescriptionById(
// //         req.user.id,
// //         req.params.id
// //       );

// //     return res.status(200).json({
// //       success: true,
// //       prescription,
// //     });
// //   } catch (error) {
// //     next(error);
// //   }
// // };

// // // ==========================================
// // // DELETE
// // // ==========================================

// // const deletePrescriptionController = async (
// //   req,
// //   res,
// //   next
// // ) => {
// //   try {
// //     await deletePrescription(
// //       req.user.id,
// //       req.params.id
// //     );

// //     return res.status(200).json({
// //       success: true,
// //       message:
// //         "Prescription deleted successfully",
// //     });
// //   } catch (error) {
// //     next(error);
// //   }
// // };

// // // ==========================================
// // // ANALYZE PRESCRIPTION WITH GEMINI
// // // ==========================================

// // const analyzePrescriptionController = async (
// //   req,
// //   res,
// //   next
// // ) => {
// //   try {
// //     const { prescriptionText } = req.body;

// //     if (
// //       !prescriptionText ||
// //       prescriptionText.trim().length === 0
// //     ) {
// //       return res.status(400).json({
// //         success: false,
// //         message:
// //           "Prescription text is required",
// //       });
// //     }

// //     const result =
// //       await analyzePrescriptionWithAI(
// //         prescriptionText
// //       );

// //     return res.status(200).json(result);
// //   } catch (error) {
// //     next(error);
// //   }
// // };


// // // ==========================================
// // // UPLOAD PRESCRIPTION
// // // ==========================================

// // const uploadPrescriptionController = async (
// //   req,
// //   res,
// //   next
// // ) => {
// //   try {
// //     if (!req.file) {
// //       return res.status(400).json({
// //         success: false,
// //         message:
// //           "Prescription file is required",
// //       });
// //     }

// //     const extractedText =
// //       await extractPrescriptionText(
// //         req.file
// //       );

// //     return res.status(200).json({
// //       success: true,

// //       file: {
// //         originalName:
// //           req.file.originalname,

// //         fileName:
// //           req.file.filename,

// //         filePath:
// //           req.file.path,

// //         mimeType:
// //           req.file.mimetype,

// //         size:
// //           req.file.size,
// //       },

// //       extractedText,

// //       message:
// //         extractedText
// //           ? "Prescription uploaded and text extracted successfully"
// //           : "Prescription uploaded successfully. Image OCR will be processed by Gemini.",
// //     });
// //   } catch (error) {
// //     next(error);
// //   }
// // };

// // module.exports = {
// //   createPrescriptionController,
// //   analyzePrescriptionController,
// //   uploadPrescriptionController,
// //   getPrescriptionsController,
// //   getPrescriptionController,
// //   deletePrescriptionController,
// // };


// const fs = require("fs");
// const path = require("path");

// const Prescription = require("../models/Prescription");
// const Analysis = require("../models/Analysis");

// const {
//   analyzePrescription,
// } = require("../services/geminiService");

// // =====================================================
// // HELPER: DELETE FILE
// // =====================================================

// const deleteFile = (filePath) => {
//   try {
//     if (filePath && fs.existsSync(filePath)) {
//       fs.unlinkSync(filePath);
//       console.log("Deleted file:", filePath);
//     }
//   } catch (error) {
//     console.error("File delete error:", error.message);
//   }
// };

// // =====================================================
// // HELPER: GET FILE TYPE
// // =====================================================

// const getFileType = (file) => {
//   if (!file) return null;

//   const extension = path
//     .extname(file.originalname)
//     .toLowerCase();

//   if (extension === ".pdf") {
//     return "pdf";
//   }

//   if (
//     [".jpg", ".jpeg", ".png", ".webp"].includes(extension)
//   ) {
//     return "image";
//   }

//   return "other";
// };

// // =====================================================
// // CREATE PRESCRIPTION
// // =====================================================

// const createPrescriptionController = async (req, res) => {
//   try {
//     const {
//       doctorName,
//       hospitalName,
//       prescriptionText,
//       medicines,
//       prescriptionDate,
//     } = req.body;

//     let parsedMedicines = [];

//     if (medicines) {
//       try {
//         parsedMedicines =
//           typeof medicines === "string"
//             ? JSON.parse(medicines)
//             : medicines;
//       } catch (error) {
//         parsedMedicines = [];
//       }
//     }

//     const prescription =
//       await Prescription.create({
//         user: req.user._id,

//         doctorName:
//           doctorName || "",

//         hospitalName:
//           hospitalName || "",

//         prescriptionText:
//           prescriptionText || "",

//         medicines:
//           Array.isArray(parsedMedicines)
//             ? parsedMedicines
//             : [],

//         prescriptionDate:
//           prescriptionDate || Date.now(),
//       });

//     return res.status(201).json({
//       success: true,
//       message:
//         "Prescription created successfully.",

//       prescription: {
//         id: prescription._id,
//         doctorName: prescription.doctorName,
//         hospitalName: prescription.hospitalName,
//         prescriptionText:
//           prescription.prescriptionText,
//         medicines: prescription.medicines,
//         prescriptionDate:
//           prescription.prescriptionDate,
//         createdAt:
//           prescription.createdAt,
//       },
//     });
//   } catch (error) {
//     console.error(
//       "Create prescription error:",
//       error
//     );

//     return res.status(500).json({
//       success: false,
//       message:
//         "Failed to create prescription.",
//       error: error.message,
//     });
//   }
// };

// // =====================================================
// // UPLOAD PRESCRIPTION
// // =====================================================

// const uploadPrescriptionController = async (
//   req,
//   res
// ) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Please upload a prescription file.",
//       });
//     }

//     const fileType = getFileType(req.file);

//     const prescription =
//       await Prescription.create({
//         user: req.user._id,

//         doctorName:
//           req.body.doctorName || "",

//         hospitalName:
//           req.body.hospitalName || "",

//         prescriptionFile:
//           req.file.path,

//         prescriptionText: "",

//         medicines: [],

//         prescriptionDate:
//           req.body.prescriptionDate ||
//           Date.now(),
//       });

//     return res.status(201).json({
//       success: true,

//       message:
//         "Prescription uploaded successfully.",

//       prescription: {
//         id: prescription._id,

//         fileName:
//           req.file.originalname,

//         filePath:
//           req.file.path,

//         fileType,

//         doctorName:
//           prescription.doctorName,

//         hospitalName:
//           prescription.hospitalName,

//         prescriptionText:
//           prescription.prescriptionText,

//         medicines:
//           prescription.medicines,

//         prescriptionDate:
//           prescription.prescriptionDate,

//         createdAt:
//           prescription.createdAt,
//       },

//       // IMPORTANT:
//       // React can directly use this ID
//       prescriptionId:
//         prescription._id.toString(),
//     });
//   } catch (error) {
//     console.error(
//       "Upload prescription error:",
//       error
//     );

//     return res.status(500).json({
//       success: false,
//       message:
//         "Failed to upload prescription.",
//       error: error.message,
//     });
//   }
// };

// // =====================================================
// // ANALYZE PRESCRIPTION
// // =====================================================


// // ==========================================
// // ANALYZE PRESCRIPTION
// // ==========================================

// const analyzePrescriptionController = async (
//   req,
//   res
// ) => {
//   try {
//     console.log(
//       "=========================================="
//     );

//     console.log(
//       "PRESCRIPTION ANALYSIS REQUEST"
//     );

//     console.log(
//       "=========================================="
//     );

//     /*
//     ==========================================
//     CHECK FILE
//     ==========================================
//     */

//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Please upload a prescription image.",
//       });
//     }

//     console.log(
//       "Uploaded file:",
//       req.file.originalname
//     );

//     console.log(
//       "Saved path:",
//       req.file.path
//     );

//     /*
//     ==========================================
//     OPTIONAL FORM DATA
//     ==========================================
//     */

//     const doctorName =
//       req.body?.doctorName || "";

//     const hospitalName =
//       req.body?.hospitalName || "";

//     /*
//     ==========================================
//     GEMINI
//     ==========================================
//     */

//     const aiResult =
//       await analyzePrescription({
//         imagePath: req.file.path,

//         prescriptionText:
//           req.body?.prescriptionText || "",

//         doctorName,

//         hospitalName,
//       });

//     /*
//     ==========================================
//     SAVE PRESCRIPTION
//     ==========================================
//     */

//     const prescription =
//       await Prescription.create({
//         user: req.user._id,

//         doctorName:
//           aiResult.doctorName ||
//           doctorName ||
//           "Not specified",

//         hospitalName:
//           aiResult.hospitalName ||
//           hospitalName ||
//           "Not specified",

//         prescriptionFile:
//           req.file.path,

//         prescriptionText:
//           aiResult.summary || "",

//         prescriptionDate:
//           parsePrescriptionDate(
//             aiResult.prescriptionDate
//           ),

//         medicines:
//           aiResult.medicines || [],
//       });

//     /*
//     ==========================================
//     RESPONSE
//     ==========================================
//     */

//     return res.status(200).json({
//       success: true,

//       message:
//         "Prescription analyzed successfully.",

//       prescription: {
//         id: prescription._id,

//         doctorName:
//           prescription.doctorName,

//         hospitalName:
//           prescription.hospitalName,

//         prescriptionDate:
//           prescription.prescriptionDate,

//         medicines:
//           prescription.medicines,

//         summary:
//           aiResult.summary || "",

//         warnings:
//           aiResult.warnings || [],

//         recommendations:
//           aiResult.recommendations || [],
//       },

//       aiProvider: "friend_gemini",

//       disclaimer:
//         "AI-assisted information only. Not a medical diagnosis or prescription. Always verify medication details with the prescribing healthcare professional or pharmacist.",
//     });

//   } catch (error) {
//     console.error(
//       "=========================================="
//     );

//     console.error(
//       "PRESCRIPTION ANALYSIS ERROR"
//     );

//     console.error(error);

//     console.error(
//       "=========================================="
//     );

//     return res.status(500).json({
//       success: false,

//       message:
//         "Failed to analyze prescription.",

//       error: error.message,
//     });
//   }
// };


// // ==========================================
// // DATE HELPER
// // ==========================================

// function parsePrescriptionDate(dateValue) {
//   if (
//     !dateValue ||
//     dateValue === "Not specified"
//   ) {
//     return new Date();
//   }

//   const parsedDate =
//     new Date(dateValue);

//   if (isNaN(parsedDate.getTime())) {
//     return new Date();
//   }

//   return parsedDate;
// }


// module.exports = {
//   analyzePrescriptionController,
// };

// // =====================================================
// // GET ALL PRESCRIPTIONS
// // =====================================================

// const getPrescriptionsController = async (
//   req,
//   res
// ) => {
//   try {
//     const prescriptions =
//       await Prescription.find({
//         user: req.user._id,
//       }).sort({
//         createdAt: -1,
//       });

//     return res.status(200).json({
//       success: true,

//       count:
//         prescriptions.length,

//       prescriptions,
//     });
//   } catch (error) {
//     console.error(
//       "Get prescriptions error:",
//       error
//     );

//     return res.status(500).json({
//       success: false,
//       message:
//         "Failed to load prescriptions.",
//       error: error.message,
//     });
//   }
// };

// // =====================================================
// // GET ONE PRESCRIPTION
// // =====================================================

// const getPrescriptionController = async (
//   req,
//   res
// ) => {
//   try {
//     const prescription =
//       await Prescription.findOne({
//         _id: req.params.id,
//         user: req.user._id,
//       });

//     if (!prescription) {
//       return res.status(404).json({
//         success: false,
//         message:
//           "Prescription not found.",
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       prescription,
//     });
//   } catch (error) {
//     console.error(
//       "Get prescription error:",
//       error
//     );

//     return res.status(500).json({
//       success: false,
//       message:
//         "Failed to load prescription.",
//       error: error.message,
//     });
//   }
// };

// // =====================================================
// // DELETE PRESCRIPTION
// // =====================================================

// const deletePrescriptionController = async (
//   req,
//   res
// ) => {
//   try {
//     const prescription =
//       await Prescription.findOne({
//         _id: req.params.id,
//         user: req.user._id,
//       });

//     if (!prescription) {
//       return res.status(404).json({
//         success: false,
//         message:
//           "Prescription not found.",
//       });
//     }

//     // Delete physical file
//     if (prescription.prescriptionFile) {
//       deleteFile(
//         prescription.prescriptionFile
//       );
//     }

//     await Prescription.deleteOne({
//       _id: prescription._id,
//     });

//     return res.status(200).json({
//       success: true,
//       message:
//         "Prescription deleted successfully.",
//     });
//   } catch (error) {
//     console.error(
//       "Delete prescription error:",
//       error
//     );

//     return res.status(500).json({
//       success: false,
//       message:
//         "Failed to delete prescription.",
//       error: error.message,
//     });
//   }
// };

// // =====================================================
// // EXPORT
// // =====================================================

// module.exports = {
//   createPrescriptionController,
//   uploadPrescriptionController,
//   analyzePrescriptionController,
//   getPrescriptionsController,
//   getPrescriptionController,
//   deletePrescriptionController,
// };


const fs = require("fs");
const path = require("path");

const Prescription =
  require("../models/Prescription");

const {
  analyzePrescription,
  savePrescription,
  connectPrescriptionToCase,
  getUserPrescriptions,
  getPrescriptionById,
  deletePrescription,
} = require("../services/prescriptionService");

// =====================================================
// HELPER: DELETE FILE
// =====================================================

const deleteFile = (
  filePath
) => {
  try {
    if (
      filePath &&
      fs.existsSync(filePath)
    ) {
      fs.unlinkSync(
        filePath
      );

      console.log(
        "Deleted file:",
        filePath
      );
    }
  } catch (error) {
    console.error(
      "File delete error:",
      error.message
    );
  }
};

// =====================================================
// HELPER: GET FILE TYPE
// =====================================================

const getFileType = (
  file
) => {
  if (!file) {
    return null;
  }

  const extension = path
    .extname(
      file.originalname
    )
    .toLowerCase();

  if (
    extension === ".pdf"
  ) {
    return "pdf";
  }

  if (
    [
      ".jpg",
      ".jpeg",
      ".png",
      ".webp",
    ].includes(extension)
  ) {
    return "image";
  }

  return "other";
};

// =====================================================
// DATE HELPER
// =====================================================

function parsePrescriptionDate(
  dateValue
) {
  if (
    !dateValue ||
    dateValue ===
      "Not specified"
  ) {
    return new Date();
  }

  const parsedDate =
    new Date(dateValue);

  if (
    isNaN(
      parsedDate.getTime()
    )
  ) {
    return new Date();
  }

  return parsedDate;
}

// =====================================================
// CREATE PRESCRIPTION
// =====================================================

const createPrescriptionController =
  async (
    req,
    res
  ) => {
    try {
      const {
        doctorName,
        hospitalName,
        prescriptionText,
        medicines,
        prescriptionDate,
        caseId,
      } = req.body;

      let parsedMedicines = [];

      if (medicines) {
        try {
          parsedMedicines =
            typeof medicines ===
            "string"
              ? JSON.parse(
                  medicines
                )
              : medicines;
        } catch (error) {
          parsedMedicines = [];
        }
      }

      const prescription =
        await savePrescription(
          req.user._id,
          {
            doctorName,
            hospitalName,
            prescriptionText,
            medicines:
              parsedMedicines,
            prescriptionDate,
          }
        );

      let caseConnection =
        null;

      if (caseId) {
        caseConnection =
          await connectPrescriptionToCase(
            req.user._id,
            prescription._id,
            caseId
          );
      }

      return res.status(201).json({
        success: true,

        message:
          "Prescription created successfully.",

        mode:
          caseId
            ? "personalized"
            : "standalone",

        caseId:
          caseId || null,

        caseConnection,

        prescription: {
          id:
            prescription._id,

          doctorName:
            prescription.doctorName,

          hospitalName:
            prescription.hospitalName,

          prescriptionText:
            prescription.prescriptionText,

          medicines:
            prescription.medicines,

          prescriptionDate:
            prescription.prescriptionDate,

          createdAt:
            prescription.createdAt,
        },
      });
    } catch (error) {
      console.error(
        "Create prescription error:",
        error
      );

      return res.status(500).json({
        success: false,

        message:
          "Failed to create prescription.",

        error:
          error.message,
      });
    }
  };

// =====================================================
// UPLOAD PRESCRIPTION
// =====================================================

const uploadPrescriptionController =
  async (
    req,
    res
  ) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,

          message:
            "Please upload a prescription file.",
        });
      }

      const fileType =
        getFileType(
          req.file
        );

      const patientId =
        req.body?.patientId ||
        req.headers["x-patient-id"] ||
        req.user?.activePatientId ||
        null;

      const prescription =
        await Prescription.create({
          user:
            req.user._id,

          patientId:
            patientId,

          doctorName:
            req.body.doctorName ||
            "",

          hospitalName:
            req.body.hospitalName ||
            "",

          prescriptionFile:
            req.file.path,

          prescriptionText:
            "",

          medicines: [],

          prescriptionDate:
            req.body
              .prescriptionDate ||
            new Date(),
        });

      return res.status(201).json({
        success: true,

        message:
          "Prescription uploaded successfully.",

        prescription: {
          id:
            prescription._id,

          fileName:
            req.file.originalname,

          filePath:
            req.file.path,

          fileType,

          doctorName:
            prescription.doctorName,

          hospitalName:
            prescription.hospitalName,

          prescriptionText:
            prescription.prescriptionText,

          medicines:
            prescription.medicines,

          prescriptionDate:
            prescription.prescriptionDate,

          createdAt:
            prescription.createdAt,
        },

        prescriptionId:
          prescription._id.toString(),
      });
    } catch (error) {
      console.error(
        "Upload prescription error:",
        error
      );

      return res.status(500).json({
        success: false,

        message:
          "Failed to upload prescription.",

        error:
          error.message,
      });
    }
  };

// =====================================================
// ANALYZE PRESCRIPTION
// =====================================================

const analyzePrescriptionController =
  async (
    req,
    res
  ) => {
    try {
      console.log(
        "=========================================="
      );

      console.log(
        "PRESCRIPTION ANALYSIS REQUEST"
      );

      console.log(
        "=========================================="
      );

      // -------------------------------------------------
      // INPUTS
      // -------------------------------------------------

      const {
        prescriptionId,
        prescriptionText,
        caseId,
      } = req.body || {};

      const patientId =
        req.body?.patientId ||
        req.headers["x-patient-id"] ||
        req.user?.activePatientId ||
        null;

      console.log(
        "Prescription ID:",
        prescriptionId ||
          "None"
      );

      console.log(
        "Patient ID:",
        patientId ||
          "User Active Profile"
      );

      console.log(
        "Case ID:",
        caseId ||
          "Standalone"
      );

      // -------------------------------------------------
      // FIND EXISTING PRESCRIPTION
      // -------------------------------------------------

      let prescription =
        null;

      let filePath =
        null;

      let text =
        prescriptionText ||
        "";

      if (prescriptionId) {
        prescription =
          await Prescription.findOne({
            _id:
              prescriptionId,

            user:
              req.user._id,
          });

        if (!prescription) {
          return res.status(404).json({
            success: false,

            message:
              "Prescription not found.",
          });
        }

        filePath =
          prescription.prescriptionFile;

        if (
          !text &&
          prescription.prescriptionText
        ) {
          text =
            prescription.prescriptionText;
        }
      }

      // -------------------------------------------------
      // OPTIONAL DIRECT FILE UPLOAD
      // -------------------------------------------------

      if (
        req.file &&
        !filePath
      ) {
        filePath =
          req.file.path;
      }

      // -------------------------------------------------
      // VALIDATION
      // -------------------------------------------------

      if (
        !filePath &&
        !text
      ) {
        return res.status(400).json({
          success: false,

          message:
            "Please provide a prescription file, prescriptionId, or prescriptionText.",
        });
      }

      // -------------------------------------------------
      // GEMINI ANALYSIS
      // -------------------------------------------------

      let aiResult;

      if (filePath) {
        console.log(
          "Analyzing prescription file:"
        );

        console.log(
          filePath
        );

        aiResult =
          await analyzePrescription(
            filePath
          );
      } else {
        console.log(
          "Analyzing prescription text..."
        );

        aiResult =
          await analyzePrescription(
            text
          );
      }

      console.log(
        "Prescription Gemini analysis completed."
      );

      // -------------------------------------------------
      // CREATE OR UPDATE PRESCRIPTION
      // -------------------------------------------------

      if (!prescription) {
        prescription =
          await Prescription.create({
            user:
              req.user._id,

            patientId:
              patientId,

            doctorName:
              aiResult.doctorName ||
              req.body?.doctorName ||
              "Not specified",

            hospitalName:
              aiResult.hospitalName ||
              req.body?.hospitalName ||
              "Not specified",

            prescriptionFile:
              filePath || "",

            prescriptionText:
              aiResult.prescriptionText ||
              aiResult.summary ||
              text ||
              "",

            medicines:
              aiResult.medicines ||
              [],

            prescriptionDate:
              parsePrescriptionDate(
                aiResult.prescriptionDate
              ),
          });
      } else {
        // Update existing upload
        if (patientId && !prescription.patientId) {
          prescription.patientId = patientId;
        }

        prescription.doctorName =
          aiResult.doctorName ||
          req.body?.doctorName ||
          prescription.doctorName ||
          "Not specified";

        prescription.hospitalName =
          aiResult.hospitalName ||
          req.body?.hospitalName ||
          prescription.hospitalName ||
          "Not specified";

        prescription.prescriptionText =
          aiResult.prescriptionText ||
          aiResult.summary ||
          text ||
          prescription.prescriptionText ||
          "";

        prescription.medicines =
          aiResult.medicines ||
          [];

        if (
          aiResult.prescriptionDate
        ) {
          prescription.prescriptionDate =
            parsePrescriptionDate(
              aiResult.prescriptionDate
            );
        }

        await prescription.save();
      }

      console.log(
        "Prescription saved:",
        prescription._id
      );

      // -------------------------------------------------
      // CONNECT TO PATIENT CASE
      // -------------------------------------------------

      let caseConnection =
        null;

      if (caseId) {
        caseConnection =
          await connectPrescriptionToCase(
            req.user._id,
            prescription._id,
            caseId
          );

        console.log(
          "Prescription → PatientCase:",
          caseId
        );
      }

      // -------------------------------------------------
      // RESPONSE
      // -------------------------------------------------

      return res.status(200).json({
        success: true,

        message:
          "Prescription analyzed successfully.",

        mode:
          caseId
            ? "personalized"
            : "standalone",

        caseId:
          caseId || null,

        caseConnection,

        prescription: {
          _id:
            prescription._id,

          id:
            prescription._id,

          patientId:
            prescription.patientId,

          doctorName:
            prescription.doctorName,

          hospitalName:
            prescription.hospitalName,

          prescriptionDate:
            prescription.prescriptionDate,

          prescriptionFile:
            prescription.prescriptionFile,

          prescriptionText:
            prescription.prescriptionText,

          medicines:
            prescription.medicines,

          summary:
            aiResult.summary ||
            "",

          findings:
            aiResult.findings ||
            [],

          recommendations:
            aiResult.recommendations ||
            [],

          explanation:
            aiResult.explanation ||
            "",

          createdAt:
            prescription.createdAt,
        },

        aiProvider:
          "friend_gemini",

        disclaimer:
          "AI-assisted information only. Not a medical diagnosis or prescription. Always verify medication details with the prescribing healthcare professional or pharmacist.",
      });
    } catch (error) {
      console.error(
        "=========================================="
      );

      console.error(
        "PRESCRIPTION ANALYSIS ERROR"
      );

      console.error(
        error
      );

      console.error(
        "=========================================="
      );

      return res.status(500).json({
        success: false,

        message:
          "Failed to analyze prescription.",

        error:
          error.message,
      });
    }
  };

// =====================================================
// GET ALL PRESCRIPTIONS
// =====================================================

const getPrescriptionsController =
  async (
    req,
    res
  ) => {
    try {
      const patientId =
        req.query?.patientId ||
        req.headers["x-patient-id"] ||
        null;

      const prescriptions =
        await getUserPrescriptions(
          req.user._id,
          patientId
        );

      return res.status(200).json({
        success: true,

        count:
          prescriptions.length,

        prescriptions,
      });
    } catch (error) {
      console.error(
        "Get prescriptions error:",
        error
      );

      return res.status(500).json({
        success: false,

        message:
          "Failed to load prescriptions.",

        error:
          error.message,
      });
    }
  };

// =====================================================
// GET ONE PRESCRIPTION
// =====================================================

const getPrescriptionController =
  async (
    req,
    res
  ) => {
    try {
      const prescription =
        await getPrescriptionById(
          req.user._id,
          req.params.id
        );

      return res.status(200).json({
        success: true,

        prescription,
      });
    } catch (error) {
      console.error(
        "Get prescription error:",
        error
      );

      return res.status(404).json({
        success: false,

        message:
          error.message ||
          "Prescription not found.",
      });
    }
  };

// =====================================================
// DELETE PRESCRIPTION
// =====================================================

const deletePrescriptionController =
  async (
    req,
    res
  ) => {
    try {
      const prescription =
        await Prescription.findOne({
          _id:
            req.params.id,

          user:
            req.user._id,
        });

      if (!prescription) {
        return res.status(404).json({
          success: false,

          message:
            "Prescription not found.",
        });
      }

      // Delete physical file
      if (
        prescription.prescriptionFile
      ) {
        deleteFile(
          prescription.prescriptionFile
        );
      }

      await deletePrescription(
        req.user._id,
        req.params.id
      );

      return res.status(200).json({
        success: true,

        message:
          "Prescription deleted successfully.",
      });
    } catch (error) {
      console.error(
        "Delete prescription error:",
        error
      );

      return res.status(500).json({
        success: false,

        message:
          "Failed to delete prescription.",

        error:
          error.message,
      });
    }
  };

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  createPrescriptionController,
  uploadPrescriptionController,
  analyzePrescriptionController,
  getPrescriptionsController,
  getPrescriptionController,
  deletePrescriptionController,
};