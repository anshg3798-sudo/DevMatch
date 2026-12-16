const Project = require("../models/Project");
const User = require("../models/User");
const limits = { title: 80, organization: 100, about: 400, linkedin: 200 };

function parseProfile(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid recruiter profile.");
  const profile = {};
  for (const [key, limit] of Object.entries(limits)) {
    const value = input[key] ?? "";
    if (typeof value !== "string" || value.trim().length > limit) {
      throw new Error("Check the " + key + " field. Maximum length is " + limit + ".");
    }
    profile[key] = value.trim();
  }
  if (profile.linkedin) {
    const match = /^(?:https:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-z0-9_-]+)\/?(?:[?#].*)?$/i.exec(profile.linkedin);
    if (!match) throw new Error("Use a LinkedIn profile link such as https://www.linkedin.com/in/your-name");
    profile.linkedin = "https://www.linkedin.com/in/" + match[1];
  }
  return profile;
}

async function publicProfile(user) {
  const { title, organization, about, linkedin } = user.recruiterProfile || {};
  return {
    name: user.name, title, organization, about, linkedin,
    emailVerified: Boolean(user.emailVerifiedAt),
    memberSince: user.createdAt,
    projectCount: await Project.countDocuments({ createdBy: user._id }),
  };
}

async function projectRecruiter(req, res) {
  const missing = () => res.status(404).json({message:"Recruiter profile unavailable."});
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return missing();
  try {
    const project = await Project.findById(req.params.id).select("createdBy");
    if (!project) return missing();
    const recruiter = await User.findOne({ _id:project.createdBy, role:"recruiter" })
      .select("name recruiterProfile emailVerifiedAt createdAt");
    if (!recruiter) return missing();
    res.json({ profile: await publicProfile(recruiter) });
  } catch {
    res.status(500).json({message:"Could not load this profile. Please try again."});
  }
}
module.exports = { parseProfile, publicProfile, projectRecruiter };
