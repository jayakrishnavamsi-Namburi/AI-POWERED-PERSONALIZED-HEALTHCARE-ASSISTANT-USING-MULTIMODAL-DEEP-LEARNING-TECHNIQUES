const mongoose = require("mongoose");

const familyMemberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    family: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Family",
      index: true,
    },
    isSelf: {
      type: Boolean,
      default: false,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    age: {
      type: Number,
      min: 0,
      max: 150,
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "male", "female", "other", "prefer_not_to_say"],
      default: "Other",
      set: function (val) {
        if (!val) return "Other";
        const trimmed = String(val).trim();
        const lower = trimmed.toLowerCase();
        if (lower === "male") return "Male";
        if (lower === "female") return "Female";
        if (lower === "other") return "Other";
        if (lower === "prefer_not_to_say") return "Other";
        return trimmed;
      },
    },
    relationship: {
      type: String,
      enum: [
        "Self",
        "Spouse",
        "Child",
        "Parent",
        "Father",
        "Mother",
        "Sibling",
        "Grandparent",
        "Other",
        "self",
        "spouse",
        "child",
        "parent",
        "father",
        "mother",
        "sibling",
        "grandparent",
        "other",
      ],
      default: "Self",
      set: function (val) {
        if (!val) return "Other";
        const trimmed = String(val).trim();
        const lower = trimmed.toLowerCase();
        if (lower === "self") return "Self";
        if (lower === "spouse") return "Spouse";
        if (lower === "child") return "Child";
        if (lower === "parent") return "Parent";
        if (lower === "father") return "Father";
        if (lower === "mother") return "Mother";
        if (lower === "sibling") return "Sibling";
        if (lower === "grandparent") return "Grandparent";
        if (lower === "other") return "Other";
        return trimmed;
      },
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"],
      default: "Unknown",
    },
    height: {
      type: Number, // in cm
    },
    heightCm: {
      type: Number, // in cm
    },
    weight: {
      type: Number, // in kg
    },
    weightKg: {
      type: Number, // in kg
    },
    bmi: {
      type: Number, // calculated automatically
    },
    allergies: [
      {
        type: String,
        trim: true,
      },
    ],
    chronicConditions: [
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
    currentMedications: [
      {
        type: String,
        trim: true,
      },
    ],
    previousSurgeries: [
      {
        type: String,
        trim: true,
      },
    ],
    familyMedicalHistory: [
      {
        type: String,
        trim: true,
      },
    ],
    emergencyContact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      relationship: { type: String, trim: true },
    },
    lifestyle: {
      smoking: { type: String, default: "non-smoker" },
      alcohol: { type: String, default: "none" },
      exercise: { type: String, default: "moderate" },
      diet: { type: String, default: "balanced" },
    },
    notes: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to calculate Age and BMI automatically (synchronous hook in Mongoose 9+)
familyMemberSchema.pre("save", function () {
  // Sync height/heightCm and weight/weightKg
  if (this.heightCm && !this.height) this.height = this.heightCm;
  if (this.height && !this.heightCm) this.heightCm = this.height;
  if (this.weightKg && !this.weight) this.weight = this.weightKg;
  if (this.weight && !this.weightKg) this.weightKg = this.weight;

  // Sync chronicConditions and existingConditions
  if (this.chronicConditions && this.chronicConditions.length > 0 && (!this.existingConditions || this.existingConditions.length === 0)) {
    this.existingConditions = this.chronicConditions;
  } else if (this.existingConditions && this.existingConditions.length > 0 && (!this.chronicConditions || this.chronicConditions.length === 0)) {
    this.chronicConditions = this.existingConditions;
  }

  // Auto-calculate Age if DOB exists
  if (this.dateOfBirth) {
    const birth = new Date(this.dateOfBirth);
    if (!isNaN(birth.getTime())) {
      const diffMs = Date.now() - birth.getTime();
      const ageDt = new Date(diffMs);
      this.age = Math.abs(ageDt.getUTCFullYear() - 1970);
    }
  }

  // Auto-calculate BMI if height (cm) and weight (kg) exist
  const h = this.height || this.heightCm;
  const w = this.weight || this.weightKg;
  if (h && w && h > 0) {
    const heightMeters = h / 100;
    this.bmi = parseFloat(
      (w / (heightMeters * heightMeters)).toFixed(1)
    );
  }
});

module.exports = mongoose.model("FamilyMember", familyMemberSchema);
