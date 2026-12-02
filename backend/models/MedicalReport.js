// const mongoose = require("mongoose");

// const medicalReportSchema = new mongoose.Schema(
//   {
//     user: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },

//     fileName: {
//       type: String,
//       required: true,
//     },

//     filePath: {
//       type: String,
//       required: true,
//     },

//     fileType: {
//       type: String,
//       enum: ["pdf", "image", "text"],
//       required: true,
//     },

//     extractedText: {
//       type: String,
//     },

//     reportType: {
//       type: String,
//       enum: [
//         "blood_test",
//         "radiology",
//         "pathology",
//         "prescription",
//         "general",
//         "other",
//       ],
//       default: "general",
//     },

//     uploadDate: {
//       type: Date,
//       default: Date.now,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// const MedicalReport = mongoose.model(
//   "MedicalReport",
//   medicalReportSchema
// );

// module.exports = MedicalReport;

const mongoose = require("mongoose");

const medicalReportSchema = new mongoose.Schema(
  {
    // ==========================================
    // USER
    // ==========================================

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FamilyMember",
      index: true,
    },

    // ==========================================
    // FILE INFORMATION
    // ==========================================

    fileName: {
      type: String,
      required: true,
      trim: true,
    },

    filePath: {
      type: String,
      required: true,
    },

    fileType: {
      type: String,
      enum: ["pdf", "image", "text"],
      required: true,
    },

    // ==========================================
    // EXTRACTED TEXT
    // ==========================================

    extractedText: {
      type: String,
      default: "",
    },

    // ==========================================
    // REPORT TYPE
    // ==========================================

    reportType: {
      type: String,
      enum: [
        "blood_test",
        "radiology",
        "pathology",
        "prescription",
        "general",
        "other",
      ],
      default: "general",
    },

    // ==========================================
    // AI ANALYSIS REFERENCE
    // ==========================================

    analysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Analysis",
      default: null,
    },

    // ==========================================
    // ANALYSIS STATUS
    // ==========================================

    analysisStatus: {
      type: String,
      enum: [
        "pending",
        "processing",
        "completed",
        "failed",
      ],
      default: "pending",
    },

    // ==========================================
    // UPLOAD DATE
    // ==========================================

    uploadDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const MedicalReport = mongoose.model(
  "MedicalReport",
  medicalReportSchema
);

module.exports = MedicalReport;