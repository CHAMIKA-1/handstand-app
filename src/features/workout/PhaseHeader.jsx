import { Sparkles, Trophy, Calendar } from 'lucide-react';
import phases from '../../data/phases.json';

export function PhaseHeader({ currentPhase = 1 }) {
  const pNum = Number(currentPhase) || 1;
  const phaseDef = phases.find((p) => p.phase === pNum) || phases[0];

  const totalWeeksInPhase = Math.round((phaseDef.endDay - phaseDef.startDay + 1) / 7);
  const startWeek = Math.floor((phaseDef.startDay - 1) / 7) + 1;
  const endWeek = startWeek + totalWeeksInPhase - 1;

  return (
    <div className="pro-card rounded-2xl p-4 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-cyan-500/15 blur-2xl pointer-events-none" />

      <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
        <span className="flex items-center gap-1.5 font-semibold text-cyan-400">
          <Sparkles size={14} /> Current Phase
        </span>
        <span className="flex items-center gap-1 font-mono text-[11px] text-zinc-400">
          <Calendar size={12} /> {`Weeks ${startWeek}–${endWeek}`}
        </span>
      </div>

      <div className="flex items-baseline justify-between mt-1 gap-2">
        <h2 className="text-lg font-bold text-zinc-100 truncate">
          {`Phase ${phaseDef.phase}: ${phaseDef.name}`}
        </h2>
        <span className="text-xs font-mono text-zinc-400 shrink-0">
          {`Days ${phaseDef.startDay}–${phaseDef.endDay}`}
        </span>
      </div>

      {phaseDef.tests && phaseDef.tests.length > 0 && (
        <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2 text-xs text-zinc-300">
          <Trophy size={14} className="text-amber-400 shrink-0" />
          <span className="text-zinc-400">Target:</span>
          <span className="font-medium text-zinc-200 truncate">
            {phaseDef.tests.map((t) => t.label).join(' & ')}
          </span>
        </div>
      )}
    </div>
  );
}
