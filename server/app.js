const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

function limit(max, minutes = 15) {
  return rateLimit({
    limit: max,
    windowMs: minutes * 60000,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many requests. Please wait before trying again." },
  });
}

function createApp() {
  const app = express();
  const origin = new URL(process.env.CLIENT_URL || "http://localhost:5173")
    .origin;
  if (process.env.TRUST_PROXY_HOPS) {
    const hops = Number(process.env.TRUST_PROXY_HOPS);
    if (!Number.isInteger(hops) || hops < 0)
      throw Error("Invalid proxy configuration");
    app.set("trust proxy", hops);
  }
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin, exposedHeaders: ["Retry-After"] }));
  app.get("/", (_, res) => res.send("DevMatch API is running..."));
  app.get("/health", (_, res) => {
    const ready = mongoose.connection.readyState === 1;
    const sha = process.env.RENDER_GIT_COMMIT;
    const revision = /^[a-f0-9]{40}$/i.test(sha || "") ? sha.slice(0, 12) : undefined;
    res.set("Cache-Control", "no-store").status(ready ? 200 : 503).json({ ready, revision });
  });
  app.use("/api", limit(600, 1));
  app.use(
    [
      "/api/auth/signup/code",
      "/api/auth/email-change/code",
      "/api/auth/forgot-password",
    ],
    limit(10),
  );
  app.use(
    [
      "/api/auth/login",
      "/api/auth/signup",
      "/api/auth/reset-password",
      "/api/auth/oauth",
    ],
    limit(60),
  );
  app.use("/api/users/projects/:id/verify", limit(15));
  app.use("/api/users/resume", limit(30));
  app.use(express.json({ limit: "512kb" }));
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (mongoose.connection.readyState !== 1) {
      res.set("Retry-After", "5");
      return res.status(503).json({ message: "The database is reconnecting. Please try again shortly." });
    }
    if (
      req.body !== undefined &&
      (!req.body || Array.isArray(req.body) || typeof req.body !== "object")
    ) {
      return res.status(400).json({ message: "Expected a JSON object." });
    }
    req.body ??= {};
    next();
  });
  for (const [prefix, file] of Object.entries({
    auth: "auth",
    projects: "project",
    applications: "application",
    users: "user",
  })) {
    const router = require("./routes/" + file + "Routes");
    for (const key of ["projectId", "id", "applicationId"]) {
      router.param(key, (req, res, next, value) => {
        if (!mongoose.isObjectIdOrHexString(value))
          return res.status(400).json({ message: "Invalid record ID." });
        next();
      });
    }
    app.use("/api/" + prefix, router);
  }
  app.use((req, res) => res.status(404).json({ message: "Route not found." }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.code === "LIMIT_FILE_SIZE" || err.status === 413)
      return res
        .status(413)
        .json({ message: "Upload exceeds the allowed size." });
    if (err.status === 415)
      return res.status(415).json({ message: "Unsupported content type." });
    if (err.name === "MulterError" || err.status === 400)
      return res
        .status(400)
        .json({ message: "Check the request or upload a PDF up to 5 MB." });
    console.error("Request failed", err.name, err.code);
    res.status(500).json({ message: "Request failed. Please try again." });
  });
  return app;
}
module.exports = createApp;
