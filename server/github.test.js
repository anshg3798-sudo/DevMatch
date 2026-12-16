const test = require("node:test");
const assert = require("node:assert/strict");
const axios = require("axios");
const { fingerprint, inspectFiles } = require("./utils/githubContributions");
const User = require("./models/User");
const original = axios.create;
let fixture;
axios.create = () => ({
  interceptors: { request: { use() {} } },
  get: async (path, options) => fixture(path, options),
});
const { verifyGithubProject } = require("./utils/githubVerification");
axios.create = original;
const { verifyProject } = require("./controllers/userController");

const claim = {
  githubUrl: "https://github.com/org/site",
  projectName: "Site",
  projectDescription: "Student project platform",
  technologies: ["JavaScript"],
  candidateId: "7",
};
const source = {
  filename: "src/index.js",
  patch: "@@ -0,0 +1,3 @@\n+import React from 'react'\n+const count = 1;\n+export default count;",
};
const docs = { filename: "README.md", patch: "+hello" };
const commit = (sha, files = [source], extra = {}) => ({
  sha,
  files,
  parents: [{}],
  author: { id: 7 },
  commit: {
    message: "Change " + sha,
    author: { date: "2026-01-0" + sha + "T12:00:00Z" },
    verification: { verified: sha === "1" },
  },
  ...extra,
});
const pr = {
  number: 1,
  title: "Edit",
  user: { id: 7 },
  pull_request: { merged_at: "2026-01-01T00:00:00Z" },
};
function setup({
  history = [],
  prs = [],
  owner = 9,
  fork = false,
  ahead = [],
  prFiles = [],
  fail = "",
  privateRepo = false,
} = {}) {
  fixture = async (path, options) => {
    if (path === fail) throw Object.assign(Error(), { response: { status: 429 } });
    let data;
    if (path === "/repos/org/site")
      data = {
        id: 101,
        name: "site",
        full_name: "org/site",
        owner: { id: owner },
        fork,
        parent: fork ? { full_name: "up/site", default_branch: "master" } : null,
        private: privateRepo,
        default_branch: "main",
      };
    else if (path.endsWith("/commits/main")) data = { sha: "head" };
    else if (path.endsWith("/commits/master")) data = { sha: "base" };
    else if (path.endsWith("/compare/base...head"))
      data = { commits: ahead.map((sha) => ({ sha })), total_commits: ahead.length };
    else if (path.endsWith("/readme"))
      data = { content: Buffer.from("Student project platform").toString("base64") };
    else if (path.endsWith("/topics")) data = { names: [] };
    else if (path.includes("/git/trees/head"))
      data = { tree: [{ type: "blob", path: "src/index.js", sha: "code" }] };
    else if (path.endsWith("/languages")) data = { JavaScript: 100 };
    else if (path === "/user/7") data = { id: 7, login: "student" };
    else if (path.endsWith("/commits")) {
      assert.equal(options.params.sha, "head");
      data = history;
    } else if (path === "/search/issues") data = { items: prs };
    else if (path.endsWith("/pulls/1/files")) data = prFiles;
    else if (path.includes("/commits/")) data = history.find((c) => path.endsWith("/" + c.sha));
    else throw Error("Unexpected path");
    return { data };
  };
}
async function report(params) {
  setup(params);
  const result = await verifyGithubProject(claim);
  assert.equal(result.status, "Checked");
  assert.ok(!result.authenticity);
  return result.contributionEvidence;
}
test("unlinked account receives no credit", async () => {
  assert.equal((await verifyGithubProject({ ...claim, candidateId: undefined })).status, "Not Verified");
});
test("reject unrelated URLs", async () => {
  assert.equal(
    (await verifyGithubProject({ ...claim, githubUrl: "https://example.org/user/site" })).status,
    "Failed",
  );
});
test("unrelated URL with no matching user activity", async () => {
  const r = await report({ history: [commit("1", [source], { author: { id: 8 } })] });
  assert.equal(r.level, "No contribution found");
});
test("owning a repository is not a contribution", async () => {
  const r = await report({ owner: 7 });
  assert.equal(r.owner, true);
  assert.equal(r.sourceCommits, 0);
});
test("initial upload is visible but not proof of original authorship", async () => {
  assert.equal(
    (await report({ history: [commit("1", [source], { parents: [] })] })).level,
    "Initial upload only",
  );
});
for (const owner of [7, 9])
  test("documentation only for owner " + owner, async () => {
    const r = await report({ owner, history: [commit("1", [docs])] });
    assert.equal(r.level, "No source edits identified");
    assert.equal(r.sourceFiles, 0);
  });
test("merged documentation PR is not implementation", async () => {
  assert.equal((await report({ prs: [pr], prFiles: [docs] })).sourceCommits, 0);
});
test("PR author is not credited with other people's edits", async () => {
  const r = await report({ prs: [pr], prFiles: [source] });
  assert.equal(r.level, "Merged pull request");
  assert.deepEqual(r.technologies, []);
});
test("fork excludes inherited work and includes new commits", async () => {
  const history = [commit("1"), commit("2")];
  const r = await report({ fork: true, history, ahead: ["2"] });
  assert.equal(r.sourceCommits, 1);
  assert.equal(r.commits[0].label, "Change 2");
  assert.equal((await report({ fork: true, history })).level, "No contribution found");
});
test("fork with only a README PR gets no code credit", async () => {
  const r = await report({ fork: true, owner: 7, prs: [pr], prFiles: [docs] });
  assert.equal(r.sourceCommits, 0);
});
test("multiple files, signed commit and candidate technology evidence", async () => {
  const r = await report({
    history: [commit("1"), commit("2"), commit("3", [{ ...source, filename: "ui/view.js" }])],
  });
  assert.equal(r.level, "Multiple code contributions");
  assert.equal(r.sourceFiles, 2);
  assert.equal(r.signedCommits, 1);
  assert.deepEqual(r.technologies, ["JavaScript", "React"]);
});
test("small edits stay distinct from sustained changes", async () => {
  assert.equal(
    (await report({ history: [commit("1", [{ ...source, patch: "+return true;" }])] })).level,
    "Small code change",
  );
});
test("ignore generated files, dependencies, comments and formatting", () => {
  const list = ["node_modules/a.js", "vendor/a.js", "dist/a.js", "main.min.js", "package-lock.json"].map(
    (filename) => ({ ...source, filename }),
  );
  assert.deepEqual(
    inspectFiles([...list, { filename: "main.js", patch: "+// note\n+  \n+}" }]).paths,
    [],
  );
});
test("a merge commit cannot be claimed as individual code", async () => {
  assert.equal(
    (await report({ history: [commit("1", [source], { parents: [{}, {}] })] })).sourceCommits,
    0,
  );
});
test("incomplete and private checks do not overwrite a saved result", async () => {
  for (const params of [
    { privateRepo: true },
    { fail: "/repos/org/site/commits" },
    { fail: "/repos/org/site/commits/1", history: [commit("1")] },
  ]) {
    setup(params);
    assert.equal((await verifyGithubProject(claim)).status, "Unable to Verify");
  }
});
test("source comparison ignores folders and README but notices changed content", () => {
  const blob = (path, sha) => ({ path, sha, type: "blob" });
  const a = fingerprint([blob("src/main.js", "one"), blob("README.md", "old")]);
  assert.equal(a, fingerprint([blob("main.js", "one")]));
  assert.notEqual(a, fingerprint([blob("main.js", "two")]));
});
test("only a linked account may be selected and shared source is flagged", async (t) => {
  setup({ history: [commit("1")] });
  const user = new User({
    name: "Test",
    email: "demo@example.org",
    role: "student",
    githubIdentity: ["github:6", "github:7"],
    projects: [
      {
        name: "Site",
        description: "Student project platform",
        githubUrl: claim.githubUrl,
        technologies: claim.technologies,
      },
    ],
  });
  t.mock.method(User, "findById", () => ({ select: async () => user }));
  t.mock.method(User, "exists", async (q) => {
    assert.equal(q.projects.$elemMatch["verification.contributionEvidence.repositoryId"].$ne, "101");
    return { _id: "another" };
  });
  t.mock.method(User, "updateOne", async () => ({ matchedCount: 1 }));
  const res = {
    status(n) {
      this.code = n;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
  const req = {
    user: { id: user.id },
    params: { projectId: user.projects[0].id },
    body: { githubAccountId: "42" },
  };
  await verifyProject(req, res);
  assert.equal(res.code, 400);
  req.body.githubAccountId = "7";
  await verifyProject(req, res);
  assert.equal(res.code, 200);
  const v = res.body.verification;
  assert.equal(v.contributionEvidence.accountId, "7");
  assert.equal(v.contributionEvidence.sharedSource, true);
  user.projects[0].verification = v;
  await user.validate();
});
