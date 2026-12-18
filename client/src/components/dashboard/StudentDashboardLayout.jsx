import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import StudentSidebar from "./StudentSidebar";
import StudentNotifications from "./StudentNotifications";
import MessageBadge from "./MessageBadge";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/session";

const StudentDashboardLayout = () => {
  const { user } = useAuth();
  const name = user?.name || "Candidate";
  return (
    <div className="flex min-h-screen bg-zinc-950 text-white">
      <StudentSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}

        <header className="flex items-center justify-between border-b border-zinc-800 px-3 py-3 sm:px-6">
          <div className="min-w-0 truncate">
            <p className="text-sm text-zinc-400">
              Developer account
            </p>

            <h2 className="mt-0.5 truncate text-sm font-medium text-white">
              {name}
            </h2>
          </div>

          <div className="flex items-center gap-3">
          {user?.id && <StudentNotifications key={`notifications:${user.id}`} studentId={user.id} />}
          <MessageBadge key={`messages:${user?.id}`} role="student" />
          <Link to="/student/profile" aria-label="My profile" title="My profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500 text-lg font-semibold text-white hover:bg-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-300">
            {name.charAt(0).toUpperCase()}
          </Link>
          </div>
        </header>

        {/* Page Content */}

        <main className="workspace-main mx-auto w-full max-w-[1440px] flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<p role="status" className="py-6 text-zinc-400">Loading page…</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default StudentDashboardLayout;
