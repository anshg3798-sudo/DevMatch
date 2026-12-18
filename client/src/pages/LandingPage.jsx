import { Link } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar.jsx";
import Hero from "../components/Hero/Hero.jsx";
import Features from "../components/Features/Features.jsx";
import HowItWorks from "../components/HowItWorks/HowItWorks.jsx";

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <section id="about" aria-label="About DevMatch" className="scroll-mt-20">
          <Features />
          <HowItWorks />
        </section>
      </main>
      <footer className="border-t border-slate-800 bg-slate-950 text-sm text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-6 lg:px-8">
          <span className="font-semibold text-white">DevMatch</span>
          <Link to="/privacy" className="hover:text-white">Privacy and terms of use</Link>
        </div>
      </footer>
    </>
  );
}
