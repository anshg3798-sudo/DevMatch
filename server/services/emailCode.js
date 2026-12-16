const domain = require("./mailDomain");
const User = require("../models/User");
const mail = require("./mail");
const mongoose = require("mongoose");
const { randomInt, createHmac } = require("node:crypto");
const { normalizeEmail, isValidEmail } = require("../utils/email");

const Challenge = mongoose.model("EmailChallenge", new mongoose.Schema({
  _id: String, digest: String, sentAt: Date, attempts: Number,
  expiresAt: { type: Date, expires: 0 },
}));

function digest(email, scope, code) {
  return createHmac("sha256", process.env.JWT_SECRET)
    .update(JSON.stringify(["email-code", email, scope, code])).digest("hex");
}

async function sendCode(req, res) {
  const email = normalizeEmail(req.body?.email);
  if (!isValidEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });
  const unavailable = (reason) => {
    console.warn("[email verification]", reason);
    return res.status(503).json({ message: "Email verification is unavailable. Please contact the site owner.", reason });
  };
  if (!mail.configured() || !process.env.JWT_SECRET) return unavailable("MAIL_CONFIG_MISSING");
  try {
    if (!await domain.acceptsMail(email.split("@")[1])) {
      return res.status(400).json({ message: "This email domain cannot receive mail. Check the spelling after @." });
    }
  } catch {
    return res.status(503).json({ message: "We couldn't check this email domain right now. Please try again shortly." });
  }
  const message = "Check your email for a 6-digit verification code. It expires in 10 minutes. Don’t see it? Check your spam folder.";
  // Do not disclose account membership through the public signup response.
  if (await User.exists({ email })) {
    if (req.user) return res.status(409).json({ message: "This address is already in use. Choose another email." });
    return res.json({ message });
  }
  const scope = req.user ? "change:" + req.user.id : "signup";
  const code = String(randomInt(100000, 1000000));
  const hash = digest(email, scope, code);
  const now = Date.now();
  try {
    await Challenge.updateOne(
      { _id: email, sentAt: { $lte: new Date(now - 60000) } },
      { $set: { digest: hash, attempts: 0, sentAt: new Date(now), expiresAt: new Date(now + 600000) } },
      { upsert: true }
    );
  } catch (err) {
    if (err.code === 11000) return res.status(429).json({ message: "Wait one minute before requesting another code." });
    return unavailable("CODE_STORAGE_FAILED");
  }
  try {
    await mail.send({ to: email, subject: "Verify your DevMatch email",
        text: "Your code to " + (req.user ? "change your DevMatch email" : "create a DevMatch account") +
          " is " + code + ". It expires in 10 minutes. Do not share it. If you didn't request this, ignore this email."
    });
    return res.json({ message });
  } catch (err) {
    // Invalidate a failed delivery without removing a newer request.
    await Challenge.deleteOne({ _id: email, digest: hash }).catch(() => {});
    return unavailable(mail.reason(err));
  }
}

async function consume(email, scope, code) {
  if (typeof code !== "string" || !/^\d{6}$/.test(code) || !process.env.JWT_SECRET) return false;
  const filter = { _id: email, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } };
  const hash = digest(email, scope, code);
  const used = await Challenge.findOneAndDelete({ ...filter, digest: hash });
  if (used) return true;
  await Challenge.updateOne({ ...filter, digest: { $ne: hash } }, { $inc: { attempts: 1 } });
  return false;
}

module.exports = { sendCode, consume, invalid: "Enter a valid verification code or request a new one." };
