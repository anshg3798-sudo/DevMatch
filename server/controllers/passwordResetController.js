const mail = require("../services/mail");
const { createHash, randomBytes } = require("node:crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { normalizeEmail, isValidEmail } = require("../utils/email");

const digest = (token) => createHash("sha256").update(token).digest("hex");
const sentMessage = "If an account exists for that email, you’ll receive a password reset link shortly.";
const invalidMessage = "This reset link is invalid or has expired. Request a new one.";

async function requestReset(req, res) {
  res.set("Cache-Control", "no-store");
  const email = normalizeEmail(req.body?.email);
  if (!isValidEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });

  if (!mail.configured()) {
    return res.status(503).json({ message: "Password reset email is unavailable. Please try again later." });
  }

  const now = Date.now();
  const token = randomBytes(32).toString("base64url");
  const tokenDigest = digest(token);
  const url = new URL("/reset-password", process.env.CLIENT_URL || "http://localhost:5173");
  url.hash = new URLSearchParams({ token }).toString();
  const user = await User.findOneAndUpdate(
    {
      email,
      $or: [
        { passwordResetRequestedAt: { $exists: false } },
        { passwordResetRequestedAt: { $lte: new Date(now - 60_000) } },
      ],
    },
    { $set: {
      passwordResetRequestedAt: new Date(now),
      passwordResetDigest: tokenDigest,
      passwordResetExpiresAt: new Date(now + 30 * 60_000),
    } },
  );

  if (user) {
    try {
      await mail.send({
          to: user.email,
          subject: "Reset your DevMatch password",
          text: `Set a new password for your DevMatch account using this link:\n\n${url.href}\n\nThis link expires in 30 minutes. If you didn't request a password reset, you can ignore this email.`,
      });
    } catch (error) {
      console.warn("Password reset email failed:", mail.reason(error));
    }
  }
  return res.json({ message: sentMessage });
}

async function resetPassword(req, res) {
  res.set("Cache-Control", "no-store");
  const { token, password } = req.body || {};
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return res.status(400).json({ message: invalidMessage });
  }
 if (
  typeof password !== "string" ||
  Array.from(password.trim()).length < 15 ||
  Buffer.byteLength(password, "utf8") > 72
) {
  return res.status(400).json({
    message: "Use at least 15 characters and no more than 72 bytes."
  });
}

  const filter = { passwordResetDigest: digest(token), passwordResetExpiresAt: { $gt: new Date() } };
  if (!await User.exists(filter)) return res.status(400).json({ message: invalidMessage });

  const passwordHash = await bcrypt.hash(password, 10);
  filter.passwordResetExpiresAt.$gt = new Date();
  const result = await User.updateOne(filter, {
    $set: { password: passwordHash, passwordVersion: randomBytes(16).toString("hex") },
    $unset: { passwordResetDigest: "", passwordResetExpiresAt: "", passwordResetRequestedAt: "" },
  });
  if (!result.modifiedCount) return res.status(400).json({ message: invalidMessage });
  return res.json({ message: "Password updated. Sign in with your new password." });
}

module.exports = { requestReset, resetPassword };
