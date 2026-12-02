const {
  getMedicineInformation,
} = require("./geminiFriendService");

const Medicine = require("../models/Medicine");

// ==========================================
// GET MEDICINE INFORMATION
// ==========================================

const processMedicineInformation = async (
  medicineName
) => {
  try {
    if (
      !medicineName ||
      typeof medicineName !== "string" ||
      medicineName.trim().length === 0
    ) {
      throw new Error("Medicine name is required");
    }

    const cleanMedicineName =
      medicineName.trim();

    console.log(
      `Getting information for: ${cleanMedicineName}`
    );

    // ------------------------------------------
    // 1. Check MongoDB first
    // ------------------------------------------

    const existingMedicine =
      await Medicine.findOne({
        name: {
          $regex: `^${cleanMedicineName}$`,
          $options: "i",
        },
      });

    if (existingMedicine) {
      console.log(
        "Medicine found in MongoDB."
      );

      return {
        success: true,

        medicine: {
          name: existingMedicine.name,
          genericName:
            existingMedicine.genericName,
          category:
            existingMedicine.category,
          description:
            existingMedicine.description,
          commonUses:
            existingMedicine.commonUses,
          commonSideEffects:
            existingMedicine.commonSideEffects,
          precautions:
            existingMedicine.precautions,
        },

        source: "mongodb",

        aiProvider: null,

        disclaimer:
          "General educational medicine information only. Follow your doctor's or pharmacist's instructions.",
      };
    }

    // ------------------------------------------
    // 2. Ask Friend Gemini
    // ------------------------------------------

    console.log(
      "Medicine not found in database. Asking Friend Gemini..."
    );

    const aiResult =
      await getMedicineInformation(
        cleanMedicineName
      );

    // ------------------------------------------
    // 3. Return Gemini result
    // ------------------------------------------

    return {
      success: true,

      medicine: {
        name: cleanMedicineName,
      },

      information: aiResult,

      source: "friend_gemini",

      aiProvider: "friend_gemini",

      disclaimer:
        "AI-assisted educational information only. Do not start, stop, or change medication based solely on this information. Follow your doctor's or pharmacist's instructions.",
    };
  } catch (error) {
    console.error(
      "Medicine Service Error:",
      error.message
    );

    throw error;
  }
};

module.exports = {
  processMedicineInformation,
};