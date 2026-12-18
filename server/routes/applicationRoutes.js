const express = require("express");

const router = express.Router();

const { applyToProject,getApplicants,getMyApplications,updateApplicationStatus,getApplicationById,recalculateProjectScores, } = require("../controllers/applicationController");

const authMiddleware = require("../middleware/authMiddleware");
const { isStudent,isRecruiter } = require("../middleware/roleMiddleware");
const messages = require("../controllers/applicationMessages");

router.get("/conversations", authMiddleware, messages.listConversations);
router.get("/conversations/unread", authMiddleware, messages.unreadCount);
router.post("/:applicationId/conversation/open", authMiddleware, messages.openConversation);
router.post("/:applicationId/conversation/messages", authMiddleware, messages.sendMessage);

router.post(
  "/:projectId",
  authMiddleware,
  isStudent,
  applyToProject
);
router.get(
    "/project/:projectId",
    authMiddleware,
    isRecruiter,
    getApplicants
);
router.post(
  "/project/:projectId/recalculate",
  authMiddleware,
  isRecruiter,
  recalculateProjectScores
);
router.get(
  "/my",
  authMiddleware,
  isStudent,
  getMyApplications
);
router.get(
  "/:applicationId",
  authMiddleware,
  isRecruiter,
  getApplicationById
);

router.patch(
    "/:applicationId/status",
    authMiddleware,
    isRecruiter,
    updateApplicationStatus
);
module.exports = router;
