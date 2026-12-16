const date = (value) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function noteFor(report) {
  if (report.sharedSource)
    return "Another repository checked on DevMatch had the same source files. They may share a template or history.";
  if (report.level === "Initial upload only")
    return "The account uploaded source files in the first commit. The earlier development history is unknown.";
  if (report.level === "Merged pull request")
    return "The account opened a merged pull request. Its changes may include work by other people.";
  if (report.level === "No source edits identified")
    return "The activity below did not show changes to supported source files.";
  if (report.level === "No contribution found")
    return "No matching commits or merged pull requests appeared in this check.";
  if (report.level === "Small code change")
    return "Only small changes were visible in the sampled commits.";
}

export default function GitHubReport({ project, editing = false }) {
  const check = project.verification;
  const report = check?.contributionEvidence;
  if (report?.version !== 2 || check.status !== "Checked") {
    if (!project.githubUrl) return null;
    const outdated = check?.verifiedAt || check?.status === "Verified";
    return (
      <p className="mt-4 text-sm text-zinc-400">
        {outdated
          ? "This project needs a new contribution check."
          : "Contributions have not been checked."}
      </p>
    );
  }
  const examples = [...report.commits, ...report.pullRequests];
  const link = "https://github.com/" + report.repository;
  const languages = report.technologies.join(", ");
  const note = noteFor(report);
  return (
    <section className="mt-5 min-w-0 space-y-3 border-t border-zinc-800 pt-5 text-sm text-zinc-300 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold text-white">
          {report.sharedSource ? "Review shared source" : report.level}
        </h4>
        <span className="text-xs text-zinc-400">Checked {date(check.verifiedAt)}</span>
      </div>
      <p>
        <a
          href={"https://github.com/" + report.login}
          target="_blank"
          rel="noreferrer"
          className="text-indigo-300 hover:underline"
        >
          @{report.login}
        </a>
        {report.owner ? " · Repository owner · " : " · Connected account · "}
        <a
          href={link + "/tree/" + report.checkedSha}
          target="_blank"
          rel="noreferrer"
          className="text-indigo-300 hover:underline"
        >
          {report.repository}
        </a>
      </p>
      {report.fork && (
        <p>Fork of {report.parent}. Commit counts exclude history shared with the parent.</p>
      )}
      {report.template && <p>Created from {report.template}.</p>}
      {note && <p className="text-amber-200">{note}</p>}
      {report.sharedSource && <p>{report.level}</p>}
      {report.sourceCommits > 0 && (
        <div className="space-y-1">
          <p>
            {report.sourceCommits} source {report.sourceCommits === 1 ? "commit" : "commits"} across{" "}
            {report.sourceFiles} {report.sourceFiles === 1 ? "file" : "files"} in this sample.
          </p>
          {languages && (
            <p>
              <span className="text-zinc-400">Seen in those edits </span>
              {languages}
            </p>
          )}
        </div>
      )}
      {(report.sampled || report.incomplete) && (
        <p className="text-amber-200">
          {report.incomplete
            ? "Some changes could not be inspected."
            : "Only part of the history was reviewed."}
        </p>
      )}
      <details className="border-t border-zinc-800 pt-3">
        <summary className="cursor-pointer font-medium text-indigo-300">
          Review changes and project details
        </summary>
        {examples.length > 0 && (
          <ul className="mt-2 divide-y divide-zinc-800">
            {examples.map((item) => (
              <li key={item.url} className="space-y-1 py-3">
                <div className="text-xs text-zinc-400">
                  {item.pr ? "Merged pull request" : item.initial ? "Initial commit" : "Commit"}
                  {item.date && " · " + date(item.date)}
                  {item.signed && " · GitHub verified the signature"}
                </div>
                <a
                  className="block text-indigo-300 hover:underline"
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {item.label}
                </a>
                <p className="text-xs text-zinc-400">{item.files.join(", ")}</p>
                {item.added + item.removed > 0 && (
                  <p className="text-xs text-zinc-400">
                    Source lines reviewed +{item.added} / −{item.removed}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 space-y-2 rounded-lg bg-zinc-900 p-4">
          <p className="font-medium text-white">Repository match · {check.projectEvidence.score}%</p>
          <p>
            Compares the description, technologies and file structure. This measures project fit only.
          </p>
          {check.matchedTechnologies?.length > 0 && (
            <p>Detected in the repository · {check.matchedTechnologies.join(", ")}</p>
          )}
          {check.missingTechnologies?.length > 0 && (
            <p>Not detected · {check.missingTechnologies.join(", ")}</p>
          )}
          {check.projectEvidence.partial && <p>Only a sample of dependency files was checked.</p>}
          <p className="text-xs leading-5 text-zinc-400">
            GitHub links activity to an account. It cannot establish who wrote every line. Counts cover
            selected changes on the default branch. Pull requests are listed separately.
          </p>
        </div>
      </details>
      {editing && <p className="text-xs text-zinc-400">Run the check again after pushing new work.</p>}
    </section>
  );
}
