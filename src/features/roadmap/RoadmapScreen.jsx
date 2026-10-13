import { CheckCircle2, Lock, Milestone } from 'lucide-react';

const phases = [
  { id: 1, name: 'Foundation', weeks: 'Weeks 1-4', status: 'current', test: 'Plank >= 60s & Hollow >= 30s' },
  { id: 2, name: 'Wall Plank', weeks: 'Weeks 5-8', status: 'locked', test: 'Wall Plank >= 40s & Pike Pushups >= 8' },
  { id: 3, name: 'Wall Walk', weeks: 'Weeks 9-12', status: 'locked', test: 'Chest-to-Wall Hold >= 30s' },
  { id: 4, name: 'Line and Kick-up', weeks: 'Weeks 13-16', status: 'locked', test: 'Chest-to-Wall >= 45s straight line' },
  { id: 5, name: 'Balance Entry', weeks: 'Weeks 17-20', status: 'locked', test: '15s wall balance & 3 bailouts' },
  { id: 6, name: 'Freestanding', weeks: 'Weeks 21-26', status: 'locked', test: 'Freestanding Hold >= 5-10s' },
];

export function RoadmapScreen() {
  return (
    <div className="space-y-4">
      {/* Overview header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
          <Milestone size={16} />
          <span>6-Month Curriculum</span>
        </div>
        <h2 className="text-lg font-bold text-zinc-100 mt-1">Handstand Progression Roadmap</h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          26 weeks across 6 milestones. Pass each phase test to unlock the next chapter.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 text-center">
          <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-2.5">
            <span className="text-[11px] text-zinc-400">Current Phase</span>
            <p className="text-base font-bold text-neon font-mono">Phase 1</p>
          </div>
          <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-2.5">
            <span className="text-[11px] text-zinc-400">Days Completed</span>
            <p className="text-base font-bold text-cyan-400 font-mono">0 / 182</p>
          </div>
        </div>
      </div>

      {/* Interconnected Phase Nodes */}
      <div className="space-y-3 relative">
        {phases.map((phase, idx) => {
          const isCurrent = phase.status === 'current';
          return (
            <div
              key={phase.id}
              className={`rounded-2xl p-4 border transition-all ${
                isCurrent
                  ? 'bg-zinc-900 border-neon/50 shadow-[0_0_15px_rgba(57,255,20,0.1)]'
                  : 'bg-zinc-900/40 border-zinc-800/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                      isCurrent
                        ? 'bg-neon/10 text-neon border border-neon/40'
                        : 'bg-zinc-800/80 text-zinc-500 border border-zinc-700/50'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                      {phase.name}
                      {isCurrent && (
                        <span className="text-[10px] uppercase font-bold text-neon bg-neon/10 px-2 py-0.5 rounded-full border border-neon/30">
                          Active
                        </span>
                      )}
                    </h3>
                    <span className="text-xs text-zinc-400 font-mono">{phase.weeks}</span>
                  </div>
                </div>

                <div className="text-zinc-500">
                  {isCurrent ? (
                    <CheckCircle2 size={18} className="text-neon" />
                  ) : (
                    <Lock size={16} />
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-800/50 flex items-center justify-between text-[11px] text-zinc-400">
                <span className="text-zinc-500">Benchmark Test:</span>
                <span className="font-mono text-zinc-300">{phase.test}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
