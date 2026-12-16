import { BadgeCheck, ExternalLink } from "lucide-react";

export default function RecruiterCard({ profile }) {
  const { name, title, organization, about, linkedin, emailVerified, memberSince, projectCount } = profile;
  const initials = (name || "Recruiter").trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  const link = /^https:\/\/www\.linkedin\.com\/in\/[a-z0-9_-]+$/i.test(linkedin || "") ? linkedin : null;
  return (
    <article className="min-w-0 [overflow-wrap:anywhere] text-white">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-indigo-500/15 text-xl font-semibold text-indigo-200">{initials}</span>
        <div className="min-w-0">
          <h3 className="text-xl font-semibold">{name || "Recruiter"}</h3>
          <p className="mt-1 text-sm text-zinc-300">{[title, organization].filter(Boolean).join(" at ") || "Recruiter"}</p>
        </div>
      </div>
      {emailVerified && <p className="mt-4 flex items-center gap-1.5 text-sm text-emerald-300"><BadgeCheck size={17} /> Email verified</p>}
      {about && <p className="mt-5 whitespace-pre-line text-sm leading-6 text-zinc-300">{about}</p>}
      {link && <a href={link} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-indigo-300 hover:underline">LinkedIn profile <ExternalLink size={15} /></a>}
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-zinc-800 pt-4 text-sm text-zinc-400">
        <span>{projectCount} {projectCount === 1 ? "project" : "projects"} listed</span>
        {memberSince && <span>Joined {new Date(memberSince).toLocaleDateString("en", { month: "short", year: "numeric" })}</span>}
      </div>
    </article>
  );
}
