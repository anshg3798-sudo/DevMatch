const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const User = require("../models/User");
const Project = require("../models/Project");
const Application = require("../models/Application");

const cloudinary = require("../config/cloudinary");

// ========================================
// LOCAL STORAGE SUPPORT FOR OLD RESUMES
// ========================================

const directory = () =>
  path.resolve(
    process.env.RESUME_DIR ||
      path.join(__dirname, "../uploads/resumes")
  );

function location(url, id) {
  const name = path.basename(url || "");

  return name.startsWith(String(id) + "-") &&
    /^[a-z0-9-]+\.pdf$/i.test(name)
    ? path.join(directory(), name)
    : null;
}

// ========================================
// CLOUDINARY RESUME IDENTIFIER
// ========================================

function cloudinaryId(url, id) {
  const prefix = "cloudinary:devmatch/resumes/";

  if (!url || !url.startsWith(prefix)) {
    return null;
  }

  const publicId = url.slice("cloudinary:".length);
  const filename = publicId.slice(
    "devmatch/resumes/".length
  );

  if (
    !filename.startsWith(String(id) + "-") ||
    !/^[a-z0-9-]+\.pdf$/i.test(filename)
  ) {
    return null;
  }

  return publicId;
}

// ========================================
// RECRUITER ACCESS PERMISSION
// ========================================

async function permitted(student, recruiter) {
  const projects = await Project.distinct("_id", {
    createdBy: recruiter,
  });

  return !!(
    await Application.exists({
      student,
      project: { $in: projects },
    })
  );
}

// ========================================
// UPLOAD PDF TO CLOUDINARY
// ========================================

function uploadToCloudinary(buffer, publicId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "raw",
        type: "authenticated",
        public_id: publicId,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.on("error", reject);
    stream.end(buffer);
  });
}

// ========================================
// DELETE CLOUDINARY RESUME
// ========================================

async function deleteCloudinaryResume(publicId) {
  await cloudinary.uploader.destroy(publicId, {
    resource_type: "raw",
    type: "authenticated",
    invalidate: true,
  });
}

// ========================================
// UPLOAD RESUME
// ========================================

async function uploadResume(req, res) {
  const file = req.file;

  // Validate PDF
  if (
    !file ||
    !file.buffer.subarray(0, 5).equals(
      Buffer.from("%PDF-")
    ) ||
    !file.buffer.subarray(-1024).includes(
      Buffer.from("%%EOF")
    )
  ) {
    return res.status(400).json({
      message: "Select a valid PDF resume, up to 5 MB.",
    });
  }

  const filename =
    req.user.id + "-" + randomUUID() + ".pdf";

  const publicId = "devmatch/resumes/" + filename;

  // Upload to Cloudinary
  const result = await uploadToCloudinary(
    file.buffer,
    publicId
  );

  // Store an identifier, not a public URL
  const resumeUrl = "cloudinary:" + result.public_id;

  const resumeFileName = path
    .basename(file.originalname)
    .slice(-150);

  let previous;

  try {
    previous = await User.findOneAndUpdate(
      {
        _id: req.user.id,
        role: "student",
      },
      {
        $set: {
          resumeUrl,
          resumeFileName,
        },
      },
      {
        returnDocument: "before",
      }
    ).select("resumeUrl");

  } catch (error) {
    // Delete newly uploaded file if database update fails
    await deleteCloudinaryResume(
      result.public_id
    ).catch(() => {});

    throw error;
  }

  if (!previous) {
    await deleteCloudinaryResume(
      result.public_id
    ).catch(() => {});

    return res.status(404).json({
      message: "Student not found.",
    });
  }

  // Delete previous Cloudinary resume
  const oldCloudinaryId = cloudinaryId(
    previous.resumeUrl,
    req.user.id
  );

  if (oldCloudinaryId) {
    await deleteCloudinaryResume(
      oldCloudinaryId
    ).catch(() => {
      console.warn("Old Cloudinary resume cleanup failed");
    });
  }

  // Delete previous local resume, if applicable
  if (!oldCloudinaryId) {
    const old = location(
      previous.resumeUrl,
      req.user.id
    );

    if (old) {
      await fs.unlink(old).catch((err) => {
        if (err.code !== "ENOENT") {
          console.warn(
            "Old resume cleanup failed",
            err.code
          );
        }
      });
    }
  }

  return res.json({
    success: true,
    message: "Resume uploaded.",
    resumeUrl,
    resumeFileName,
  });
}

// ========================================
// DOWNLOAD RESUME
// ========================================

async function downloadResume(req, res) {
  const id = req.params.id;

  // Preserve existing access permissions
  const allowed =
    req.user.id === id ||
    (
      req.user.role === "recruiter" &&
      (await permitted(id, req.user.id))
    );

  if (!allowed) {
    return res.status(403).json({
      message: "You do not have access to this resume.",
    });
  }

  const user = await User.findOne({
    _id: id,
    role: "student",
  }).select("resumeUrl");

  if (!user || !user.resumeUrl) {
    return res.status(404).json({
      message: "Resume unavailable.",
    });
  }

  res.set({
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "sandbox",
    "X-Content-Type-Options": "nosniff",
  });

  const publicId = cloudinaryId(
    user.resumeUrl,
    id
  );
   console.log("[Resume Debug]", {
  resumeUrl: user.resumeUrl,
  publicId: publicId,
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKeyConfigured: Boolean(process.env.CLOUDINARY_API_KEY),
  apiSecretConfigured: Boolean(process.env.CLOUDINARY_API_SECRET),
});
  // Download from Cloudinary
  if (publicId) {
    try {
      const signedUrl =
        cloudinary.utils.private_download_url(
          publicId,
          undefined,
          {
            resource_type: "raw",
            type: "authenticated",
            expires_at:
              Math.floor(Date.now() / 1000) + 60,
          }
        );

      const response = await fetch(signedUrl, {
        signal: AbortSignal.timeout(20000),
      });

     if (!response.ok) {
  console.error("[Cloudinary Download Failed]", {
    status: response.status,
    statusText: response.statusText,
    cloudinaryError: response.headers.get("x-cld-error"),
  });

  return res.status(404).json({
    message: "Resume unavailable.",
  });
}
      const buffer = Buffer.from(
        await response.arrayBuffer()
      );

      res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition":
          'attachment; filename="resume.pdf"',
      });

      return res.send(buffer);

   } catch (error) {
  console.error("[Cloudinary Connection Error]", {
    name: error.name,
    code: error.code,
  });

  return res.status(502).json({
    message: "Unable to download resume.",
  });
}
  }

  // Support older locally stored resumes
  const file = location(user.resumeUrl, id);

  if (!file) {
    return res.status(404).json({
      message: "Resume unavailable.",
    });
  }

  return res.download(file, "resume.pdf", (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({
        message: "Resume unavailable.",
      });
    }
  });
}

module.exports = {
  uploadResume,
  downloadResume,
  permitted,
};