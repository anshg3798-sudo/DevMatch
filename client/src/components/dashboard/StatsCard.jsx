export default function StatsCard({ title, value, description, icon: Icon }) {
  return (
    <div className="border-b border-zinc-800 p-5 sm:border-r sm:last:border-r-0">
      <div className="flex items-center gap-2 text-sm font-medium text-zinc-400">
        <Icon size={16} className="text-indigo-400" />
        {title}
      </div>
      <p className="mt-3 text-3xl font-semibold tabular-nums text-white">{value}</p>
      <p className="mt-2 text-xs text-zinc-400">{description}</p>
    </div>
  );
}
