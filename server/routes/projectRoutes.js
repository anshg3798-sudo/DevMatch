// routes/projectRoutes.js

const express = require("express");

const router = express.Router();

const {
     createProject,getAllProjects, getMyProjects,getProjectById,updateProject,deleteProject,getRecruiterStats
     } = require("../controllers/projectController");

const authMiddleware = require("../middleware/authMiddleware");

const {
    isRecruiter, isStudent
} = require("../middleware/roleMiddleware");

router.get("/", getAllProjects);
router.get("/student/stats", authMiddleware, isStudent,
  require("../controllers/projectController").getStudentStats);

router.get(
    "/my-projects",
    authMiddleware,
    isRecruiter,
    getMyProjects
);
router.get("/:id/recruiter", authMiddleware, isStudent, require("../services/recruiterProfile").projectRecruiter);
router.get("/:id", getProjectById);
router.post(
    "/",
    authMiddleware,
    isRecruiter,
    createProject
);
router.put(
    "/:id",
    authMiddleware,
    isRecruiter,
    updateProject
);
router.delete(
    "/:id",
    authMiddleware,
    isRecruiter,
    deleteProject
);
router.get(
  "/recruiter/stats",
  authMiddleware,
  isRecruiter,
  getRecruiterStats
);
module.exports = router;
