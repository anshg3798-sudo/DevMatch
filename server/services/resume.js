const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const User = require("../models/User");
const Project = require("../models/Project");
const Application = require("../models/Application");

const directory = () =>
  path.resolve(
    process.env.RESUME_DIR || path.join(__dirname, "../uploads/resumes"),
  );
function location(url, id) {
  const name = path.basename(url || "");
  return name.startsWith(String(id) + "-") && /^[a-z0-9-]+\.pdf$/i.test(name)
    ? path.join(directory(), name)
    : null;
}
async function permitted(student, recruiter) {
  const projects = await Project.distinct("_id", { createdBy: recruiter });
  return !!(await Application.exists({ student, project: { $in: projects } }));
}
async function uploadResume(req, res) {
  const file = req.file;
  if (
    !file ||
    !file.buffer.subarray(0, 5).equals(Buffer.from("%PDF-")) ||
    !file.buffer.subarray(-1024).includes(Buffer.from("%%EOF"))
  ) {
    return res
      .status(400)
      .json({ message: "Select a valid PDF resume, up to 5 MB." });
  }
  const filename = req.user.id + "-" + randomUUID() + ".pdf";
  const target = path.join(directory(), filename);
  await fs.mkdir(directory(), { recursive: true, mode: 0o700 });
  await fs.writeFile(target, file.buffer, { flag: "wx", mode: 0o600 });
  const resumeUrl = "/uploads/resumes/" + filename;
  const resumeFileName = path.basename(file.originalname).slice(-150);
  let previous;
  try {
    previous = await User.findOneAndUpdate(
      { _id: req.user.id, role: "student" },
      { $set: { resumeUrl, resumeFileName } },
      { returnDocument: "before" },
    ).select("resumeUrl");
  } catch (error) {
    await fs.unlink(target).catch(() => {});
    throw error;
  }
  if (!previous) {
    await fs.unlink(target);
    return res.status(404).json({ message: "Student not found." });
  }
  const old = location(previous.resumeUrl, req.user.id);
  if (old)
    await fs.unlink(old).catch((err) => {
      if (err.code !== "ENOENT")
        console.warn("Old resume cleanup failed", err.code);
    });
  res.json({
    success: true,
    message: "Resume uploaded.",
    resumeUrl,
    resumeFileName,
  });
}
async function downloadResume(req, res) {
  const id = req.params.id;
  const allowed =
    req.user.id === id ||
    (req.user.role === "recruiter" && (await permitted(id, req.user.id)));
  if (!allowed)
    return res
      .status(403)
      .json({ message: "You do not have access to this resume." });
  const user = await User.findOne({ _id: id, role: "student" }).select(
    "resumeUrl",
  );
  const file = location(user?.resumeUrl, id);
  if (!file) return res.status(404).json({ message: "Resume unavailable." });
  res.set({
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "sandbox",
  });
  res.download(file, "resume.pdf", (err) => {
    if (err && !res.headersSent)
      res.status(404).json({ message: "Resume unavailable." });
  });
}
module.exports = { uploadResume, downloadResume, permitted };
