const nodemailer = require("nodemailer");
const { isValidEmail, normalizeEmail } = require("../utils/email");

function credentials() {
  return {
    user: normalizeEmail(process.env.GMAIL_USER),
    pass: (process.env.GMAIL_APP_PASSWORD || "").replace(/\s/g, ""),
  };
}

function configured() {
  const { user, pass } = credentials();
  return isValidEmail(user) && pass.length === 16;
}

function transport() {
  if (!configured()) throw Object.assign(new Error("Missing Gmail settings"), { code: "MAIL_CONFIG_MISSING" });
  return nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true,
    auth: credentials(),
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    disableFileAccess: true, disableUrlAccess: true,
  });
}

function reason(error) {
  if (error.code === "EAUTH" || error.responseCode === 535) return "GMAIL_AUTH_FAILED";
  if (error.code === "MAIL_CONFIG_MISSING") return error.code;
  if (["ETIMEDOUT","ECONNECTION","EDNS","ESOCKET"].includes(error.code)) return "GMAIL_CONNECTION_FAILED";
  return "GMAIL_DELIVERY_FAILED";
}

async function send({ to, subject, text, messageId }) {
  if (!isValidEmail(to)) throw new Error("Invalid recipient");
  return transport().sendMail({
    from: { name: "DevMatch", address: credentials().user },
    to: { address: to }, subject, text, messageId,
  });
}

module.exports = { configured, send, reason, verify: async () => transport().verify() };

