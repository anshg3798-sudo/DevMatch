require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const createApp = require("./app");
const { startSelectionEmailWorker } = require("./services/selectionEmail");
async function main() {
  const {
    MONGO_URI,
    JWT_SECRET,
    CLIENT_URL,
    PUBLIC_API_URL,
    NODE_ENV,
    PORT = 5000,
  } = process.env;
  if (!MONGO_URI || !JWT_SECRET)
    throw Error("Set MONGO_URI and JWT_SECRET in server/.env.");
  if (
    NODE_ENV === "production" &&
    (JWT_SECRET.length < 32 ||
      !CLIENT_URL?.startsWith("https://") ||
      !PUBLIC_API_URL?.startsWith("https://"))
  ) {
    throw Error(
      "Production needs HTTPS client and API URLs plus a strong JWT secret of at least 32 characters.",
    );
  }
  const app = createApp();
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 12000 });
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init()),
  );
  const server = app.listen(PORT, "0.0.0.0", (error) => {
    if (error) {
      console.error("API startup failed", error.code);
      process.exit(1);
    }
    console.log("DevMatch API ready on port", PORT);
    startSelectionEmailWorker();
  });
  const shutdown = () =>
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}
main().catch((error) => {
  console.error(
    "Startup failed:",
    error.name === "Error" && !error.code ? error.message : error.name,
    error.code || "",
  );
  process.exit(1);
});
