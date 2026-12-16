const { uploadResume, downloadResume } = require("../services/resume");
const express = require("express");

const router = express.Router();

const {
  getProfile,
  updateProfile,
   searchDevelopers,
   getDeveloperById,

    verifyProject,
} = require("../controllers/userController");
const resumeUpload = require(
  "../middleware/resumeUpload"
);
const authMiddleware = require("../middleware/authMiddleware");
const { isRecruiter , isStudent} = require("../middleware/roleMiddleware");
router.get(
  "/profile",
  authMiddleware,
  getProfile
);
router.get(
  "/developers",
  authMiddleware,
  isRecruiter,
  searchDevelopers
);
router.post(
  "/resume",
  authMiddleware,
  isStudent,
  resumeUpload.single("resume"),
  uploadResume
);
router.get(
  "/developers/:id",
  authMiddleware,
  isRecruiter,
  getDeveloperById
);
router.get("/resume/:id", authMiddleware, downloadResume);
router.patch(
  "/profile",
  authMiddleware,
  updateProfile
);
router.post(
  "/projects/:projectId/verify",
  authMiddleware,
  isStudent,
  verifyProject
);
module.exports = router;