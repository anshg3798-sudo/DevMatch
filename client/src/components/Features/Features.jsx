import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function Features() {
  return (
    <section id="features" className="bg-black py-16 text-white sm:py-20">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">One place to build a project team.</h2>
          <p className="mt-4 max-w-sm leading-7 text-zinc-400">
            DevMatch connects developers looking for practical experience with people who need collaborators.
          </p>
        </div>
        <div className="divide-y divide-zinc-800 border-y border-zinc-800">
          <article className="py-6">
            <h3 className="text-lg font-semibold">For recruiters</h3>
            <p className="mt-2 leading-7 text-zinc-400">Publish project requirements, compare ranked applicants, review profiles and manage application decisions.</p>
            <Link to="/recruiter/search" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-violet-300 hover:text-white">Find developers <ArrowRight size={15} /></Link>
          </article>
          <article className="py-6">
            <h3 className="text-lg font-semibold">For developers</h3>
            <p className="mt-2 leading-7 text-zinc-400">Build your profile, browse open projects, apply to teams that fit your skills and track your applications.</p>
            <Link to="/student/projects" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-violet-300 hover:text-white">Browse projects <ArrowRight size={15} /></Link>
          </article>
        </div>
      </div>
    </section>
  );
}
