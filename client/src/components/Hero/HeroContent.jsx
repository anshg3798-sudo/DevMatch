import { Link } from "react-router-dom";
function HeroContent() {
  return (
    <div className="max-w-3xl flex-1">

      {/* Badge */}

      <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-300 backdrop-blur-sm">
        🚀 Project teams for developers
      </div>

      {/* Heading */}

      <h1 className="mt-6 text-4xl sm:text-6xl font-extrabold leading-tight tracking-tight lg:text-8xl">

        Find the Right
        <br />

        <span className="text-white">
          Teammates
        </span>

        <span className="block bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
          for Every Project.
        </span>

      </h1>

      {/* Description */}

      <p className="mt-8 max-w-2xl text-lg leading-8 text-slate-400">

        Find teammates by skills, availability and experience. Set your priorities and see how each applicant matches your project.

      </p>

      {/* Buttons */}

      <div className="mt-10 flex flex-wrap gap-4">

        <Link to="/recruiter/create-project" className="rounded-xl bg-violet-600 px-8 py-4 font-semibold shadow-lg shadow-violet-600/30 transition duration-300 hover:-translate-y-1 hover:bg-violet-500">

          Start a Project

        </Link>

        <a href="#how-it-works" className="rounded-xl border border-slate-700 bg-slate-900 px-8 py-4 font-semibold transition duration-300 hover:border-violet-500 hover:bg-slate-800">

          See How Matching Works

        </a>

      </div>

      {/* Trust Pills */}

      <div className="mt-12 flex flex-wrap gap-3">

        <div className="rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300">

          ✓ Adaptive Matching

        </div>

        <div className="rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300">

          ✓ Explainable Rankings

        </div>

        <div className="rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300">

          ✓ Built for Student Teams

        </div>

      </div>

      </div>);
}
export default HeroContent;
