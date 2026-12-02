const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  getHospitalVisits,
  createHospitalVisit,
  deleteHospitalVisit,
} = require("../controllers/hospitalVisitController");

router.use(authMiddleware);

router.get("/", getHospitalVisits);
router.post("/", createHospitalVisit);
router.delete("/:id", deleteHospitalVisit);

module.exports = router;
