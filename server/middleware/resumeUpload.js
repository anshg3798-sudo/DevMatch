const multer = require("multer");
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 },
  fileFilter(req, file, done) {
    const allowed =
      file.mimetype === "application/pdf" && /\.pdf$/i.test(file.originalname);
    done(
      allowed
        ? null
        : Object.assign(new Error("PDF required"), { status: 400 }),
      allowed,
    );
  },
});
