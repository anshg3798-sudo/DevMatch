import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FolderKanban,
  Activity,
  Users,
  UserCheck,

} from "lucide-react";

import DashboardLayout from "../components/dashboard/DashboardLayout";
import StatsCard from "../components/dashboard/StatsCard";
import RecentProjects from "../components/dashboard/RecentProjects";
import QuickActions from "../components/dashboard/QuickActions";
import { getRecruiterStats } from "../services/projectService";
const RecruiterDashboard = () => {
 const [statsData, setStatsData] = useState({
  totalProjects: 0,
  activeProjects: 0,
  totalApplications: 0,
  developersHired: 0,
});

const [failed,setFailed]=useState(false);
const [loadingStats, setLoadingStats] = useState(true); 
 useEffect(() => {
  const fetchStats = async () => {
    try {
      setLoadingStats(true);

      const data = await getRecruiterStats();

      setStatsData(data.stats);
    } catch (error) {
      setFailed(true);
      console.error(
        "Failed to load recruiter stats:", error?.name);
    } finally {
      setLoadingStats(false);
    }
  };

  fetchStats();
}, []);
 const stats = [
  {
    title: "Total Projects",
    value: (loadingStats || failed)
      ? "..."
      : statsData.totalProjects,
    description: "Projects created",
    icon: FolderKanban,
  },
  {
    title: "Active Projects",
    value: (loadingStats || failed)
      ? "..."
      : statsData.activeProjects,
    description: "Currently accepting applications",
    icon: Activity,
  },
  {
    title: "Applications",
    value: (loadingStats || failed)
      ? "..."
      : statsData.totalApplications,
    description: "Developer applications received",
    icon: Users,
  },
  {
    title: "Accepted applications",
    value: (loadingStats || failed)
      ? "..."
      : statsData.developersHired,
    description: "Successful project matches",
    icon: UserCheck,
  },
];

  return (
    <DashboardLayout>
 {failed&&<p role="alert" className="text-red-400">Could not load dashboard statistics.</p>}
      {/* Page Heading */}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-white">Recruiter Dashboard</h1>
          <p className="mt-2 text-zinc-400">Track open projects and review incoming applications.</p>
        </div>
        <Link to="/recruiter/create-project" className="rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
          Create project
        </Link>
      </div>

      {/* Stats */}

      <div className="mt-8 grid overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/60 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatsCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            description={stat.description}
            icon={stat.icon}
          />
        ))}
      </div>

      {/* Dashboard Content */}

      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[1fr_300px]">
        <RecentProjects />

        <QuickActions />
      </div>
    </DashboardLayout>
  );
};

export default RecruiterDashboard;