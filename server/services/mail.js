const nodemailer = require("nodemailer");
const { isValidEmail, normalizeEmail } = require("../utils/email");

// ==============================
// Brevo Configuration
// ==============================

function brevoCredentials() {
  return {
    apiKey: (process.env.BREVO_API_KEY || "").trim(),

    email: normalizeEmail(
      process.env.BREVO_SENDER_EMAIL
    ),

    name:
      (process.env.BREVO_SENDER_NAME || "").trim() ||
      "DevMatch",
  };
}

function brevoConfigured() {
  const { apiKey, email } = brevoCredentials();

  return Boolean(apiKey) && isValidEmail(email);
}

// ==============================
// Gmail Configuration
// ==============================

function credentials() {
  return {
    user: normalizeEmail(process.env.GMAIL_USER),

    pass: (process.env.GMAIL_APP_PASSWORD || "")
      .replace(/\s/g, ""),
  };
}

function gmailConfigured() {
  const { user, pass } = credentials();

  return isValidEmail(user) && pass.length === 16;
}

function configured() {
  return (
    brevoConfigured() ||
    (
      process.env.NODE_ENV !== "production" &&
      gmailConfigured()
    )
  );
}

// ==============================
// Gmail Transport
// ==============================

function transport() {
  if (!gmailConfigured()) {
    throw Object.assign(
      new Error("Missing Gmail settings"),
      { code: "MAIL_CONFIG_MISSING" }
    );
  }

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: credentials(),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}

// ==============================
// Send Email Using Brevo
// ==============================

async function sendWithBrevo({
  to,
  subject,
  text,
  messageId,
}) {
  const { apiKey, email, name } = brevoCredentials();

  const payload = {
    sender: {
      name,
      email,
    },

    to: [
      {
        email: to,
      },
    ],

    subject,
    textContent: text,
  };

  if (messageId) {
    payload.headers = {
      "X-DevMatch-Message-ID": messageId,
    };
  }

  let response;

  try {
    response = await fetch(
      "https://api.brevo.com/v3/smtp/email",
      {
        method: "POST",

        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "api-key": apiKey,
        },

        body: JSON.stringify(payload),

        signal: AbortSignal.timeout(15000),
      }
    );
  } catch {
    throw Object.assign(
      new Error("Brevo connection failed"),
      { code: "BREVO_CONNECTION_FAILED" }
    );
  }

  if (!response.ok) {
    console.error(
      "[Brevo] Email delivery failed:",
      response.status
    );

    throw Object.assign(
      new Error("Brevo email delivery failed"),
      {
        code:
          response.status === 401 ||
          response.status === 403
            ? "BREVO_AUTH_FAILED"
            : "BREVO_DELIVERY_FAILED",
      }
    );
  }

  return response.json();
}

// ==============================
// Central Email Function
// ==============================

async function send({
  to,
  subject,
  text,
  messageId,
}) {
  if (!isValidEmail(to)) {
    throw new Error("Invalid recipient");
  }

  if (brevoConfigured()) {
    return sendWithBrevo({
      to,
      subject,
      text,
      messageId,
    });
  }

  if (process.env.NODE_ENV === "production") {
    throw Object.assign(
      new Error("Missing Brevo settings"),
      { code: "MAIL_CONFIG_MISSING" }
    );
  }

  return transport().sendMail({
    from: {
      name: "DevMatch",
      address: credentials().user,
    },

    to: {
      address: to,
    },

    subject,
    text,
    messageId,
  });
}

// ==============================
// Error Handling
// ==============================

function reason(error) {
  if (
    [
      "BREVO_AUTH_FAILED",
      "BREVO_CONNECTION_FAILED",
      "BREVO_DELIVERY_FAILED",
      "MAIL_CONFIG_MISSING",
    ].includes(error.code)
  ) {
    return error.code;
  }

  if (
    error.code === "EAUTH" ||
    error.responseCode === 535
  ) {
    return "GMAIL_AUTH_FAILED";
  }

  if (
    [
      "ETIMEDOUT",
      "ECONNECTION",
      "EDNS",
      "ESOCKET",
    ].includes(error.code)
  ) {
    return "GMAIL_CONNECTION_FAILED";
  }

  return "MAIL_DELIVERY_FAILED";
}

// ==============================
// Configuration Verification
// ==============================

async function verify() {
  if (brevoConfigured()) {
    // Checks local configuration only.
    // Actual delivery is verified by sending an email.
    return true;
  }

  if (process.env.NODE_ENV === "production") {
    throw Object.assign(
      new Error("Missing Brevo settings"),
      { code: "MAIL_CONFIG_MISSING" }
    );
  }

  return transport().verify();
}

module.exports = {
  configured,
  send,
  reason,
  verify,
};