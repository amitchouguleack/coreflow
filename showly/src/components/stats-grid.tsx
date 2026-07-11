interface StatsGridProps {
  textsSent: number;
  showsSaved: number;
  credits: number;
}

export function StatsGrid({
  textsSent,
  showsSaved,
  credits,
}: StatsGridProps) {
  const stats = [
    { value: textsSent, label: "Messages Sent" },
    { value: showsSaved, label: "Bookings Generated" },
    { value: `${Math.floor(showsSaved * 0.5)}h`, label: "Time Saved" },
    { value: credits, label: "Credits Left" },
  ];

  return (
    <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
      {stats.map(({ value, label }) => (
        <div key={label}>
          <p className="text-5xl font-black sm:text-6xl">{value}</p>
          <p className="mt-2 text-sm font-bold uppercase tracking-widest text-gray-400">
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}
