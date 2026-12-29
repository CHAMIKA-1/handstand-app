import { memo, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, HeartPulse, Play, Sparkles } from 'lucide-react';
import {
  computeMuscleRecovery,
  formatRelativeHours,
} from '../../features/recovery/muscleRecoveryEngine';
import { useLanguage } from '../../features/i18n/LanguageContext';

function getToneFill(muscle, isSelected) {
  if (!muscle) return 'rgba(16, 185, 129, 0.35)';
  if (muscle.tone === 'fatigued') {
    return isSelected ? 'rgba(251, 113, 133, 0.85)' : 'rgba(251, 113, 133, 0.52)';
  }
  if (muscle.tone === 'recovering') {
    return isSelected ? 'rgba(245, 158, 11, 0.85)' : 'rgba(245, 158, 11, 0.50)';
  }
  return isSelected ? 'rgba(16, 185, 129, 0.78)' : 'rgba(6, 182, 212, 0.34)';
}

function getToneStroke(muscle, isSelected) {
  if (!muscle) return '#10B981';
  if (isSelected) return '#F8FAFC';
  if (muscle.tone === 'fatigued') return '#FB7185';
  if (muscle.tone === 'recovering') return '#F59E0B';
  return '#10B981';
}

function getStatusBadgeClass(tone) {
  if (tone === 'fatigued') {
    return 'bg-rose-500/18 border-rose-400/50 text-rose-300';
  }
  if (tone === 'recovering') {
    return 'bg-amber-500/18 border-amber-400/50 text-amber-300';
  }
  return 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300';
}

export const MuscleRecoveryMap = memo(function MuscleRecoveryMap({ handstandLogs = [], strengthLogs = [] }) {
  const { t } = useLanguage();
  const hasAnyLogs = (handstandLogs?.length || 0) > 0 || (strengthLogs?.length || 0) > 0;
  const recovery = useMemo(
    () => computeMuscleRecovery({ handstandLogs, strengthLogs }),
    [handstandLogs, strengthLogs]
  );

  // Auto-select the most fatigued muscle by default, or Shoulders if all fresh
  const defaultSelectedId = useMemo(() => {
    const sorted = [...recovery.muscles].sort((a, b) => a.recoveryPct - b.recoveryPct);
    return sorted[0]?.recoveryPct < 100 ? sorted[0].id : 'shoulders';
  }, [recovery.muscles]);

  const [selectedId, setSelectedId] = useState(defaultSelectedId);
  const selected = recovery.byId[selectedId] || recovery.muscles[0];

  const zoneProps = (id) => {
    const m = recovery.byId[id];
    const isSel = selectedId === id;
    return {
      fill: getToneFill(m, isSel),
      stroke: getToneStroke(m, isSel),
      strokeWidth: isSel ? 1.8 : 0.9,
      className: 'cursor-pointer transition-all duration-200 hover:opacity-100',
      onClick: () => setSelectedId(id),
      role: 'button',
      tabIndex: 0,
      'aria-label': `${m?.label || id}: ${m?.recoveryPct ?? 100}% ${m?.status || 'Fresh'}`,
      onKeyDown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setSelectedId(id);
        }
      },
    };
  };

  return (
    <div className="pro-card rounded-2xl p-4 space-y-3.5 border-cyan-500/25">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-cyan-300 text-xs font-mono font-bold uppercase tracking-wider">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center">
            <HeartPulse size={14} strokeWidth={2} />
          </div>
          <span>Muscle Recovery Map</span>
        </div>

        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/40 text-[11px] font-mono font-black text-emerald-300 tabular-nums">
          {recovery.overallReadinessPct}% Ready
        </span>
      </div>

      {/* Interactive Front & Back Anatomical SVG Diagrams */}
      <div className="rounded-2xl bg-[#060A12] border border-white/[0.08] p-3">
        <div className="grid grid-cols-2 gap-2">
          {/* FRONT SILHOUETTE */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500 mb-1">
              Front
            </span>
            <svg viewBox="0 0 120 220" className="w-full max-w-[140px] h-52" role="img" aria-label="Front muscle recovery diagram">
              {/* Neutral anatomical base silhouette */}
              <g fill="#111827" stroke="#334155" strokeWidth="1">
                <circle cx="60" cy="20" r="12" />
                <rect x="55" y="31" width="10" height="8" rx="3" />
                <path d="M 38 42 Q 60 36 82 42 L 77 104 Q 60 112 43 104 Z" />
                {/* Arms */}
                <path d="M 36 44 L 24 78 L 19 114 L 28 116 L 34 80 L 42 54 Z" />
                <path d="M 84 44 L 96 78 L 101 114 L 92 116 L 86 80 L 78 54 Z" />
                {/* Legs */}
                <path d="M 43 106 L 58 106 L 56 164 L 53 206 L 43 206 L 41 162 Z" />
                <path d="M 62 106 L 77 106 L 79 162 L 77 206 L 67 206 L 64 164 Z" />
              </g>

              {/* Clickable Front Muscle Zones */}
              {/* Shoulders (Delts) */}
              <ellipse cx="36" cy="48" rx="8" ry="9" {...zoneProps('shoulders')} />
              <ellipse cx="84" cy="48" rx="8" ry="9" {...zoneProps('shoulders')} />

              {/* Chest */}
              <path d="M 44 45 Q 52 43 59 47 L 59 64 Q 50 66 43 60 Z" {...zoneProps('chest')} />
              <path d="M 76 45 Q 68 43 61 47 L 61 64 Q 70 66 77 60 Z" {...zoneProps('chest')} />

              {/* Biceps */}
              <ellipse cx="31" cy="70" rx="5.5" ry="12" transform="rotate(14 31 70)" {...zoneProps('biceps')} />
              <ellipse cx="89" cy="70" rx="5.5" ry="12" transform="rotate(-14 89 70)" {...zoneProps('biceps')} />

              {/* Wrists & Forearms */}
              <ellipse cx="24" cy="98" rx="4.8" ry="14" transform="rotate(8 24 98)" {...zoneProps('wrists')} />
              <ellipse cx="96" cy="98" rx="4.8" ry="14" transform="rotate(-8 96 98)" {...zoneProps('wrists')} />

              {/* Core & Abs */}
              <rect x="48" y="67" width="24" height="34" rx="8" {...zoneProps('core')} />

              {/* Quads */}
              <path d="M 44 109 L 57 109 L 55 156 L 43 156 Z" {...zoneProps('quads_glutes')} />
              <path d="M 63 109 L 76 109 L 77 156 L 65 156 Z" {...zoneProps('quads_glutes')} />
            </svg>
          </div>

          {/* BACK SILHOUETTE */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500 mb-1">
              Back
            </span>
            <svg viewBox="0 0 120 220" className="w-full max-w-[140px] h-52" role="img" aria-label="Back muscle recovery diagram">
              {/* Neutral anatomical base silhouette */}
              <g fill="#111827" stroke="#334155" strokeWidth="1">
                <circle cx="60" cy="20" r="12" />
                <rect x="55" y="31" width="10" height="8" rx="3" />
                <path d="M 38 42 Q 60 36 82 42 L 77 104 Q 60 112 43 104 Z" />
                <path d="M 36 44 L 24 78 L 19 114 L 28 116 L 34 80 L 42 54 Z" />
                <path d="M 84 44 L 96 78 L 101 114 L 92 116 L 86 80 L 78 54 Z" />
                <path d="M 43 106 L 58 106 L 56 164 L 53 206 L 43 206 L 41 162 Z" />
                <path d="M 62 106 L 77 106 L 79 162 L 77 206 L 67 206 L 64 164 Z" />
              </g>

              {/* Rear Shoulders */}
              <ellipse cx="36" cy="48" rx="7.5" ry="8.5" {...zoneProps('shoulders')} />
              <ellipse cx="84" cy="48" rx="7.5" ry="8.5" {...zoneProps('shoulders')} />

              {/* Upper Back & Lats */}
              <path d="M 43 43 Q 60 39 77 43 L 74 84 Q 60 88 46 84 Z" {...zoneProps('back')} />

              {/* Triceps */}
              <ellipse cx="31" cy="70" rx="5.5" ry="12" transform="rotate(14 31 70)" {...zoneProps('triceps')} />
              <ellipse cx="89" cy="70" rx="5.5" ry="12" transform="rotate(-14 89 70)" {...zoneProps('triceps')} />

              {/* Forearms / Wrists */}
              <ellipse cx="24" cy="98" rx="4.6" ry="13.5" transform="rotate(8 24 98)" {...zoneProps('wrists')} />
              <ellipse cx="96" cy="98" rx="4.6" ry="13.5" transform="rotate(-8 96 98)" {...zoneProps('wrists')} />

              {/* Glutes */}
              <ellipse cx="51" cy="108" rx="9" ry="10" {...zoneProps('quads_glutes')} />
              <ellipse cx="69" cy="108" rx="9" ry="10" {...zoneProps('quads_glutes')} />

              {/* Hamstrings */}
              <path d="M 44 120 L 57 120 L 55 158 L 43 158 Z" {...zoneProps('hamstrings_calves')} />
              <path d="M 63 120 L 76 120 L 77 158 L 65 158 Z" {...zoneProps('hamstrings_calves')} />

              {/* Calves */}
              <ellipse cx="48" cy="180" rx="5.5" ry="14" {...zoneProps('hamstrings_calves')} />
              <ellipse cx="72" cy="180" rx="5.5" ry="14" {...zoneProps('hamstrings_calves')} />
            </svg>
          </div>
        </div>

        {/* Recovery Legend */}
        <div className="mt-2 pt-2.5 border-t border-white/[0.06] flex items-center justify-center gap-4 text-[10px] font-mono text-zinc-400 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#10B981]" />
            Fresh (48h+)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_#F59E0B]" />
            Recovering (24–48h)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shadow-[0_0_6px_#FB7185]" />
            Fatigued (0–24h)
          </span>
        </div>
      </div>

      {/* Selected Muscle Detail Strip */}
      {selected && (
        <div className="rounded-xl bg-[#070C14]/90 border border-white/10 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold text-zinc-50 leading-tight">
                {selected.label}
              </h4>
              <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1.5">
                <Clock size={11} className="text-cyan-400 shrink-0" />
                <span>
                  {selected.hoursAgo !== null
                    ? `${formatRelativeHours(selected.hoursAgo)} • ${selected.lastSource}`
                    : 'Untrained in last 72 hours'}
                </span>
              </p>
            </div>

            <div className="text-right shrink-0">
              <span
                className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase ${getStatusBadgeClass(selected.tone)}`}
              >
                {selected.status}
              </span>
              <p className="text-sm font-mono font-black text-zinc-100 tabular-nums mt-0.5">
                {selected.recoveryPct}%
              </p>
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${selected.recoveryPct}%`,
                backgroundColor: selected.colorHex,
              }}
            />
          </div>

          <p className="text-[10px] font-mono text-zinc-400 flex items-center justify-between">
            <span>Tap any zone on the diagram to inspect</span>
            <span className="text-zinc-200 font-semibold tabular-nums">
              {selected.hoursUntilFresh > 0
                ? `~${selected.hoursUntilFresh}h to 100% fresh`
                : 'Ready to train'}
            </span>
          </p>
        </div>
      )}

      {/* Quick Muscle Selector Chips for Effortless Mobile Tapping */}
      <div className="flex flex-wrap gap-1.5">
        {recovery.muscles.map((m) => {
          const isSel = m.id === selectedId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`px-2 py-1 rounded-lg border text-[10px] font-mono font-semibold flex items-center gap-1.5 transition-all ${
                isSel
                  ? 'bg-white/10 border-white/40 text-zinc-50'
                  : 'bg-[#070C14]/75 border-white/[0.08] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: m.colorHex }}
              />
              <span>{m.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {!hasAnyLogs ? (
        <div className="rounded-xl bg-cyan-950/25 border border-cyan-500/35 p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-black text-cyan-100">{t('v7.emptyRecoveryTitle')}</p>
            <p className="text-[11px] text-zinc-400 leading-snug">
              {t('v7.emptyRecoveryDesc')}
            </p>
          </div>
          <Link
            to="/"
            className="shrink-0 min-h-[36px] px-3 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950 font-black text-[11px] inline-flex items-center gap-1 hover:brightness-105 active:scale-[0.97] transition-all"
          >
            <Play size={11} fill="currentColor" />
            <span>{t('v7.emptyRecoveryCta')}</span>
          </Link>
        </div>
      ) : (
        recovery.fatiguedCount === 0 &&
        recovery.recoveringCount === 0 && (
          <p className="text-[11px] text-emerald-300/90 flex items-center gap-1.5 px-0.5">
            <Sparkles size={12} className="shrink-0" />
            <span>All 9 muscle groups are 100% fresh—ideal conditions for a strong session!</span>
          </p>
        )
      )}
    </div>
  );
});
