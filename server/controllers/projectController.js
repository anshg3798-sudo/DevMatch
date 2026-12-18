const { projectError } = require("../utils/validate");
// controllers/projectController.js

const Project = require("../models/Project");
const Application = require("../models/Application");
const createProject = async (req, res) => {
  try {
    const invalid = projectError(req.body, true);
    if (invalid) return res.status(400).json({ message: invalid });
    const {
      title,
      description,
      requiredSkills,
      experienceRequired,
      availabilityRequired,
      communicationRequired,
      matchingWeights,
    } = req.body;
    if (!validateMatchingWeights(matchingWeights)) {
      return res.status(400).json({
        success: false,
        message: "Matching weights must be valid numbers totaling 100%.",
      });
    }
    const project = await Project.create({
      title,
      description,
      requiredSkills,
      experienceRequired,
      availabilityRequired,
      communicationRequired,
      matchingWeights,
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: "Project created successfully",
      project,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
    });
  }
};
const validateMatchingWeights = (weights) => {
  if (weights === undefined) return true;
  if (
    !weights ||
    typeof weights !== "object" ||
    Object.keys(weights).length !== 5
  )
    return false;

  const keys = [
    "skills",
    "availability",
    "experience",
    "communication",
    "projects",
  ];

  if (
    keys.some(
      (key) =>
        typeof weights[key] !== "number" ||
        !Number.isFinite(weights[key]) ||
        weights[key] < 0 ||
        weights[key] > 100,
    )
  ) {
    return false;
  }

  return keys.reduce((sum, key) => sum + weights[key], 0) === 100;
};
const getAllProjects = async (req, res) => {
  try {
    const projects = await Project.find()
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate(
      "createdBy",
      "name",
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can update only your own projects.",
      });
    }
    const invalid = projectError(req.body);
    if (invalid) return res.status(400).json({ message: invalid });
    if (!validateMatchingWeights(req.body.matchingWeights)) {
      return res.status(400).json({
        success: false,
        message: "Matching weights must total 100%.",
      });
    }
    const updatedProject = await Project.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.id },
      { $set: req.body },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project: updatedProject,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can delete only your own projects.",
      });
    }

    if (await Application.exists({ project: project._id }))
      return res
        .status(409)
        .json({
          message:
            "Projects with applications cannot be deleted. Close applications instead.",
        });
    await Project.deleteOne({ _id: project._id, createdBy: req.user.id });

    res.status(200).json({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
const getMyProjects = async (req, res) => {
  try {
    const recent = req.query.recent === "true";
    const query = Project.find({
      createdBy: req.user.id,
    }).sort({ createdAt: -1 });
    if (recent) query.select("title status createdAt").limit(3);
    else query.populate("createdBy", "name");
    const projects = await query.lean();
    const counts = await Application.aggregate([
      { $match: { project: { $in: projects.map((p) => p._id) } } },
      { $group: { _id: "$project", count: { $sum: 1 } } },
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c.count]));
    for (const p of projects) p.applicantCount = map.get(String(p._id)) || 0;

    res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("Get My Projects Error:", error.name);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
const getRecruiterStats = async (req, res) => {
  try {
    const recruiterId = req.user.id;

    // Get all projects created by this recruiter
    const projects = await Project.find({
      createdBy: recruiterId,
    }).select("_id status").lean();

    const projectIds = projects.map((project) => project._id);

    // Total projects
    const totalProjects = projects.length;

    // Active projects
    // If status exists, anything other than "closed"
    // is considered active.
    const activeProjects = projects.filter(
      (project) => !project.status || project.status.toLowerCase() !== "closed",
    ).length;

    // Get applications for recruiter's projects
    const [counts] = await Application.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: {
        _id: null,
        total: { $sum: 1 },
        accepted: { $sum: { $cond: [{ $eq: ["$status", "Accepted"] }, 1, 0] } },
      } },
    ]);
    const totalApplications = counts?.total || 0;
    const developersHired = counts?.accepted || 0;

    res.status(200).json({
      success: true,
      stats: {
        totalProjects,
        activeProjects,
        totalApplications,
        developersHired,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not load recruiter stats.",
    });
  }
};
const getStudentStats = async (req, res) => {
  try {
    const applications = await Application.find({ student: req.user.id })
      .select("project status").lean();
    const projects = await Project.countDocuments({
      status: { $ne: "closed" },
      _id: { $nin: applications.map((application) => application.project) },
    });
    res.status(200).json({
      success: true,
      stats: {
        projects,
        applications: applications.length,
        accepted: applications.filter((application) => application.status === "Accepted").length,
        pending: applications.filter((application) => !application.status || application.status === "Pending").length,
      },
    });
  } catch {
    res.status(500).json({ message: "Could not load dashboard statistics." });
  }
};
module.exports = {
  getStudentStats,
  createProject,
  getAllProjects,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
  getRecruiterStats,
};
