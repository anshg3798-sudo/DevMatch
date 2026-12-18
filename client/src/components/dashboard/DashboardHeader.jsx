import { Link } from "react-router-dom";
import MessageBadge from "./MessageBadge";
import { useAuth } from "../../context/session";

const DashboardHeader = () => {
  const { user } = useAuth();

  const userName = user?.name || "Recruiter";

  const firstLetter = userName.charAt(0).toUpperCase();

  return (
    <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-3 sm:px-6 py-3">
      
      {/* Left */}
      <div className="min-w-0 truncate">
        <p className="text-sm text-zinc-400">
          Recruiter account
        </p>

        <p className="mt-0.5 truncate text-sm font-medium text-white">
          {userName}
        </p>
      </div>

      {/* Right */}
      <div className="flex items-center gap-4">
        
        <MessageBadge key={user?.id} role="recruiter" />

        <Link to="/recruiter/profile" aria-label="My profile" title="My profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500 font-semibold text-white hover:bg-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-300">
          {firstLetter}
        </Link>

      </div>
    </header>
  );
};

export default DashboardHeader;
