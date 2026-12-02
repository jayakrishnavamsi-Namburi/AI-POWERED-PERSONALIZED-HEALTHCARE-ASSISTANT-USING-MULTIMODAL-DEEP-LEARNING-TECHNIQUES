// const express = require("express");

// const router = express.Router();

// const authMiddleware = require("../middleware/authMiddleware");

// const uploadMiddleware = require("../middleware/uploadMiddleware");

// const {
//   analyzeXrayController,
// } = require("../controllers/xrayController");

// // ==========================================
// // ANALYZE X-RAY
// // ==========================================

// router.post(
//   "/analyze",

//   // Authentication
//   authMiddleware,

//   // X-ray image upload
//   uploadMiddleware.single("xray"),

//   // X-ray analysis controller
//   analyzeXrayController
// );

// module.exports = router;




// backend/routes/xrayRoutes.js

const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  analyzeXrayController,
} = require("../controllers/xrayController");

router.post(
  "/analyze",
  authMiddleware,
  upload.single("xray"),
  analyzeXrayController
);

module.exports = router;