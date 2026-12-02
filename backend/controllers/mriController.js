// const {
//   analyzeMRI,
//   getMRIAnalyses,
//   getMRIAnalysis,
//   deleteMRIAnalysis,
// } = require("../services/mriService");

// // =====================================================
// // ANALYZE MRI
// // POST /api/mri/analyze
// // =====================================================

// const analyzeMRIController = async (req, res, next) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message: "Please upload an MRI image.",
//       });
//     }

//     const result = await analyzeMRI(
//       req.file,
//       req.user._id
//     );

//     return res.status(200).json(result);
//   } catch (error) {
//     console.error("MRI analysis controller error:", error);
//     next(error);
//   }
// };


// // =====================================================
// // GET ALL MRI ANALYSES
// // GET /api/mri
// // =====================================================

// const getMRIAnalysesController = async (req, res, next) => {
//   try {
//     const analyses = await getMRIAnalyses(
//       req.user._id
//     );

//     return res.status(200).json({
//       success: true,
//       count: analyses.length,
//       analyses,
//     });
//   } catch (error) {
//     console.error("Get MRI analyses error:", error);
//     next(error);
//   }
// };


// // =====================================================
// // GET SINGLE MRI ANALYSIS
// // GET /api/mri/:id
// // =====================================================

// const getMRIAnalysisController = async (req, res, next) => {
//   try {
//     const analysis = await getMRIAnalysis(
//       req.params.id,
//       req.user._id
//     );

//     return res.status(200).json({
//       success: true,
//       analysis,
//     });
//   } catch (error) {
//     console.error("Get MRI analysis error:", error);
//     next(error);
//   }
// };


// // =====================================================
// // DELETE MRI ANALYSIS
// // DELETE /api/mri/:id
// // =====================================================

// const deleteMRIAnalysisController = async (
//   req,
//   res,
//   next
// ) => {
//   try {
//     await deleteMRIAnalysis(
//       req.params.id,
//       req.user._id
//     );

//     return res.status(200).json({
//       success: true,
//       message: "MRI analysis deleted successfully.",
//     });
//   } catch (error) {
//     console.error("Delete MRI analysis error:", error);
//     next(error);
//   }
// };


// module.exports = {
//   analyzeMRIController,
//   getMRIAnalysesController,
//   getMRIAnalysisController,
//   deleteMRIAnalysisController,
// };



// backend/controllers/mriController.js

const {
  analyzeMRI,
  getMRIAnalyses,
  getMRIAnalysis,
  deleteMRIAnalysis,
} = require("../services/mriService");

// =====================================================
// ANALYZE MRI
// POST /api/mri/analyze
// =====================================================

const analyzeMRIController = async (
  req,
  res,
  next
) => {
  try {
    // ---------------------------------------------------
    // Validate uploaded file
    // ---------------------------------------------------

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message:
          "Please upload an MRI image.",
      });
    }

    // ---------------------------------------------------
    // Optional PatientCase ID
    //
    // If caseId exists:
    // MRI will be connected to PatientCase.
    //
    // If caseId does not exist:
    // MRI works independently as before.
    // ---------------------------------------------------

    const caseId =
      req.body?.caseId || null;

    const patientId =
      req.body?.patientId ||
      req.headers["x-patient-id"] ||
      req.user?.activePatientId ||
      null;

    console.log(
      "MRI Case ID:",
      caseId || "Standalone MRI analysis",
      "Patient ID:",
      patientId || "None"
    );

    // ---------------------------------------------------
    // Run MRI analysis
    // ---------------------------------------------------

    const result =
      await analyzeMRI(
        req.file,
        req.user._id,
        caseId,
        patientId
      );

    return res.status(200).json(
      result
    );
  } catch (error) {
    console.error(
      "MRI analysis controller error:",
      error
    );

    next(error);
  }
};

// =====================================================
// GET ALL MRI ANALYSES
// GET /api/mri
// =====================================================

const getMRIAnalysesController = async (
  req,
  res,
  next
) => {
  try {
    const patientId =
      req.query.patientId ||
      req.headers["x-patient-id"] ||
      null;

    const analyses =
      await getMRIAnalyses(
        req.user._id,
        patientId
      );

    return res.status(200).json({
      success: true,
      count: analyses.length,
      analyses,
    });
  } catch (error) {
    console.error(
      "Get MRI analyses error:",
      error
    );

    next(error);
  }
};

// =====================================================
// GET SINGLE MRI ANALYSIS
// GET /api/mri/:id
// =====================================================

const getMRIAnalysisController = async (
  req,
  res,
  next
) => {
  try {
    const analysis =
      await getMRIAnalysis(
        req.params.id,
        req.user._id
      );

    return res.status(200).json({
      success: true,
      analysis,
    });
  } catch (error) {
    console.error(
      "Get MRI analysis error:",
      error
    );

    next(error);
  }
};

// =====================================================
// DELETE MRI ANALYSIS
// DELETE /api/mri/:id
// =====================================================

const deleteMRIAnalysisController =
  async (
    req,
    res,
    next
  ) => {
    try {
      await deleteMRIAnalysis(
        req.params.id,
        req.user._id
      );

      return res.status(200).json({
        success: true,
        message:
          "MRI analysis deleted successfully.",
      });
    } catch (error) {
      console.error(
        "Delete MRI analysis error:",
        error
      );

      next(error);
    }
  };

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  analyzeMRIController,
  getMRIAnalysesController,
  getMRIAnalysisController,
  deleteMRIAnalysisController,
};