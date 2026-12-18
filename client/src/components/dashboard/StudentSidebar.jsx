import {
  LayoutDashboard,
  Search,
  FileText,
  User,
  LogOut,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/session";

const StudentSidebar = () => {
  const navigate = useNavigate();

  const { logout } = useAuth();

  const menuItems = [
    {
      title: "Dashboard",
      icon: LayoutDashboard,
      path: "/student/dashboard",
    },
    {
      title: "Browse Projects",
      icon: Search,
      path: "/student/projects",
    },
    {
      title: "My Applications",
      icon: FileText,
      path: "/student/applications",
    },
    {
      title: "Profile",
      icon: User,
      path: "/student/profile",
    },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="sticky top-0 flex h-screen overflow-y-auto w-14 md:w-56 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950">
      {/* Logo */}

      <div className="border-b border-zinc-800 p-6 hidden md:block">
        <h1 className="text-xl font-semibold tracking-tight text-white">
          Dev<span className="text-indigo-500">Match</span>
        </h1>

        <p className="mt-1 text-sm text-zinc-400">
          Student Panel
        </p>
      </div>

      {/* Navigation */}

      <nav className="flex-1 p-1 md:p-4">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.title} title={item.title}
              to={item.path}
              className={({ isActive }) =>
                `mb-2 flex items-center gap-3 rounded-md justify-center md:justify-start md:px-3 py-2.5 transition-all ${
                  isActive
                    ? "bg-indigo-500/10 text-indigo-400"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                }`
              }
            >
              <Icon size={20} />

              <span className="sr-only md:not-sr-only">{item.title}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout */}

      <div className="border-t border-zinc-800 p-1 md:p-4">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-md justify-center md:justify-start md:px-3 py-2.5 text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut size={20} />

          <span className="sr-only md:not-sr-only">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default StudentSidebar;