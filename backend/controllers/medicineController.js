const {
  processMedicineInformation,
} = require("../services/medicineService");

// ==========================================
// GET MEDICINE INFORMATION
// ==========================================

const getMedicineInformationController = async (
  req,
  res,
  next
) => {
  try {
    const { medicineName } = req.body;

    if (
      !medicineName ||
      medicineName.trim().length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Medicine name is required",
      });
    }

    const result =
      await processMedicineInformation(
        medicineName
      );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMedicineInformationController,
};