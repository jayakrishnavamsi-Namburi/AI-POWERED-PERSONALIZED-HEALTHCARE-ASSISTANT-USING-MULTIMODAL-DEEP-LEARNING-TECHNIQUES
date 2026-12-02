const mongoose = require("mongoose");

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    genericName: {
      type: String,
      trim: true,
    },

    category: {
      type: String,
      trim: true,
    },

    description: {
      type: String,
    },

    commonUses: [
      {
        type: String,
      },
    ],

    commonSideEffects: [
      {
        type: String,
      },
    ],

    precautions: [
      {
        type: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

const Medicine = mongoose.model("Medicine", medicineSchema);

module.exports = Medicine;