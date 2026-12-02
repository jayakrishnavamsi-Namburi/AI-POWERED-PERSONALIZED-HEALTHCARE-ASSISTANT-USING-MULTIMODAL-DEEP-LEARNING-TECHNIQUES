const mongoose = require("mongoose");

const prescriptionSchema = new mongoose.Schema(
  {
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

    doctorName: {
      type: String,
      trim: true,
    },

    hospitalName: {
      type: String,
      trim: true,
    },

    prescriptionFile: {
      type: String,
    },

    prescriptionText: {
      type: String,
    },

    medicines: [
      {
        medicineName: {
          type: String,
          required: true,
        },

        dosage: {
          type: String,
        },

        frequency: {
          type: String,
        },

        duration: {
          type: String,
        },

        instructions: {
          type: String,
        },
      },
    ],

    prescriptionDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Prescription = mongoose.model(
  "Prescription",
  prescriptionSchema
);

module.exports = Prescription;