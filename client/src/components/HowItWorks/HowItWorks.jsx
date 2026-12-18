import { Link } from "react-router-dom";

const steps = [
  { title: "Define the requirements", description: "Choose the skills, experience and weekly availability your project needs. Set the importance of each matching criterion." },
  { title: "Review the match ranking", description: "DevMatch scores applications against your priorities and shows the factors behind each match." },
  { title: "Make your decision", description: "Open developer profiles, review their experience and GitHub work, and manage applications from your recruiter workspace." },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-zinc-50 py-16 text-zinc-900 sm:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <h2 className="text-3xl font-semibold tracking-tight">How matching works</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t border-zinc-300 pt-5">
              <span className="text-sm font-semibold tabular-nums text-indigo-600">0{index + 1}</span>
              <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-7 text-zinc-600">{step.description}</p>
            </li>
          ))}
        </ol>
        <Link to="/signup" className="mt-9 inline-block rounded-md bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700">Get started</Link>
      </div>
    </section>
  );
}
