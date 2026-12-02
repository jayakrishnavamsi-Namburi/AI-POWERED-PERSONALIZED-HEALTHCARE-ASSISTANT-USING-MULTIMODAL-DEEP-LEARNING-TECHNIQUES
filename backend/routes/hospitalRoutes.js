// // const express = require("express");

// // const router = express.Router();

// // const authMiddleware = require("../middleware/authMiddleware");

// // const {
// //   searchHospitalsController,
// // } = require("../controllers/hospitalController");

// // // ==========================================
// // // SEARCH HOSPITALS
// // // ==========================================

// // router.get(
// //   "/",
// //   authMiddleware,
// //   searchHospitalsController
// // );

// // module.exports = router;


// const express = require("express");

// const router =
//   express.Router();

// const authMiddleware =
//   require("../middleware/authMiddleware");

// const {
//   recommendHospitalsController,
//   nearbyHospitalsController,
// } =
//   require("../controllers/hospitalController");

// // ==========================================
// // RECOMMEND HOSPITALS FROM SYMPTOMS
// // ==========================================

// router.post(
//   "/recommend",
//   authMiddleware,
//   recommendHospitalsController
// );

// // ==========================================
// // FIND NEARBY HOSPITALS
// // ==========================================

// router.get(
//   "/nearby",
//   authMiddleware,
//   nearbyHospitalsController
// );

// module.exports = router;

const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  recommendHospitalsController,
  nearbyHospitalsController,
  recommendPersonalizedHospitalsController,
  selectHospitalController,
} = require("../controllers/hospitalController");

// =====================================================
// STANDALONE — RECOMMEND HOSPITALS FROM SYMPTOMS
// =====================================================
// POST /api/hospitals/recommend
//
// Body:
// {
//   "symptoms": "chest pain and shortness of breath",
//   "latitude": 16.5062,
//   "longitude": 80.6480,
//   "radius": 10000
// =====================================================

router.post(
  "/recommend",
  authMiddleware,
  recommendHospitalsController
);

// =====================================================
// STANDALONE — FIND NEARBY HOSPITALS
// =====================================================
// GET /api/hospitals/nearby
//
// Example:
// /api/hospitals/nearby?latitude=16.5062&longitude=80.6480
// =====================================================

router.get(
  "/nearby",
  authMiddleware,
  nearbyHospitalsController
);

// =====================================================
// PERSONALIZED — RECOMMEND HOSPITALS FOR PATIENT CASE
// =====================================================
// POST /api/hospitals/recommend/personalized
//
// Body:
// {
//   "caseId": "...",
//   "latitude": 16.5062,
//   "longitude": 80.6480,
//   "radius": 10000
// =====================================================

router.post(
  "/recommend/personalized",
  authMiddleware,
  recommendPersonalizedHospitalsController
);

// =====================================================
// PERSONALIZED — SELECT HOSPITAL FOR PATIENT CASE
// =====================================================
// PUT /api/hospitals/select
//
// Body:
// {
//   "caseId": "...",
//   "hospital": {
//     "name": "...",
//     "address": "...",
//     "phone": "...",
//     "location": {
//       "latitude": 16.50,
//       "longitude": 80.64
//     }
//   }
// }
// =====================================================

router.put(
  "/select",
  authMiddleware,
  selectHospitalController
);

module.exports = router;