import { Users, Activity, CheckCircle2, AlertTriangle } from 'lucide-react';

export function AdminKpiGrid({ kpis }) {
  const items = [
    {
      label: 'Total Athletes',
      value: kpis?.totalAthletes ?? 0,
      icon: Users,
      accent: 'text-cyan-400',
      ring: 'border-cyan-500/30 bg-cyan-950/30',
    },
    {
      label: 'Active Today',
      value: kpis?.activeToday ?? 0,
      icon: Activity,
      accent: 'text-[#22C55E]',
      ring: 'border-[#22C55E]/30 bg-emerald-950/30',
    },
    {
      label: 'Workouts Logged',
      value: kpis?.totalWorkouts ?? 0,
      icon: CheckCircle2,
      accent: 'text-zinc-100',
      ring: 'border-white/10 bg-zinc-900/70',
    },
    {
      label: 'Wrist Soreness Alerts',
      value: kpis?.wristAlerts ?? 0,
      icon: AlertTriangle,
      accent: (kpis?.wristAlerts ?? 0) > 0 ? 'text-rose-400' : 'text-zinc-400',
      ring: (kpis?.wristAlerts ?? 0) > 0 ? 'border-rose-500/40 bg-rose-950/30' : 'border-white/10 bg-zinc-900/70',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className={`pro-card rounded-2xl p-4 border ${item.ring}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {item.label}
              </span>
              <Icon size={16} className={item.accent} />
            </div>
            <p className={`text-2xl font-mono font-extrabold mt-2 tabular-nums ${item.accent}`}>
              {item.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
