import { Play, ShieldAlert, Sparkles, Clock, Flame } from 'lucide-react';

export function WorkoutScreen() {
  return (
    <div className="space-y-4">
      {/* Hero Daily Workout Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
        {/* Neon accent corner glow */}
        <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-neon/10 blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
          <span className="flex items-center gap-1.5 font-medium text-cyan-400">
            <Sparkles size={14} /> Phase 1: Foundation
          </span>
          <span className="flex items-center gap-1">
            <Clock size={13} /> 20-30 min
          </span>
        </div>

        <h2 className="text-xl font-bold text-zinc-100">Day 1: Baseline & Core</h2>
        <p className="text-xs text-zinc-400 mt-1">
          Wrist preparation, foundation hollow holds, scapular activation, and cool-down.
        </p>

        <div className="mt-4 pt-4 border-t border-zinc-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="px-2 py-1 rounded bg-zinc-800 text-[11px] font-mono text-neon font-medium">
              4 Exercises
            </div>
            <div className="flex items-center gap-1 text-[11px] text-zinc-400">
              <Flame size={13} className="text-orange-500" />
              <span>3 Sets</span>
            </div>
          </div>

          <button
            type="button"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-neon text-zinc-950 font-bold text-sm flex items-center gap-2 hover:bg-neon/90 active:scale-95 transition-all shadow-[0_0_15px_rgba(57,255,20,0.3)]"
          >
            <Play size={16} fill="currentColor" />
            Start Session
          </button>
        </div>
      </div>

      {/* Safety Banner (SRS Domain Rule 24) */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3.5 flex items-start gap-3">
        <ShieldAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-zinc-400 leading-relaxed">
          <span className="text-zinc-200 font-medium block">Safety First</span>
          Warm up wrists thoroughly. Stop immediately if you feel sharp joint or tendon pain.
        </div>
      </div>

      {/* Routine Preview List */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 px-1">
          Session Overview
        </h3>

        {[
          { name: 'Wrist Preparation', type: 'Warmup', sets: '1 set • 60s' },
          { name: 'Plank Hold', type: 'Skill', sets: '3 sets • 30-45s' },
          { name: 'Hollow Body Hold', type: 'Skill', sets: '3 sets • 20-30s' },
          { name: 'Wrist & Shoulder Stretch', type: 'Cooldown', sets: '1 set • 60s' },
        ].map((item, idx) => (
          <div
            key={idx}
            className="min-h-[48px] bg-zinc-900/80 border border-zinc-800/80 rounded-xl p-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-md bg-zinc-800 text-zinc-300 text-xs font-mono flex items-center justify-center font-bold">
                {idx + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-zinc-200">{item.name}</p>
                <span className="text-[10px] text-cyan-400 uppercase font-semibold">{item.type}</span>
              </div>
            </div>
            <span className="text-xs text-zinc-400 font-mono">{item.sets}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
