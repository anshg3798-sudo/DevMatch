import { FolderKanban, Users, ArrowDown } from "lucide-react";

const candidates = [
  { name: "Alex Johnson", initials: "AJ", skills: "React, Node.js, MongoDB", hours: 20, score: 95 },
  { name: "Sarah Lee", initials: "SL", skills: "React, Express, AWS", hours: 20, score: 92 },
  { name: "David Kim", initials: "DK", skills: "Next.js, MongoDB, TypeScript", hours: 10, score: 90 },
];

export default function HeroDashboard() {
  return (
    <figure className="min-w-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-6">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-300">
          <FolderKanban size={16} className="text-violet-400" /> Recruiter workspace
        </span>
        <span className="text-xs text-slate-400">Sample data</span>
      </div>
      <div className="px-4 py-5 sm:px-6">
        <p className="text-xs text-slate-400">Project / Applicants</p>
        <h2 className="mt-2 text-xl font-semibold">Resume Builder</h2>
        <p className="mt-2 text-sm text-slate-400">React · Node.js · MongoDB · Express</p>
        <div className="mt-6 flex items-center gap-2 border-b-2 border-violet-400 pb-3 text-sm font-medium">
          <Users size={16} className="text-violet-400" /> Ranked applicants
          <span className="ml-auto text-xs text-slate-400">3 candidates</span>
        </div>
        <div className="mt-1 overflow-x-auto">
          <table className="w-full min-w-[320px] text-left text-sm">
            <thead className="border-b border-slate-800 text-xs text-slate-400">
              <tr>
                <th scope="col" className="py-3 font-medium">Developer</th>
                <th scope="col" className="px-2 py-3 font-medium">Hrs/wk</th>
                <th scope="col" className="py-3 text-right font-medium">
                  <span className="inline-flex items-center gap-1">Match <ArrowDown size={12} /></span>
                </th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((candidate) => (
                <tr key={candidate.name} className="border-b border-slate-800 last:border-0">
                  <td className="py-4 pr-2">
                    <div className="flex items-center gap-3">
                      <span className="hidden size-8 shrink-0 place-items-center rounded bg-slate-800 text-xs text-violet-300 sm:grid">{candidate.initials}</span>
                      <div>
                        <p className="font-medium text-slate-100">{candidate.name}</p>
                        <p className="mt-1 text-xs leading-5 text-slate-400">{candidate.skills}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 tabular-nums text-slate-300">{candidate.hours}</td>
                  <td className="text-right font-semibold tabular-nums text-cyan-400">{candidate.score}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <figcaption className="border-t border-slate-800 px-4 py-3 text-xs leading-5 text-slate-400 sm:px-6">
        Illustrative rankings based on a project's matching priorities.
      </figcaption>
    </figure>
  );
}
