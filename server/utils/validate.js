function validUrl(value, kind) {
  if (!value) return true;
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return false;
    if (kind === "github")
      return u.hostname === "github.com" && /^\/[\w-]+\/?$/.test(u.pathname);
    if (kind === "repo")
      return (
        u.hostname === "github.com" && /^\/[\w-]+\/[\w.-]+\/?$/.test(u.pathname)
      );
    if (kind === "leetcode")
      return ["leetcode.com", "www.leetcode.com"].includes(u.hostname);
    return true;
  } catch {
    return false;
  }
}
const text = (x, n) => typeof x === "string" && x.trim() && x.length <= n;
const list = (x) =>
  Array.isArray(x) && x.length <= 100 && x.every((item) => text(item, 80));
function profileError(body) {
  if (!validUrl(body.github, "github") || !validUrl(body.leetcode, "leetcode"))
    return "Use full HTTPS links to GitHub and LeetCode profiles.";
  if (body.skills !== undefined && !list(body.skills))
    return "Check your list of skills.";
  for (const [key, min, max] of [
    ["experienceYears", 0, 100],
    ["availabilityHours", 0, 168],
    ["communicationRating", 1, 5],
  ]) {
    const n = body[key];
    if (n !== undefined && (!Number.isFinite(n) || n < min || n > max))
      return "Check your experience, weekly hours and communication rating.";
  }
  if (body.projects !== undefined) {
    if (!Array.isArray(body.projects) || body.projects.length > 50)
      return "Use up to 50 portfolio projects.";
    const keys = new Set();
    for (const project of body.projects) {
      if (
        !project ||
        (project._id !== undefined &&
          (typeof project._id !== "string" ||
            !/^[a-f\d]{24}$/i.test(project._id))) ||
        !text(project.name, 160) ||
        !text(project.description, 5000) ||
        !list(project.technologies || [])
      )
        return "Check your portfolio project details.";
      if (
        !project.githubUrl ||
        !validUrl(project.githubUrl, "repo") ||
        !validUrl(project.liveUrl)
      )
        return "Use a GitHub repository URL and an optional HTTPS demo link.";
      const key = new URL(project.githubUrl).pathname
        .toLowerCase()
        .replace(/\/$/, "")
        .replace(/\.git$/, "");
      if (keys.has(key))
        return "Each portfolio repository can only be listed once.";
      keys.add(key);
    }
  }
}
function projectError(body, create = false) {
  const allowed = [
    "title",
    "description",
    "requiredSkills",
    "experienceRequired",
    "availabilityRequired",
    "communicationRequired",
    "matchingWeights",
  ];
  if (!create) allowed.push("status");
  if ("status" in body && !["open", "closed"].includes(body.status))
    return "Invalid project status.";
  if (
    !Object.keys(body).length ||
    Object.keys(body).some((k) => !allowed.includes(k))
  )
    return "Unexpected project field.";
  if (
    ((create || "title" in body) && !text(body.title, 160)) ||
    ((create || "description" in body) && !text(body.description, 10000))
  )
    return "Enter a project title and description.";
  if (
    ("requiredSkills" in body || create) &&
    (!list(body.requiredSkills) || !body.requiredSkills.length)
  )
    return "Add at least one required skill.";
  for (const [key, min, max] of [
    ["experienceRequired", 0, 100],
    ["availabilityRequired", 0, 168],
    ["communicationRequired", 1, 5],
  ]) {
    if (
      key in body &&
      (!Number.isFinite(body[key]) || body[key] < min || body[key] > max)
    )
      return "Invalid project requirements.";
  }
}
module.exports = { profileError, projectError };
