

// const express = require("express");

// const router = express.Router();

// const authMiddleware = require("../middleware/authMiddleware");

// const {
//   createPrescriptionController,
//   uploadPrescriptionController,
//   analyzePrescriptionController,
//   getPrescriptionsController,
//   getPrescriptionController,
//   deletePrescriptionController,
// } = require("../controllers/prescriptionController");

// const upload = require("../middleware/uploadMiddleware");

// // =====================================================
// // CREATE PRESCRIPTION
// // =====================================================

// router.post(
//   "/",
//   authMiddleware,
//   createPrescriptionController
// );

// // =====================================================
// // UPLOAD PRESCRIPTION
// // =====================================================

// router.post(
//   "/upload",
//   authMiddleware,
//   upload.single("prescription"),
//   uploadPrescriptionController
// );

// // =====================================================
// // ANALYZE PRESCRIPTION
// // =====================================================

// router.post(
//   "/analyze",
//   authMiddleware,
//   analyzePrescriptionController
// );

// // =====================================================
// // GET ALL
// // =====================================================

// router.get(
//   "/",
//   authMiddleware,
//   getPrescriptionsController
// );

// // =====================================================
// // GET ONE
// // =====================================================

// router.get(
//   "/:id",
//   authMiddleware,
//   getPrescriptionController
// );

// // =====================================================
// // DELETE
// // =====================================================

// router.delete(
//   "/:id",
//   authMiddleware,
//   deletePrescriptionController
// );

// module.exports = router;


const express = require("express");

const router = express.Router();

const authMiddleware =
  require("../middleware/authMiddleware");

const upload =
  require("../middleware/uploadMiddleware");

const {
  createPrescriptionController,
  analyzePrescriptionController,
  uploadPrescriptionController,
  getPrescriptionsController,
  getPrescriptionController,
  deletePrescriptionController,
} = require("../controllers/prescriptionController");


// ==========================================
// CREATE
// ==========================================

router.post(
  "/",
  authMiddleware,
  createPrescriptionController
);


// ==========================================
// ANALYZE
// ==========================================

router.post(
  "/analyze",
  authMiddleware,
  upload.single("prescription"),
  analyzePrescriptionController
);


// ==========================================
// UPLOAD
// ==========================================

router.post(
  "/upload",
  authMiddleware,
  upload.single("prescription"),
  uploadPrescriptionController
);


// ==========================================
// GET ALL
// ==========================================

router.get(
  "/",
  authMiddleware,
  getPrescriptionsController
);


// ==========================================
// GET ONE
// ==========================================

router.get(
  "/:id",
  authMiddleware,
  getPrescriptionController
);


// ==========================================
// DELETE
// ==========================================

router.delete(
  "/:id",
  authMiddleware,
  deletePrescriptionController
);


module.exports = router;