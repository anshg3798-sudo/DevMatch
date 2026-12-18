import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function HeroContent() {
  return (
    <div>
      <p className="mb-5 flex items-center gap-2 text-sm font-medium text-violet-300">
        <span className="h-px w-6 bg-violet-400" />
        Project-based developer recruitment
      </p>
      <h1 className="max-w-xl text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
        Find developers for your next project.
      </h1>
      <p className="mt-6 max-w-lg text-base leading-7 text-slate-400 sm:text-lg">
        Set your requirements, review applicants by relevant skills and availability,
        and choose teammates with a clear view of why they match.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link to="/recruiter/create-project" className="inline-flex items-center gap-3 rounded-md bg-violet-600 px-5 py-3 text-sm font-semibold hover:bg-violet-500">
          Create a project <ArrowRight size={17} />
        </Link>
        <Link to="/student/projects" className="rounded-md border border-slate-700 px-5 py-3 text-sm font-medium hover:border-slate-500">
          Explore projects
        </Link>
      </div>
      <a href="#how-it-works" className="mt-7 inline-block text-sm text-slate-400 underline decoration-slate-700 underline-offset-4 hover:text-white">
        See how candidates are ranked
      </a>
    </div>
  );
}
