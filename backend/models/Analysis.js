// const mongoose = require("mongoose");

// const analysisSchema = new mongoose.Schema(
//   {
//     user: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },

//     medicalReport: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "MedicalReport",
//     },

//     analysisType: {
//       type: String,
//       enum: [
//         "xray",
//         "mri",
//         "medical_report",
//         "symptom",
//       ],
//       required: true,
//     },

//     prediction: {
//       type: String,
//     },

//     confidence: {
//       type: Number,
//     },

//     findings: [
//       {
//         type: String,
//       },
//     ],

//     summary: {
//       type: String,
//     },

//     explanation: {
//       type: String,
//     },

//     recommendations: [
//       {
//         type: String,
//       },
//     ],

//     aiProvider: {
//       type: String,
//       enum: ["gemini", "friend_gemini", "ml_model"],
//     },

//     status: {
//       type: String,
//       enum: ["processing", "completed", "failed"],
//       default: "processing",
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// const Analysis = mongoose.model("Analysis", analysisSchema);

// module.exports = Analysis;


const mongoose = require("mongoose");

const analysisSchema = new mongoose.Schema(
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
    // MEDICAL REPORT
    // ==========================================

    medicalReport: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicalReport",
      required: false,
      default: null,
    },

    // ==========================================
    // ANALYSIS TYPE
    // ==========================================

    analysisType: {
      type: String,
      enum: [
        "xray",
        "mri",
        "medical_report",
        "symptom",
      ],
      required: true,
    },

    // ==========================================
    // AI PREDICTION
    // ==========================================

    prediction: {
      type: String,
      default: "",
    },

    // ==========================================
    // CONFIDENCE
    // ==========================================

    confidence: {
      type: Number,
      default: null,
    },

    // ==========================================
    // FINDINGS
    // ==========================================

    findings: [
      {
        type: String,
      },
    ],

    // ==========================================
    // SUMMARY
    // ==========================================

    summary: {
      type: String,
      default: "",
    },

    // ==========================================
    // EXPLANATION
    // ==========================================

    explanation: {
      type: String,
      default: "",
    },

    // ==========================================
    // RECOMMENDATIONS
    // ==========================================

    recommendations: [
      {
        type: String,
      },
    ],

    // ==========================================
    // AI PROVIDER
    // ==========================================

    aiProvider: {
      type: String,
      enum: [
        "gemini",
        "friend_gemini",
        "ml_model",
      ],
      default: "gemini",
    },

    // ==========================================
    // STATUS
    // ==========================================

    status: {
      type: String,
      enum: [
        "processing",
        "completed",
        "failed",
      ],
      default: "processing",
    },
  },
  {
    timestamps: true,
  }
);

const Analysis = mongoose.model(
  "Analysis",
  analysisSchema
);

module.exports = Analysis;