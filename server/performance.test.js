const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Project = require("./models/Project");
const Application = require("./models/Application");
const { getStudentStats, getRecruiterStats } = require("./controllers/projectController");

function response() {
  return { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
}

test("student statistics exclude applied projects and preserve legacy pending applications", async (t) => {
  const project = new mongoose.Types.ObjectId();
  t.mock.method(Application, "find", (filter) => {
    assert.deepEqual(filter, { student: "student" });
    return { select: () => ({ lean: async () => [
      { project, status: "Accepted" }, { project, status: "Pending" }, { project },
    ] }) };
  });
  t.mock.method(Project, "countDocuments", async (filter) => {
    assert.deepEqual(filter, { status: { $ne: "closed" }, _id: { $nin: [project, project, project] } });
    return 4;
  });
  const res = response();
  await getStudentStats({ user: { id: "student" } }, res);
  assert.equal(res.code, 200);
  assert.deepEqual(res.body.stats, { projects: 4, applications: 3, accepted: 1, pending: 2 });
});

test("recruiter statistics return zero when there are no applications", async (t) => {
  t.mock.method(Project, "find", () => ({ select: () => ({ lean: async () => [] }) }));
  t.mock.method(Application, "aggregate", async (pipeline) => {
    assert.deepEqual(pipeline[0], { $match: { project: { $in: [] } } });
    return [];
  });
  const res = response();
  await getRecruiterStats({ user: { id: "recruiter" } }, res);
  assert.deepEqual(res.body.stats, { totalProjects: 0, activeProjects: 0, totalApplications: 0, developersHired: 0 });
});

test("API returns a retryable response immediately while the database is unavailable", async (t) => {
  const app = require("./app")();
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const res = await fetch("http://127.0.0.1:" + server.address().port + "/api/projects");
  assert.equal(res.status, 503);
  assert.equal(res.headers.get("Retry-After"), "5");
  assert.equal(res.headers.get("Cache-Control"), "no-store");
});
