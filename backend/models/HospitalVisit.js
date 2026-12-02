const mongoose = require("mongoose");

const hospitalVisitSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    hospitalName: {
      type: String,
      required: true,
      trim: true,
    },
    hospitalAddress: {
      type: String,
      trim: true,
    },
    doctorName: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
    },
    visitDate: {
      type: Date,
      default: Date.now,
    },
    visitReason: {
      type: String,
      trim: true,
    },
    diagnosis: {
      type: String,
      trim: true,
    },
    treatment: {
      type: String,
      trim: true,
    },
    followUpDate: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
    },
    documents: [
      {
        type: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("HospitalVisit", hospitalVisitSchema);
