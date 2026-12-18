import {
  LayoutDashboard,
  FolderKanban,
  PlusSquare,
  Users,
  Search,
  User,
  LogOut,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/session";

const Sidebar = () => {
  const navigate = useNavigate();

  const { logout } = useAuth();

  const menuItems = [
    {
      title: "Dashboard",
      icon: LayoutDashboard,
      path: "/recruiter/dashboard",
    },
    {
      title: "Create Project",
      icon: PlusSquare,
      path: "/recruiter/create-project",
    },
    {
      title: "My Projects",
      icon: FolderKanban,
      path: "/recruiter/projects",
    },
    {
      title: "Applicants",
      icon: Users,
      path: "/recruiter/applicants",
    },
    {
  title: "Search Developers",
  icon: Search,
  path: "/recruiter/search",
   },
    {
      title: "Profile",
      icon: User,
      path: "/recruiter/profile",
    },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="sticky top-0 flex h-screen overflow-y-auto w-14 md:w-56 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950">
      {/* Logo */}

      <div className="border-b border-zinc-800 p-5 hidden md:block">
        <h1 className="text-xl font-semibold tracking-tight text-white">
          Dev<span className="text-indigo-500">Match</span>
        </h1>

        <p className="mt-1 text-sm text-zinc-400">
          Recruiter workspace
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
                `mb-1 flex items-center gap-3 rounded-md justify-center md:justify-start md:px-3 py-2.5 transition-all ${
                  isActive
                    ? "border-l-2 border-indigo-400 bg-indigo-500/10 text-indigo-300"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                }`
              }
            >
              <Icon size={18} />

              <span className="sr-only md:not-sr-only">{item.title}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout */}

      <div className="border-t border-zinc-800 p-1 md:p-4">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl justify-center md:justify-start md:px-3 py-2.5 text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut size={20} />

          <span className="sr-only md:not-sr-only">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;