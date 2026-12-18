const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server-core");
async function main() {
  const db = await MongoMemoryServer.create({ binary: { version: "7.0.14" } });
  const dir = fs.mkdtempSync(
    require("node:path").join(require("node:os").tmpdir(), "devmatch-test-"),
  );
  let server;
  try {
    process.env.JWT_SECRET = require("node:crypto")
      .randomBytes(48)
      .toString("hex");
    process.env.RESUME_DIR = dir;
    const mail = require("./services/mail"),
      out = [];
    mail.configured = () => true;
    mail.send = async (msg) => out.push(msg);
    require("./services/mailDomain").acceptsMail = async () => true;
    // Isolate the network while exercising the authenticated storage contract.
    const cloud = require("./config/cloudinary");
    const files = new Map();
    cloud.uploader.upload_stream = (options, done) => {
      assert.equal(options.type, "authenticated");
      assert.equal(options.resource_type, "raw");
      return new (require("node:stream").Writable)({
        write(bytes, _, next) {
          files.set(options.public_id, bytes);
          done(null, { public_id: options.public_id });
          next();
        },
      });
    };
    cloud.uploader.destroy = async id => files.delete(id);
    cloud.utils.private_download_url = (id, _, options) => {
      assert.equal(options.type, "authenticated");
      assert.equal(options.resource_type, "raw");
      return "data:application/pdf;base64," + files.get(id).toString("base64");
    };
    const app = require("./app")();
    await mongoose.connect(db.getUri());
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
    server = app.listen(0, "127.0.0.1");
    await require("events").once(server, "listening");
    let count = 0;
    async function call(method, path, status = 200, auth, data) {
      const headers = {};
      if (auth) headers.Authorization = "Bearer " + auth.token;
      if (data && !(data instanceof FormData)) {
        headers["Content-Type"] = "application/json";
        data = JSON.stringify(data);
      }
      const res = await fetch(
        "http://127.0.0.1:" + server.address().port + path,
        { method, headers, body: data },
      );
      const body = await res.text();
      assert.equal(
        res.status,
        status,
        path +
          " " +
          res.status +
          " " +
          (body.startsWith("{") ? JSON.parse(body).message : ""),
      );
      count++;
      return body.startsWith("{") ? JSON.parse(body) : body;
    }
    const get = (p, ...a) => call("GET", p, ...a),
      post = (p, ...a) => call("POST", p, ...a),
      patch = (p, ...a) => call("PATCH", p, ...a);
    const otp = () => out.at(-1).text.match(/\b\d{6}\b/)[0];
    async function account(name, role) {
      const email = name + "@example.com",
        input = { email, name, role, password: "Testing123!abcde" };
      await post("/api/auth/signup/code", 200, null, { email });
      await post("/api/auth/signup", 400, null, input);
      await post("/api/auth/signup", 400, null, { ...input, code: "000000" });
      assert.equal(await mongoose.model("User").countDocuments({ email }), 0);
      input.code = otp();
      await post("/api/auth/signup", 201, null, input);
      await post("/api/auth/signup", 400, null, input);
      return post("/api/auth/login", 200, null, input);
    }
    process.env.RENDER_GIT_COMMIT = "ab".repeat(20);
    assert.deepEqual(await get("/health"), { ready: true, revision: "ab".repeat(6) });
    process.env.RENDER_GIT_COMMIT = "invalid";
    assert.deepEqual(await get("/health"), { ready: true });
    delete process.env.RENDER_GIT_COMMIT;
    const User = mongoose.model("User");
    const legacy = { email: "legacy@example.com", password: "old123" };
    await User.create({ name: "Legacy", role: "student", email: legacy.email,
      password: await require("bcryptjs").hash(legacy.password, 10) });
    const oldLogin = await post("/api/auth/login", 200, null, legacy);
    await get("/api/users/profile", 200, oldLogin);
    await User.updateOne({ email: legacy.email }, { role: "recruiter" });
    await get("/api/users/profile", 401, oldLogin);
    await User.deleteOne({ email: legacy.email });
    await get("/api/users/profile", 401, oldLogin);
    for (const password of ["123456", "a".repeat(14), "é".repeat(37), "😀".repeat(8)]) {
      const rejected = await post("/api/auth/signup", 400, null, {
        name: "Boundary", email: "boundary@example.com", role: "student", password,
      });
      assert.match(rejected.message, /15 characters/);
    }
    const s = await account("student", "student"),
      r = await account("owner", "recruiter"),
      other = await account("another", "recruiter");
    const users = "/api/users/",
      profile = users + "profile",
      projects = "/api/projects",
      apps = "/api/applications/";
    await get(profile, 401, { token: "invalid" });
    await get(profile, 401, { token: require("jsonwebtoken").sign(
      { id: s.user.id, role: "student" }, process.env.JWT_SECRET, { expiresIn: -60 },
    ) });
    await patch(profile, 200, s, { skills: ["React"], availabilityHours: 20 });
    await patch(profile, 400, s, { availabilityHours: 300 });
    await patch(profile, 403, s, { recruiterProfile: {} });
    await patch(profile, 200, r, {
      recruiterProfile: { organization: "Example" },
    });
    const email = "changed@example.com";
    await patch(profile, 400, s, { email });
    await post("/api/auth/email-change/code", 200, s, { email });
    await patch(profile, 200, s, { email, code: otp() });
    assert.equal((await get(profile, 200, s)).user.email, email);
    // OAuth codes are bound to the browser verifier and may only be spent once.
    const crypto = require("node:crypto");
    const digest = value => crypto.createHash("sha256").update(value).digest("base64url");
    const code = crypto.randomBytes(32).toString("base64url");
    const verifier = crypto.randomBytes(32).toString("base64url");
    for (const provider of ["google", "github"]) {
      process.env[provider.toUpperCase() + "_CLIENT_ID"] = "local-test";
      process.env[provider.toUpperCase() + "_CLIENT_SECRET"] = "local-only";
      process.env.PUBLIC_API_URL = "https://api.example.org";
      const base = "http://127.0.0.1:" + server.address().port + "/api/auth/oauth/" + provider;
      const start = await fetch(base + "/start?role=student&challenge=" + digest(verifier), { redirect: "manual" });
      assert.equal(start.status, 302);
      const params = new URL(start.headers.get("location")).searchParams;
      assert.equal(params.get("code_challenge_method"), "S256");
      assert.ok(params.get("state"));
      const cookie = start.headers.get("set-cookie");
      for (const flag of ["HttpOnly", "Secure", "SameSite=Lax"]) assert.ok(cookie.includes(flag));
      const failed = await fetch(base + "/callback?state=mismatch&code=test", {
        redirect: "manual", headers: { Cookie: cookie.split(";")[0] },
      });
      assert.equal(failed.status, 302);
      assert.match(failed.headers.get("location"), /oauthError=failed/);
      count += 2;
    }
    const exchange = "/api/auth/oauth/exchange";
    await mongoose.model("OAuthLoginCode").create({
      _id: digest(code), user: s.user.id, browserChallenge: digest(verifier),
      expiresAt: new Date(Date.now() + 60000),
    });
    await post(exchange, 401, null, { code, verifier: "x".repeat(43) });
    const social = await post(exchange, 200, null, { code, verifier });
    await get(profile, 200, social);
    await post(exchange, 401, null, { code, verifier });
    await post("/api/auth/oauth/github/connect", 403, r, {});
    const resume = users + "resume",
      pdf = resume + "/" + s.user.id;
    const upload = (text) => {
      const data = new FormData();
      data.append(
        "resume",
        new Blob([text], { type: "application/pdf" }),
        "resume.pdf",
      );
      return data;
    };
    await post(resume, 400, s, upload("invalid"));
    const sample = "%PDF-1.4\n%%EOF";
    const file = await post(resume, 200, s, upload(sample));
    assert.match(file.resumeUrl, /^cloudinary:devmatch\/resumes\//);
    await post(resume, 413, s, upload("a".repeat(5 * 1024 * 1024 + 1)));
    await post(resume, 403, r, upload(sample));
    const publicStudent = (await get(users + "developers/" + s.user.id, 200, r))
      .developer;
    assert(
      !publicStudent.email &&
        !publicStudent.resumeUrl &&
        !publicStudent.password,
    );
    const list = await get(users + "developers?search=React", 200, r);
    assert.equal(list.developers.length, 1);
    assert(!list.developers[0].email);
    await get(users + "developers", 403, s);
    await get("/api/projects/invalid", 400);
    await get(pdf, 401);
    await get(pdf, 403, r);
    assert.equal(await get(pdf, 200, s), sample);
    const project = {
      title: "Test",
      description: "Sample",
      requiredSkills: ["React"],
    };
    await post(projects, 403, s, project);
    const id = (await post(projects, 201, r, project)).project._id,
      p = projects + "/" + id;
    await get(p + "/recruiter", 200, s);
    await call("PUT", p, 403, other, { title: "Other" });
    await call("PUT", p, 400, r, { createdBy: other.user.id });
    await call("PUT", p, 200, r, { status: "closed" });
    await post(apps + id, 400, s);
    await call("PUT", p, 200, r, { status: "open" });
    const aid = (await post(apps + id, 201, s)).application._id;
    await post(apps + id, 400, s);
    await get(pdf, 200, r);
    await get(pdf, 403, other);
    assert.equal(
      (await get(projects + "/my-projects", 200, r)).projects[0].applicantCount,
      1,
    );
    const recent = await get(projects + "/my-projects?recent=true", 200, r);
    assert.equal(recent.projects[0]._id, id);
    assert.equal(recent.projects[0].applicantCount, 1);
    assert.ok(!("description" in recent.projects[0]));
    assert.equal((await get(projects + "/my-projects?recent=true", 200, other)).count, 0);
    await get(projects + "/my-projects?recent=true", 403, s);
    const studentStats = (await get(projects + "/student/stats", 200, s)).stats;
    assert.equal(studentStats.applications, 1);
    assert.equal(studentStats.pending, 1);
    await get(apps + "project/" + id, 403, other);
    const applicants = await get(apps + "project/" + id, 200, r);
    const top = applicants.applications[0];
    assert.ok(Number.isFinite(top.compatibilityScore));
    assert.ok(top.compatibilityScore >= 0 && top.compatibilityScore <= 100);
    assert.ok(top.explanation.matchedSkills.includes("react"));
    await post(apps + "project/" + id + "/recalculate", 200, r);
    await get(apps + "my", 200, s);
    await get(apps + aid, 200, r);
    const msg = apps + aid + "/conversation/messages",
      status = apps + aid + "/status";
    await post(msg, 409, s, { text: "Hi" });
    await patch(status, 403, other, { status: "Accepted" });
    await patch(status, 200, r, { status: "Accepted" });
    await post(msg, 201, s, { text: "Hi" });
    await post(msg, 404, other, { text: "Hi" });
    await get(apps + "conversations", 200, r);
    assert.equal((await get(apps + "conversations/unread", 200, r)).unread, 1);
    assert.equal((await get(apps + "conversations/unread", 200, other)).unread, 0);
    await get(apps + "conversations/unread", 401);
    const decisions = (await get(apps + "my?decisions=true", 200, s)).applications;
    assert.equal(decisions.length, 1);
    assert.equal(decisions[0].status, "Accepted");
    assert.equal(decisions[0].project.title, project.title);
    assert.ok(!("description" in decisions[0].project));
    assert.ok(!("compatibilityBreakdown" in decisions[0]));
    await get(apps + "my?decisions=true", 403, r);
    const open = apps + aid + "/conversation/open";
    const thread = await post(open, 200, r);
    assert.equal(thread.messages[0].text, "Hi");
    assert.equal(thread.clearedUnread, true);
    assert.equal((await post(open, 200, r)).clearedUnread, false);
    assert.equal((await get(apps + "conversations/unread", 200, r)).unread, 0);
    await post(msg, 400, r, { text: " " });
    await post(msg, 201, r, { text: "Welcome" });
    assert.equal((await get(apps + "conversations/unread", 200, s)).unread, 1);
    const reply = await post(open, 200, s);
    assert.equal(reply.messages.at(-1).senderRole, "recruiter");
    assert.equal(reply.messages.at(-1).text, "Welcome");
    assert.equal(
      (await get(projects + "/recruiter/stats", 200, r)).stats.developersHired,
      1,
    );
    assert.equal(
      (await get(users + "developers/" + s.user.id, 200, r)).developer.email,
      email,
    );
    for (
      let i = 0;
      i < 50 && !out.some((m) => m.subject.includes("accepted"));
      i++
    )
      await new Promise((resolve) => setTimeout(resolve, 30));
    assert(out.some((m) => m.to === email && m.subject.includes("accepted")));
    await patch(status, 200, r, { status: "Rejected" });
    await post(msg, 409, s, { text: "Locked" });
    for (
      let i = 0;
      i < 50 && !out.some((m) => m.subject.includes("rejected"));
      i++
    )
      await new Promise((resolve) => setTimeout(resolve, 30));
    assert(out.some((m) => m.to === email && m.subject.includes("rejected")));
    await call("DELETE", p, 409, r);
    await call(
      "DELETE",
      projects + "/" + (await post(projects, 201, r, project)).project._id,
      200,
      r,
    );
    await post("/api/auth/forgot-password", 200, null, { email });
    const token = out
        .find((m) => m.subject.includes("Reset"))
        .text.match(/token=([\w-]+)/)[1],
      password = "NewTesting123!abcd";
    for (const invalid of ["short", "x".repeat(14), "é".repeat(37)]) {
      await post("/api/auth/reset-password", 400, null, { token, password: invalid });
    }
    await get(profile, 200, s);
    await post("/api/auth/reset-password", 200, null, { token, password });
    await post("/api/auth/reset-password", 400, null, { token, password });
    await get(profile, 401, s);
    await get(profile, 401, social);
    await post("/api/auth/login", 401, null, { email, password: "Testing123!abcde" });
    const fresh = await post("/api/auth/login", 200, null, { email, password });
    await get(profile, 200, fresh);
    const expired = crypto.randomBytes(32).toString("base64url");
    await User.updateOne({ email }, { passwordResetExpiresAt: new Date(Date.now() - 1000),
      passwordResetDigest: crypto.createHash("sha256").update(expired).digest("hex") });
    await post("/api/auth/reset-password", 400, null, { token: expired, password });
    await get(profile, 200, fresh);
    for (let i = 0; i < 6; i++)
      await post("/api/auth/signup/code", i === 5 ? 429 : 400, null, {
        email: "invalid",
      });
    console.log(count, "HTTP checks passed");
  } finally {
    server?.close();
    await mongoose.disconnect();
    await db.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
