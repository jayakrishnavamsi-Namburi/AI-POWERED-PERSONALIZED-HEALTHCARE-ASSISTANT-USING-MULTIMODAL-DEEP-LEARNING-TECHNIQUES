const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { getPatientTimeline, getPatientSummary } = require("../controllers/recordController");

router.use(authMiddleware);

router.get("/timeline", getPatientTimeline);
router.get("/summary", getPatientSummary);

module.exports = router;
