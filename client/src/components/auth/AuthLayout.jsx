import { Link } from "react-router-dom";

const AuthLayout = ({ children }) => (
  <div className="min-h-screen bg-zinc-950 px-6 py-8 text-white">
    <header className="mx-auto flex max-w-7xl items-center justify-between border-b border-zinc-800 pb-5">
      <Link to="/" className="text-xl font-semibold tracking-tight">
        Dev<span className="text-indigo-400">Match</span>
      </Link>
      <Link to="/" className="text-sm text-zinc-400 hover:text-white">Back to home</Link>
    </header>
    <div className="mx-auto mt-10 w-full max-w-md sm:mt-16">
      {children}
      <footer className="mt-8 flex justify-center">
        <Link to="/privacy" className="text-sm text-zinc-400 underline underline-offset-4 hover:text-white">Privacy and terms of use</Link>
      </footer>
    </div>
  </div>
);

export default AuthLayout;
