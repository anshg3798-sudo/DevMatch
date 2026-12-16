const { createHash } = require("node:crypto");

// Keep the report bounded. These counts describe the inspected sample only.
const languages = {
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  ts: "TypeScript",
  tsx: "TypeScript",
  py: "Python",
  java: "Java",
  go: "Go",
  cpp: "C++",
  cc: "C++",
  c: "C",
  h: "C",
  cs: "C#",
  rb: "Ruby",
  php: "PHP",
  rs: "Rust",
  kt: "Kotlin",
  swift: "Swift",
  dart: "Dart",
  vue: "Vue",
  svelte: "Svelte",
  html: "HTML",
  css: "CSS",
  scss: "SCSS",
  sql: "SQL",
  ipynb: "Jupyter Notebook",
  scala: "Scala",
  sh: "Shell",
  lua: "Lua",
  r: "R",
  ex: "Elixir",
  zig: "Zig",
};
const excluded =
  /(^|\/)(node_modules|vendor|dist|build|coverage|out|generated|__generated__|target|\.next|\.venv|venv|third.party|\.git)(\/|$)|\.(min|bundle|generated|g|pb|lock|d)\.|(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/i;
function language(path) {
  if (!path || excluded.test(path)) return null;
  const ext = path.split(".").pop().toLowerCase();
  return Object.hasOwn(languages, ext) ? languages[ext] : null;
}

// Compare exact source contents, independent of folder names and README edits.
// A match can be a legitimate shared template. Never label it plagiarism.
function fingerprint(tree) {
  const hashes = tree
    .filter((f) => f.type === "blob" && language(f.path) && f.sha)
    .map((f) => f.sha)
    .sort();
  return hashes.length ? createHash("sha256").update(hashes.join("\n")).digest("hex") : null;
}

function inspectFiles(files) {
  const paths = [],
    tech = new Set();
  let added = 0,
    removed = 0,
    unknown = false;
  for (const file of files) {
    const lang = language(file.filename);
    if (!lang) continue;
    const patch = file.patch;
    if (!patch) {
      if (file.status !== "renamed" || file.changes) unknown = true;
      continue;
    }
    const edits = patch
      .split("\n")
      .filter(
        (line) =>
          /^[+-]/.test(line) &&
          !/^(?:\s*$|\s*(?:\/\/|\/\*|\*|<!--)|\s*[{};,]+\s*$)/.test(line.slice(1)) &&
          !(["Python", "Ruby", "Shell", "R"].includes(lang) && /^\s*#/.test(line.slice(1))),
      );
    if (!edits.length) continue;
    paths.push(file.filename);
    tech.add(lang);
    for (const line of edits) {
      if (line.startsWith("+")) added++;
      else removed++;
      for (const match of line.matchAll(
        /(?:from\s+|import\s+|require\(\s*)["'](react|express|mongoose|mongodb|next|vue)(?:\/[^"']*)?["']/gi,
      )) {
        tech.add(
          {
            react: "React",
            express: "Express",
            mongoose: "Mongoose",
            mongodb: "MongoDB",
            next: "Next.js",
            vue: "Vue",
          }[match[1].toLowerCase()],
        );
      }
    }
  }
  return { paths, added, removed, technologies: [...tech], unknown };
}

async function contributions(api, repo, sha, accountId) {
  const base = "/repos/" + repo.full_name;
  const { data: account } = await api.get("/user/" + accountId);
  if (String(account.id) !== accountId || !account.login) throw Error("GitHub identity unavailable");
  const owner = String(repo.owner.id) === accountId;
  const evidence = {
    version: 2,
    connected: true,
    accountId,
    login: account.login,
    checkedSha: sha,
    repository: repo.full_name,
    repositoryId: String(repo.id),
    owner,
    fork: Boolean(repo.fork),
    parent: repo.parent?.full_name,
    template: repo.template_repository?.full_name,
    commits: [],
    pullRequests: [],
    incomplete: false,
    sampled: false,
  };
  let allowed;
  if (repo.fork) {
    // Only consider commits ahead of the upstream default branch.
    if (!repo.parent?.full_name || !repo.parent.default_branch) throw Error("Fork parent unavailable");
    const parent = "/repos/" + repo.parent.full_name;
    const { data: upstream } = await api.get(
      parent + "/commits/" + encodeURIComponent(repo.parent.default_branch),
    );
    const { data: comparison } = await api.get(base + "/compare/" + upstream.sha + "..." + sha);
    allowed = new Set(comparison.commits.map((c) => c.sha));
    evidence.sampled = comparison.total_commits > allowed.size;
    evidence.upstreamSha = upstream.sha;
  }

  const [history, search] = await Promise.allSettled([
    api.get(base + "/commits", { params: { sha, author: account.login, per_page: 100 } }),
    api.get("/search/issues", {
      params: {
        q: "repo:" + repo.full_name + " is:pr is:merged author:" + account.login,
        sort: "updated",
        order: "desc",
        per_page: 5,
      },
    }),
  ]);
  if (history.status === "rejected") throw history.reason;
  const eligible = history.value.data.filter(
    (c) =>
      String(c.author?.id) === accountId && c.parents?.length <= 1 && (!allowed || allowed.has(c.sha)),
  );
  const prs = (search.value?.data.items || []).filter(
    (pr) => String(pr.user?.id) === accountId && pr.pull_request?.merged_at,
  );
  evidence.incomplete = search.status === "rejected" || Boolean(search.value?.data.incomplete_results);
  evidence.sampled ||=
    history.value.data.length >= 100 ||
    eligible.length > 8 ||
    (search.value?.data.total_count || prs.length) > 3;
  const samples = eligible.slice(0, 8);
  // Include the root when it falls outside the recent sample but is visible.
  const root = eligible.find((c) => !c.parents.length);
  if (root && !samples.includes(root)) samples[samples.length - 1] = root;

  const web = "https://github.com/" + repo.full_name;
  const work = samples
    .map((c) => ({
      path: base + "/commits/" + c.sha,
      url: web + "/commit/" + c.sha,
      initial: !c.parents.length,
      signed: c.commit.verification?.verified === true,
      date: c.commit.author?.date,
      label: c.commit.message.split("\n")[0].slice(0, 120) || c.sha.slice(0, 8),
    }))
    .concat(
      prs.slice(0, 3).map((pr) => ({
        path: base + "/pulls/" + pr.number + "/files",
        url: web + "/pull/" + pr.number,
        pr: true,
        date: pr.pull_request.merged_at,
        label: ("#" + pr.number + " " + pr.title).slice(0, 120),
      })),
    );
  const files = new Set(),
    tech = new Set();
  for (let i = 0; i < work.length; i += 3) {
    const batch = work.slice(i, i + 3);
    const results = await Promise.allSettled(
      batch.map((item) => api.get(item.path, { params: { per_page: 100 } })),
    );
    for (const [index, result] of results.entries()) {
      if (result.status === "rejected") {
        evidence.incomplete = true;
        continue;
      }
      const item = { ...batch[index] };
      delete item.path;
      const data = result.value.data;
      const list = item.pr ? data : data.files;
      if (!Array.isArray(list)) {
        evidence.incomplete = true;
        continue;
      }
      const review = inspectFiles(list);
      evidence.incomplete ||= review.unknown;
      evidence.sampled ||= list.length >= 100;
      // PR authors can submit other people's commits. Don't credit those lines twice.
      if (!item.pr) {
        review.paths.forEach((p) => files.add(p));
        review.technologies.forEach((t) => tech.add(t));
      }
      const example = {
        ...item,
        added: review.added,
        removed: review.removed,
        files: (review.paths.length ? review.paths : list.map((f) => f.filename)).slice(0, 4),
      };
      (item.pr ? evidence.pullRequests : evidence.commits).push(example);
    }
  }
  evidence.sourceFiles = files.size;
  evidence.technologies = [...tech].sort();
  const changes = evidence.commits.filter((c) => c.added + c.removed > 0);
  const followups = changes.filter((c) => !c.initial);
  evidence.sourceCommits = changes.length;
  evidence.signedCommits = changes.filter((c) => c.signed).length;
  evidence.added = changes.reduce((n, c) => n + c.added, 0);
  evidence.removed = changes.reduce((n, c) => n + c.removed, 0);
  const days = new Set(followups.map((c) => c.date?.slice(0, 10)).filter(Boolean));
  const prCode = evidence.pullRequests.some((p) => p.added + p.removed);
  if (evidence.incomplete && !changes.length && !prCode) throw Error("Contribution details incomplete");
  // These are observations about the sampled history, not authorship probabilities.
  if (
    followups.length >= 3 &&
    files.size >= 2 &&
    days.size >= 2 &&
    followups.filter((c) => c.added + c.removed >= 3).length >= 2
  ) {
    evidence.level = "Multiple code contributions";
  } else if (followups.some((c) => c.added + c.removed >= 3)) evidence.level = "Code changes found";
  else if (followups.length) evidence.level = "Small code change";
  else if (changes.length) evidence.level = "Initial upload only";
  else if (prCode) evidence.level = "Merged pull request";
  else if (work.length) evidence.level = "No source edits identified";
  else evidence.level = evidence.sampled ? "Review needed" : "No contribution found";
  return evidence;
}
module.exports = { contributions, fingerprint, language, excluded, inspectFiles };
