const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  getFamilyAndMembers,
  saveFamily,
  addFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
  switchProfile,
  getFamilySummary,
} = require("../controllers/familyController");

router.use(authMiddleware);

router.get("/", getFamilyAndMembers);
router.post("/", saveFamily);
router.post("/members", addFamilyMember);
router.put("/members/:id", updateFamilyMember);
router.delete("/members/:id", deleteFamilyMember);
router.post("/switch-profile", switchProfile);
router.post("/switch-profile/:id", switchProfile);
router.get("/summary", getFamilySummary);

module.exports = router;
