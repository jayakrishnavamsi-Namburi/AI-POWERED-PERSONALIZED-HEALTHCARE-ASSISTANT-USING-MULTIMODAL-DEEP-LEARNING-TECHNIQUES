const mongoose = require("mongoose");

const patientProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    dateOfBirth: {
      type: Date,
    },

    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer_not_to_say"],
    },

    bloodGroup: {
      type: String,
      enum: [
        "A+",
        "A-",
        "B+",
        "B-",
        "AB+",
        "AB-",
        "O+",
        "O-",
        "unknown",
      ],
      default: "unknown",
    },

    height: {
      type: Number,
    },

    weight: {
      type: Number,
    },

    allergies: [
      {
        type: String,
        trim: true,
      },
    ],

    existingConditions: [
      {
        type: String,
        trim: true,
      },
    ],

    emergencyContact: {
      name: {
        type: String,
        trim: true,
      },

      phone: {
        type: String,
        trim: true,
      },

      relationship: {
        type: String,
        trim: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

const PatientProfile = mongoose.model(
  "PatientProfile",
  patientProfileSchema
);

module.exports = PatientProfile;