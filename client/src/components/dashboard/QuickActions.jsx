import {
  Plus,
  FolderKanban,
  Users,
  Search,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

const QuickActions = () => {
  const navigate = useNavigate();

  const actions = [
    {
      title: "Create New Project",
      description: "Start hiring developers",
      icon: Plus,
      path: "/recruiter/create-project",
    },
    {
      title: "View My Projects",
      description: "Manage your projects",
      icon: FolderKanban,
      path: "/recruiter/projects",
    },
    {
      title: "View Applicants",
      description: "Review developer applications",
      icon: Users,
      path: "/recruiter/applicants",
    },
    {
      title: "Search Developers",
      description: "Find developers for your projects",
      icon: Search,
      path: "/recruiter/search",
    },
  ];

  return (
    <section>
      <h2 className="text-base font-semibold text-white">
        Recruiting tools
      </h2>

      <div className="mt-4 divide-y divide-zinc-800 border-y border-zinc-800">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.title}
              onClick={() => navigate(action.path)}
              className="flex w-full items-center gap-4 px-2 py-3 text-left transition hover:bg-zinc-900"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center text-indigo-400">
                <Icon size={20} />
              </div>

              <div>
                <p className="font-medium text-white">
                  {action.title}
                </p>

                <p className="mt-1 text-sm text-zinc-400">
                  {action.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default QuickActions;