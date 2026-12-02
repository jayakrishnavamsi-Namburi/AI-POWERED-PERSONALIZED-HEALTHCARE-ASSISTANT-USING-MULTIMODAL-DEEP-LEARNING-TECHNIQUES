// const { analyzeXray } = require("../services/xrayService");

// const analyzeXrayController = async (req, res, next) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message: "Please upload an X-ray image",
//       });
//     }

//     const patientInfo = {
//       userId: req.user?._id || null,
//       name: req.user?.name || "",
//       email: req.user?.email || "",
//     };

//     const result = await analyzeXray(
//       req.file.path,
//       patientInfo
//     );

//     return res.status(200).json(result);
//   } catch (error) {
//     next(error);
//   }
// };

// module.exports = {
//   analyzeXrayController,
// };


// backend/controllers/xrayController.js

const {
  analyzeXray,
} = require("../services/xrayService");

// =====================================================
// ANALYZE X-RAY
// POST /api/xray/analyze
// =====================================================

const analyzeXrayController = async (
  req,
  res,
  next
) => {
  try {
    // ==========================================
    // CHECK FILE
    // ==========================================

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message:
          "Please upload an X-ray image",
      });
    }

    // ==========================================
    // OPTIONAL PATIENT CASE
    // ==========================================

    const caseId =
      req.body?.caseId || null;

    // ==========================================
    // PATIENT INFORMATION
    // ==========================================

    const patientId =
      req.body?.patientId ||
      req.headers["x-patient-id"] ||
      req.user?.activePatientId ||
      null;

    const patientInfo = {
      userId:
        req.user?._id || null,

      patientId:
        patientId,

      name:
        req.user?.name || "",

      email:
        req.user?.email || "",
    };

    console.log(
      "X-ray Case ID:",
      caseId ||
        "Standalone X-ray analysis"
    );

    // ==========================================
    // ANALYZE X-RAY
    // ==========================================

    const result =
      await analyzeXray(
        req.file.path,
        patientInfo,
        caseId
      );

    // ==========================================
    // RESPONSE
    // ==========================================

    return res.status(200).json(
      result
    );
  } catch (error) {
    console.error(
      "X-ray controller error:",
      error
    );

    next(error);
  }
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  analyzeXrayController,
};