const { parseProfile, publicProfile } = require("../services/recruiterProfile");
const verification = require("../services/emailCode");
const User = require("../models/User");
const { normalizeEmail, isValidEmail } = require("../utils/email");
const { permitted } = require("../services/resume");
const { profileError } = require("../utils/validate");
const { verifyGithubProject } = require("../utils/githubVerification");
const githubAccountIds = (user) => [
  ...new Set(
    [user.oauthIdentity, ...[user.githubIdentity].flat()]
      .filter((identity) => /^github:\d+$/.test(identity || ""))
      .map((identity) => identity.slice(7)),
  ),
];

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email role skills github leetcode experienceYears communicationRating " +
        "availabilityHours projectsCount projects resumeUrl resumeFileName createdAt updatedAt " +
        "githubIdentity oauthIdentity githubAccountNames recruiterProfile emailVerifiedAt",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const profile = user.toObject();
    if (user.role === "recruiter")
      profile.studentView = await publicProfile(user);
    delete profile.githubIdentity;
    delete profile.oauthIdentity;
    delete profile.githubAccountNames;
    res.json({
      success: true,
      user: {
        ...profile,
        githubAccounts: githubAccountIds(user).map((id) => ({
          id,
          login: user.githubAccountNames?.get(id),
        })),
      },
    });
  } catch (error) {
    console.error("Get profile error:", error.name);

    res.status(500).json({
      success: false,
      message: "Failed to get profile.",
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const {
      name,
      email,
      skills,
      github,
      leetcode,
      experienceYears,
      communicationRating,
      availabilityHours,
      projects,
    } = req.body;

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (
      user.role === "recruiter" &&
      [
        "skills",
        "github",
        "leetcode",
        "projects",
        "experienceYears",
        "availabilityHours",
        "communicationRating",
      ].some((k) => k in req.body)
    )
      return res.status(403).json({ message: "Student profile required." });
    const invalid = profileError(req.body);
    if (invalid) return res.status(400).json({ message: invalid });
    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 100
      ) {
        return res
          .status(400)
          .json({ message: "Enter a name of up to 100 characters." });
      }
      user.name = name.trim();
    }

    if (req.body.recruiterProfile !== undefined) {
      if (user.role !== "recruiter")
        return res.status(403).json({ message: "Recruiter account required." });
      try {
        user.recruiterProfile = parseProfile(req.body.recruiterProfile);
      } catch (err) {
        return res.status(400).json({ message: err.message });
      }
    }

    if (email !== undefined) {
      const normalizedEmail = normalizeEmail(email);
      if (!isValidEmail(normalizedEmail)) {
        return res
          .status(400)
          .json({ success: false, message: "Enter a valid email address." });
      }

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "Email is already in use.",
        });
      }

      if (normalizedEmail !== user.email) {
        if (
          !(await verification.consume(
            normalizedEmail,
            "change:" + req.user.id,
            req.body.code,
          ))
        ) {
          return res.status(400).json({ message: verification.invalid });
        }
        user.email = normalizedEmail;
        user.emailVerifiedAt = new Date();
        user.passwordResetDigest = undefined;
        user.passwordResetExpiresAt = undefined;
        user.markModified?.("passwordResetDigest");
        user.markModified?.("passwordResetExpiresAt");
      }
    }

    if (skills !== undefined) {
      user.skills = skills;
    }

    if (github !== undefined) {
      user.github = github;
    }

    if (leetcode !== undefined) {
      user.leetcode = leetcode;
    }
    if (experienceYears !== undefined) {
      user.experienceYears = Number(experienceYears);
    }

    if (communicationRating !== undefined) {
      user.communicationRating = Number(communicationRating);
    }

    if (availabilityHours !== undefined) {
      user.availabilityHours = Number(availabilityHours);
    }

    if (projects !== undefined) {
      user.projectsCount = projects.length;
      if (!Array.isArray(projects))
        return res.status(400).json({ message: "Projects must be a list." });
      user.projects = projects.map(
        ({ _id, name, description, technologies, githubUrl, liveUrl }) => {
          const existing = _id && user.projects.id(_id);
          const sameClaim =
            existing &&
            existing.name === name &&
            existing.description === description &&
            existing.githubUrl === githubUrl &&
            JSON.stringify(existing.technologies) ===
              JSON.stringify(technologies);
          return {
            ...(existing && { _id: existing._id }),
            name,
            description,
            technologies,
            githubUrl,
            liveUrl,
            ...(sameClaim && { verification: existing.verification }),
          };
        },
      );
    }
    await user.save();

    res.json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        id: user._id,
        ...(user.role === "recruiter" && {
          recruiterProfile: user.recruiterProfile,
          emailVerifiedAt: user.emailVerifiedAt,
        }),
        name: user.name,
        email: user.email,
        role: user.role,
        skills: user.skills,
        github: user.github,
        leetcode: user.leetcode,
        experienceYears: user.experienceYears,
        communicationRating: user.communicationRating,
        availabilityHours: user.availabilityHours,
        projectsCount: user.projectsCount,
        projects: user.projects,
      },
    });
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ message: "Email already in use." });
    if (error.name === "ValidationError" || error.name === "CastError")
      return res.status(400).json({ message: "Check your profile fields." });

    res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
};
const searchDevelopers = async (req, res) => {
  try {
    const { search } = req.query;

    let query = {
      role: "student",
    };

    // Search by name or skill
    if (
      search !== undefined &&
      (typeof search !== "string" || search.length > 100)
    )
      return res.status(400).json({ message: "Use a shorter search." });
    if (search && search.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      query = {
        role: "student",
        $or: [{ name: searchRegex }, { skills: searchRegex }],
      };
    }

    const developers = await User.find(query)
      .select(
        "name skills github leetcode experienceYears availabilityHours communicationRating projectsCount",
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: developers.length,
      developers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not complete this request.",
    });
  }
};
const getDeveloperById = async (req, res) => {
  try {
    const developer = await User.findOne({
      _id: req.params.id,
      role: "student",
    }).select(
      "name email skills github leetcode experienceYears availabilityHours communicationRating projectsCount projects resumeUrl resumeFileName createdAt",
    );

    if (!developer) {
      return res.status(404).json({
        success: false,
        message: "Developer not found",
      });
    }

    if (!(await permitted(developer._id, req.user.id))) {
      developer.resumeUrl = undefined;
      developer.resumeFileName = undefined;
      developer.email = undefined;
    }
    res.json({
      success: true,
      developer,
    });
  } catch (error) {
    console.error("Get developer error:", error.name);

    res.status(500).json({
      success: false,
      message: "Failed to fetch developer",
    });
  }
};
const verifyProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    const user = await User.findById(req.user.id).select(
      "+githubIdentity +oauthIdentity",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const project = user.projects.id(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    if (!project.githubUrl) {
      return res.status(400).json({
        success: false,
        message: "Add a GitHub repository before verification.",
      });
    }

    const accountIds = githubAccountIds(user);
    if (!accountIds.length)
      return res
        .status(400)
        .json({ message: "Connect a GitHub account to check your project." });
    const selectedAccount = req.body?.githubAccountId;
    if (
      selectedAccount !== undefined &&
      !accountIds.includes(selectedAccount)
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Choose a GitHub account connected to your profile.",
        });
    }

    const verification = await verifyGithubProject({
      githubUrl: project.githubUrl,
      technologies: project.technologies || [],
      projectName: project.name,
      projectDescription: project.description,
      candidateId: selectedAccount ?? accountIds[0],
    });

    // If GitHub itself could not be reached, do not save this
    // temporary API failure as the student's verification result.
    if (verification.status === "Unable to Verify") {
      return res.status(503).json({
        success: false,
        message:
          verification.error?.message ||
          "GitHub verification is temporarily unavailable.",
        verification,
      });
    }

    if (verification.status !== "Checked") {
      return res
        .status(400)
        .json({
          message: verification.error?.message || "Check the repository URL.",
        });
    }
    const evidence = verification.contributionEvidence;
    if (evidence.sourceFingerprint) {
      // Check other saved repositories without revealing another student's identity.
      const match = await User.exists({
        projects: {
          $elemMatch: {
            "verification.contributionEvidence.sourceFingerprint":
              evidence.sourceFingerprint,
            "verification.contributionEvidence.repositoryId": {
              $ne: evidence.repositoryId,
            },
            _id: { $ne: project._id },
          },
        },
      });
      evidence.sharedSource = Boolean(match);
    }
    const saved = await User.updateOne(
      {
        _id: user._id,
        projects: {
          $elemMatch: {
            _id: project._id,
            githubUrl: project.githubUrl,
            name: project.name,
            description: project.description,
            technologies: project.technologies,
          },
        },
      },
      { $set: { "projects.$.verification": verification } },
    );
    if (!saved.matchedCount) {
      return res
        .status(409)
        .json({
          success: false,
          message: "Project changed during verification. Run the check again.",
        });
    }

    return res.status(200).json({
      success: true,
      message: "GitHub check complete.",
      verification,
    });
  } catch (error) {
    console.error("Project verification error:", error.name);

    res.status(500).json({
      success: false,
      message: "Failed to verify project.",
    });
  }
};
module.exports = {
  getProfile,
  updateProfile,
  searchDevelopers,
  getDeveloperById,

  verifyProject,
};
