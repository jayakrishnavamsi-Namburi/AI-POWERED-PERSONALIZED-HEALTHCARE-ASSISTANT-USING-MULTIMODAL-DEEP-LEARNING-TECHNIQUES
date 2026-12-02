// const mongoose = require("mongoose");

// // =====================================================
// // PATIENT CASE SCHEMA
// // =====================================================
// //
// // A PatientCase represents one complete personalized
// // healthcare journey for a user.
// //
// // It connects:
// // Patient Profile
// //      ↓
// // Symptoms
// //      ↓
// // MRI
// //      ↓
// // X-Ray
// //      ↓
// // Medical Reports
// //      ↓
// // Hospital
// //      ↓
// // Prescription
// //      ↓
// // Medicines
// //      ↓
// // Reminders
// //
// // =====================================================

// const patientCaseSchema = new mongoose.Schema(
//   {
//     // =================================================
//     // USER
//     // =================================================
//     // The user who owns this healthcare case.

//     user: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//       index: true,
//     },

//     // =================================================
//     // CASE STATUS
//     // =================================================
//     //
//     // This tells the dashboard where the user currently
//     // is in the personalized healthcare journey.
//     //

//     status: {
//       type: String,

//       enum: [
//         "profile",
//         "symptoms",
//         "imaging",
//         "hospital",
//         "prescription",
//         "medication",
//         "completed",
//       ],

//       default: "profile",

//       index: true,
//     },

//     // =================================================
//     // PATIENT INFORMATION SNAPSHOT
//     // =================================================
//     //
//     // We store the patient's information relevant to
//     // this particular case.
//     //
//     // This is a snapshot, so an older case can retain
//     // the information that was used when that case was
//     // created.
//     //

//     patientSnapshot: {
//       // -----------------------------------------------
//       // AGE
//       // -----------------------------------------------

//       age: {
//         type: Number,
//         min: 0,
//         max: 150,
//         default: null,
//       },

//       // -----------------------------------------------
//       // GENDER
//       // -----------------------------------------------

//       gender: {
//         type: String,

//         enum: [
//           "male",
//           "female",
//           "other",
//         ],

//         default: null,
//       },

//       // -----------------------------------------------
//       // MEDICAL HISTORY
//       // -----------------------------------------------

//       medicalHistory: {
//         type: String,
//         default: "",
//         trim: true,
//       },

//       // -----------------------------------------------
//       // PREVIOUS SYMPTOMS
//       // -----------------------------------------------

//       previousSymptoms: {
//         type: String,
//         default: "",
//         trim: true,
//       },

//       reminders: [
//         {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Reminder",
//   },
// ],

//       // -----------------------------------------------
//       // ALLERGIES
//       // -----------------------------------------------

//       allergies: {
//         type: String,
//         default: "",
//         trim: true,
//       },

//       // -----------------------------------------------
//       // CURRENT MEDICINES
//       // -----------------------------------------------

//       currentMedicines: {
//         type: String,
//         default: "",
//         trim: true,
//       },
//     },

//     // =================================================
//     // CURRENT SYMPTOMS
//     // =================================================

//     symptoms: {
//       type: [String],
//       default: [],
//     },

//     // =================================================
//     // SYMPTOM AI ANALYSIS
//     // =================================================
//     //
//     // The result returned by your symptom AI.
//     //
//     // Mixed is intentionally used because your existing
//     // symptom service can return a structured object.
//     //

//     symptomAnalysis: {
//       type: mongoose.Schema.Types.Mixed,
//       default: null,
//     },

//     // =================================================
//     // X-RAY ANALYSIS
//     // =================================================
//     //
//     // References the existing Analysis document.
//     //

//     xrayAnalysis: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Analysis",
//       default: null,
//     },

//     // =================================================
//     // MRI ANALYSIS
//     // =================================================
//     //
//     // References the existing Analysis document.
//     //

//     mriAnalysis: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Analysis",
//       default: null,
//     },

//     // =================================================
//     // MEDICAL REPORTS
//     // =================================================
//     //
//     // A patient can upload multiple reports.
//     //

//     medicalReports: [
//       {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "MedicalReport",
//       },
//     ],

//     // =================================================
//     // PRESCRIPTION
//     // =================================================
//     //
//     // One prescription can be associated with the
//     // current healthcare case.
//     //

//     prescription: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Prescription",
//       default: null,
//     },

//     // =================================================
//     // SELECTED HOSPITAL
//     // =================================================
//     //
//     // Stores the hospital selected during the
//     // healthcare journey.
//     //
//     // This does not create a new Hospital collection.
//     // It simply stores the selected hospital information
//     // inside this case.
//     //

//     selectedHospital: {
//       name: {
//         type: String,
//         default: "",
//       },

//       address: {
//         type: String,
//         default: "",
//       },

//       phone: {
//         type: String,
//         default: "",
//       },

//       location: {
//         latitude: {
//           type: Number,
//           default: null,
//         },

//         longitude: {
//           type: Number,
//           default: null,
//         },
//       },
//     },

//     // =================================================
//     // MEDICINES
//     // =================================================
//     //
//     // Medicines extracted from the prescription.
//     //
//     // These values should come from the uploaded
//     // prescription / doctor-provided information.
//     //

//     medicines: [
//       {
//         name: {
//           type: String,
//           required: true,
//           trim: true,
//         },

//         dosage: {
//           type: String,
//           default: "",
//           trim: true,
//         },

//         frequency: {
//           type: String,
//           default: "",
//           trim: true,
//         },

//         duration: {
//           type: String,
//           default: "",
//           trim: true,
//         },

//         instructions: {
//           type: String,
//           default: "",
//           trim: true,
//         },
//       },
//     ],

//     // =================================================
//     // RECOMMENDATIONS
//     // =================================================
//     //
//     // AI-assisted educational recommendations related
//     // to the current case.
//     //

//     recommendations: {
//       type: [String],
//       default: [],
//     },

//     // =================================================
//     // NEXT STEP
//     // =================================================
//     //
//     // Human-readable description of what the dashboard
//     // should show as the next step.
//     //

//     nextStep: {
//       type: String,
//       default: "",
//       trim: true,
//     },

//     // =================================================
//     // CASE TITLE
//     // =================================================
//     //
//     // Optional friendly name for the case.
//     //

//     title: {
//       type: String,
//       default: "My Healthcare Case",
//       trim: true,
//     },

//     // =================================================
//     // ACTIVE CASE
//     // =================================================
//     //
//     // Useful when a user may eventually have multiple
//     // healthcare cases.
//     //

//     isActive: {
//       type: Boolean,
//       default: true,
//       index: true,
//     },
//   },

//   // ===================================================
//   // TIMESTAMPS
//   // ===================================================

//   {
//     timestamps: true,
//   }
// );


// // =====================================================
// // INDEXES
// // =====================================================
// //
// // Helps quickly find a user's active case.
// //

// patientCaseSchema.index({
//   user: 1,
//   isActive: 1,
// });


// // =====================================================
// // PRE-SAVE SAFETY
// // =====================================================
// //
// // Prevent multiple active cases for the same user from
// // being accidentally created through normal application
// // logic.
// //
// // This does NOT replace checking for an existing case in
// // your service. The service should still explicitly find
// // the current active case.
// //

// patientCaseSchema.pre(
//   "save",
//   async function (next) {
//     try {
//       // Nothing special is required here right now.
//       // Kept intentionally simple so the model remains
//       // compatible with your existing application.

//       next();
//     } catch (error) {
//       next(error);
//     }
//   }
// );


// // =====================================================
// // MODEL
// // =====================================================

// const PatientCase =
//   mongoose.model(
//     "PatientCase",
//     patientCaseSchema
//   );


// // =====================================================
// // EXPORT
// // =====================================================

// module.exports = PatientCase;


const mongoose = require("mongoose");

// =====================================================
// PATIENT CASE SCHEMA
// =====================================================
//
// A PatientCase represents one complete personalized
// healthcare journey for a user.
//
// It connects:
//
// Patient Profile
//      ↓
// Symptoms
//      ↓
// MRI
//      ↓
// X-Ray
//      ↓
// Medical Reports
//      ↓
// Hospital
//      ↓
// Prescription
//      ↓
// Medicines
//      ↓
// Reminders
//
// =====================================================

const patientCaseSchema = new mongoose.Schema(
  {
    // =================================================
    // USER
    // =================================================

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // =================================================
    // CASE STATUS
    // =================================================

    status: {
      type: String,

      enum: [
        "profile",
        "symptoms",
        "imaging",
        "hospital",
        "prescription",
        "medication",
        "completed",
      ],

      default: "profile",

      index: true,
    },

    // =================================================
    // PATIENT INFORMATION SNAPSHOT
    // =================================================

    patientSnapshot: {
      // -----------------------------------------------
      // AGE
      // -----------------------------------------------

      age: {
        type: Number,
        min: 0,
        max: 150,
        default: null,
      },

      // -----------------------------------------------
      // GENDER
      // -----------------------------------------------

      gender: {
        type: String,

        enum: [
          "male",
          "female",
          "other",
        ],

        default: null,
      },

      // -----------------------------------------------
      // MEDICAL HISTORY
      // -----------------------------------------------

      medicalHistory: {
        type: String,
        default: "",
        trim: true,
      },

      // -----------------------------------------------
      // PREVIOUS SYMPTOMS
      // -----------------------------------------------

      previousSymptoms: {
        type: String,
        default: "",
        trim: true,
      },

      // -----------------------------------------------
      // ALLERGIES
      // -----------------------------------------------

      allergies: {
        type: String,
        default: "",
        trim: true,
      },

      // -----------------------------------------------
      // CURRENT MEDICINES
      // -----------------------------------------------

      currentMedicines: {
        type: String,
        default: "",
        trim: true,
      },
    },

    // =================================================
    // CURRENT SYMPTOMS
    // =================================================

    symptoms: {
      type: [String],
      default: [],
    },

    // =================================================
    // SYMPTOM AI ANALYSIS
    // =================================================

    symptomAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    // =================================================
    // X-RAY ANALYSIS
    // =================================================

    xrayAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Analysis",
      default: null,
    },

    // =================================================
    // MRI ANALYSIS
    // =================================================

    mriAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Analysis",
      default: null,
    },

    // =================================================
    // MEDICAL REPORTS
    // =================================================

    medicalReports: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "MedicalReport",
      },
    ],

    // =================================================
    // PRESCRIPTION
    // =================================================

    prescription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Prescription",
      default: null,
    },

    // =================================================
    // SELECTED HOSPITAL
    // =================================================

    selectedHospital: {
      name: {
        type: String,
        default: "",
        trim: true,
      },

      address: {
        type: String,
        default: "",
        trim: true,
      },

      phone: {
        type: String,
        default: "",
        trim: true,
      },

      location: {
        latitude: {
          type: Number,
          default: null,
        },

        longitude: {
          type: Number,
          default: null,
        },
      },
    },

    // =================================================
    // MEDICINES
    // =================================================
    //
    // Medicines extracted from the prescription.
    //
    // These values should come from the uploaded
    // prescription / doctor-provided information.
    //

    medicines: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
        },

        dosage: {
          type: String,
          default: "",
          trim: true,
        },

        frequency: {
          type: String,
          default: "",
          trim: true,
        },

        duration: {
          type: String,
          default: "",
          trim: true,
        },

        instructions: {
          type: String,
          default: "",
          trim: true,
        },
      },
    ],

    // =================================================
    // REMINDERS
    // =================================================
    //
    // Reminder references belong directly to the case.
    //
    // This allows:
    //
    // PatientCase
    //      ↓
    // Medicines
    //      ↓
    // Reminders
    //
    // =================================================

    reminders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Reminder",
      },
    ],

    // =================================================
    // RECOMMENDATIONS
    // =================================================

    recommendations: {
      type: [String],
      default: [],
    },

    // =================================================
    // NEXT STEP
    // =================================================

    nextStep: {
      type: String,
      default: "",
      trim: true,
    },

    // =================================================
    // CASE TITLE
    // =================================================

    title: {
      type: String,
      default: "My Healthcare Case",
      trim: true,
    },

    // =================================================
    // ACTIVE CASE
    // =================================================

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },

  // ===================================================
  // TIMESTAMPS
  // ===================================================

  {
    timestamps: true,
  }
);


// =====================================================
// INDEXES
// =====================================================

patientCaseSchema.index({
  user: 1,
  isActive: 1,
});


// =====================================================
// PRE-SAVE SAFETY
// =====================================================

patientCaseSchema.pre(
  "save",
  async function (next) {
    try {
      // Kept intentionally simple.
      // Active-case management is handled by the service.

      
    } catch (error) {
      next(error);
    }
  }
);


// =====================================================
// MODEL
// =====================================================

const PatientCase = mongoose.model(
  "PatientCase",
  patientCaseSchema
);


// =====================================================
// EXPORT
// =====================================================

module.exports = PatientCase;