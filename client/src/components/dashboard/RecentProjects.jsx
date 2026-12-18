import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getMyProjects } from "../../services/projectService";
export default function RecentProjects() {
  const [projects, setProjects] = useState([]),
    [message, setMessage] = useState("Loading projects...");
  useEffect(() => {
    let active = true;
    getMyProjects({ recent: true })
      .then(({ projects }) => {
        if (active) {
          setProjects(projects.slice(0, 3));
          setMessage(
            projects.length ? "" : "You have no projects yet. Create a project to begin receiving applications.",
          );
        }
      })
      .catch(() => {
        if (active) setMessage("Could not load recent projects.");
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900 p-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Recent projects</h2>
        <Link className="text-indigo-300" to="/recruiter/projects">
          View all
        </Link>
      </div>
      {message && <p className="mt-4 text-zinc-400">{message}</p>}
      {projects.map((p) => (
        <Link
          key={p._id}
          to={"/recruiter/projects/" + p._id}
          className="mt-4 block border-t border-zinc-800 pt-4 hover:text-indigo-300"
        >
          {p.title}
          <span className="block text-sm text-zinc-400">
            {p.status === "closed" ? "Closed" : "Open"} - {p.applicantCount}{" "}
            applications
          </span>
        </Link>
      ))}
    </section>
  );
}
