const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  getMedicineInformationController,
} = require("../controllers/medicineController");

router.post(
  "/information",
  authMiddleware,
  getMedicineInformationController
);

module.exports = router;