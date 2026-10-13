import { Activity, Flame, Scale, Heart } from 'lucide-react';

export function HealthScreen() {
  return (
    <div className="space-y-4">
      {/* Header card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
          <Activity size={16} />
          <span>Body & Metabolic Health</span>
        </div>
        <h2 className="text-lg font-bold text-zinc-100 mt-1">Calisthenics Health Metrics</h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Track body composition, strength-to-weight ratio, and metabolic energy expenditure.
        </p>
      </div>

      {/* BMI Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-cyan-950/60 border border-cyan-800/40 text-cyan-400">
              <Scale size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">Body Mass Index (BMI)</h3>
              <p className="text-xs text-zinc-400">Relative body weight status</p>
            </div>
          </div>
          <span className="text-xs font-bold text-neon bg-neon/10 border border-neon/30 px-2.5 py-1 rounded-full">
            Normal (22.4)
          </span>
        </div>

        {/* BMI Progress bar */}
        <div className="space-y-1">
          <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden flex">
            <div className="w-[18%] bg-blue-500/60" title="Underweight" />
            <div className="w-[32%] bg-neon" title="Normal" />
            <div className="w-[25%] bg-amber-500/60" title="Overweight" />
            <div className="w-[25%] bg-rose-500/60" title="Obese" />
          </div>
          <div className="flex justify-between text-[10px] text-zinc-400 font-mono">
            <span>&lt; 18.5</span>
            <span className="text-neon font-semibold">18.5 - 24.9</span>
            <span>25.0 - 29.9</span>
            <span>&gt; 30</span>
          </div>
        </div>
      </div>

      {/* BMR Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-orange-950/60 border border-orange-800/40 text-orange-400">
              <Flame size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">Basal Metabolic Rate (BMR)</h3>
              <p className="text-xs text-zinc-400">Mifflin-St Jeor daily burn</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-sm font-bold text-zinc-100 font-mono">1,680</span>
            <span className="text-[10px] text-zinc-400 ml-1">kcal/day</span>
          </div>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed bg-zinc-950/50 p-2.5 rounded-xl border border-zinc-800/50">
          Estimated baseline energy requirement at rest. In upcoming modules, you can update weight, height, and age to track dynamic adjustments.
        </p>
      </div>

      {/* Heart / Activity note */}
      <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-3 flex items-center gap-3">
        <Heart size={16} className="text-rose-400 shrink-0" />
        <span className="text-xs text-zinc-400">
          Body metrics are estimated indicators to assist in calisthenics training progression.
        </span>
      </div>
    </div>
  );
}
