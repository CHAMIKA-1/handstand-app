import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Crown,
  Flame,
  GitBranch,
  Lock,
  Play,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { evaluateSkillTree } from '../../features/roadmap/skillTreeData';
import { useLanguage } from '../../features/i18n/LanguageContext';

const NODE_COORDS = [
  { x: 150, y: 44 },  // 1 center
  { x: 78, y: 136 },  // 2 left
  { x: 222, y: 228 }, // 3 right
  { x: 78, y: 320 },  // 4 left
  { x: 222, y: 412 }, // 5 right
  { x: 78, y: 504 },  // 6 left
  { x: 222, y: 596 }, // 7 right
  { x: 78, y: 688 },  // 8 left
  { x: 150, y: 782 }, // 9 center (Crown)
];

function buildCurvedConnector(a, b) {
  const midY = (a.y + b.y) / 2;
  return `M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;
}

export function HandstandSkillTree({
  unlockedDay = 1,
  completedDays = [],
  holds = [],
}) {
  const uid = useId().replace(/:/g, '');
  const { t } = useLanguage();
  const [selectedNode, setSelectedNode] = useState(null);

  const tree = useMemo(
    () => evaluateSkillTree({ unlockedDay, completedDays, holds }),
    [unlockedDay, completedDays, holds]
  );

  useEffect(() => {
    if (!selectedNode || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedNode]);

  const statusMeta = (status) => {
    if (status === 'unlocked') {
      return {
        label: `${t('v4.statusUnlocked')} ✓`,
        badge: 'bg-emerald-500/18 border-emerald-400/55 text-emerald-300',
      };
    }
    if (status === 'in_progress') {
      return {
        label: t('v4.statusInProgress'),
        badge: 'bg-cyan-500/18 border-cyan-400/55 text-cyan-200',
      };
    }
    return {
      label: t('v4.statusLocked'),
      badge: 'bg-zinc-900 border-white/12 text-zinc-400',
    };
  };

  const drawerNode = selectedNode ? (
    <div
      className="fixed inset-0 z-[9999] bg-black/82 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={selectedNode.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) setSelectedNode(null);
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl bg-[#0A101C] border border-cyan-400/40 shadow-[0_24px_64px_rgba(0,0,0,0.9)] celebration-modal-in">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-start justify-between gap-2 px-4 py-3.5 border-b border-white/10 bg-slate-950/95">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                Tier {selectedNode.tier} • {selectedNode.phaseLabel}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold ${
                  statusMeta(selectedNode.status).badge
                }`}
              >
                {statusMeta(selectedNode.status).label}
              </span>
            </div>
            <h3 className="text-base font-black text-zinc-50 mt-1 leading-tight">
              {selectedNode.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setSelectedNode(null)}
            aria-label="Close skill node details"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          {/* Requirement & Progress Bar */}
          <div className="rounded-xl bg-[#070C15] border border-white/10 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-zinc-400 font-mono text-[10px] uppercase tracking-wider flex items-center gap-1">
                <Target size={12} className="text-cyan-400" />
                <span>{t('v4.requirement')}</span>
              </span>
              <span
                className="font-mono font-black text-xs tabular-nums"
                style={{ color: selectedNode.colorHex }}
              >
                {selectedNode.progressPct}%
              </span>
            </div>
            <p className="text-xs font-bold text-zinc-100">{selectedNode.requirementText}</p>
            <div className="h-2 rounded-full bg-zinc-900 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(selectedNode.progressPct, selectedNode.status === 'unlocked' ? 100 : 4)}%`,
                  backgroundColor: selectedNode.colorHex,
                }}
              />
            </div>
          </div>

          {/* Key Drills */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
              {t('v4.keyDrills')}
            </p>
            <div className="space-y-1.5">
              {selectedNode.drills.map((drill, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#070C15]/90 border border-white/[0.08] px-3 py-2 text-xs text-zinc-200 flex items-center gap-2"
                >
                  <Sparkles
                    size={13}
                    className="shrink-0"
                    style={{ color: selectedNode.colorHex }}
                  />
                  <span>{drill}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/95 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedNode(null)}
            className="flex-1 min-h-[42px] rounded-xl bg-zinc-900 border border-white/12 text-zinc-300 font-bold text-xs hover:bg-zinc-800 transition-colors"
          >
            Close
          </button>
          <Link
            to={`/day/${unlockedDay}`}
            onClick={() => setSelectedNode(null)}
            className="flex-1 min-h-[42px] rounded-xl bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_16px_rgba(6,182,212,0.28)]"
          >
            <Play size={13} fill="currentColor" />
            <span>Train Day {unlockedDay}</span>
          </Link>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="pro-card rounded-3xl p-4 border border-cyan-500/25 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
            <GitBranch size={12} />
            <span>{t('v4.skillTreeTitle')}</span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-0.5">{t('v4.skillTreeSub')}</p>
        </div>
        <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-[11px] font-mono font-black tabular-nums">
          {tree.unlockedCount}/{tree.totalCount}
        </span>
      </div>

      {/* Interactive Vertical Neon SVG Skill Graph */}
      <div className="relative mx-auto w-full max-w-[330px] rounded-2xl bg-[#050911] border border-white/[0.08] py-3 px-2 overflow-hidden">
        {/* Subtle vertical starfield / ambient spine glow */}
        <div className="pointer-events-none absolute inset-y-8 left-1/2 -translate-x-1/2 w-24 bg-gradient-to-b from-emerald-500/10 via-cyan-500/10 to-amber-500/10 blur-2xl" />

        <div className="relative w-full" style={{ height: 836 }}>
          {/* Connecting SVG Curved Paths */}
          <svg
            viewBox="0 0 300 836"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`treePathGrad_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#39FF14" />
                <stop offset="50%" stopColor="#06B6D4" />
                <stop offset="100%" stopColor="#FACC15" />
              </linearGradient>
            </defs>

            {tree.nodes.slice(0, -1).map((node, idx) => {
              const a = NODE_COORDS[idx];
              const b = NODE_COORDS[idx + 1];
              const nextNode = tree.nodes[idx + 1];
              const d = buildCurvedConnector(a, b);
              const isLit = node.status === 'unlocked' && nextNode.status !== 'locked';

              return (
                <g key={node.id}>
                  {/* Base dark track */}
                  <path
                    d={d}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.22)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  {/* Lit neon path for unlocked / active progression */}
                  {isLit && (
                    <>
                      <path
                        d={d}
                        fill="none"
                        stroke={`url(#treePathGrad_${uid})`}
                        strokeWidth="6.5"
                        strokeOpacity="0.22"
                        strokeLinecap="round"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={`url(#treePathGrad_${uid})`}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={nextNode.status === 'in_progress' ? '6 5' : undefined}
                      />
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Interactive Skill Nodes */}
          {tree.nodes.map((node, idx) => {
            const coord = NODE_COORDS[idx];
            const isUnlocked = node.status === 'unlocked';
            const isInProgress = node.status === 'in_progress';
            const isFinal = node.tier === 9;

            const leftPct = (coord.x / 300) * 100;
            const topPx = coord.y;

            const labelSideClass =
              node.align === 'left'
                ? 'left-[calc(100%+10px)] text-left'
                : node.align === 'right'
                  ? 'right-[calc(100%+10px)] text-right'
                  : 'left-1/2 -translate-x-1/2 top-[calc(100%+6px)] text-center';

            return (
              <div
                key={node.id}
                style={{ left: `${leftPct}%`, top: `${topPx}px` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              >
                <button
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  aria-label={`${node.title} (${statusMeta(node.status).label})`}
                  className={`relative w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-all active:scale-95 ${
                    isUnlocked
                      ? 'bg-[#0B1814] text-zinc-950'
                      : isInProgress
                        ? 'bg-[#091522] text-cyan-200 animate-pulse'
                        : 'bg-zinc-950/90 border-white/15 text-zinc-500 hover:border-white/30'
                  }`}
                  style={
                    isUnlocked
                      ? {
                          borderColor: node.colorHex,
                          background: `linear-gradient(135deg, ${node.colorHex}, #06B6D4)`,
                          boxShadow: `0 0 20px ${node.colorHex}66`,
                        }
                      : isInProgress
                        ? {
                            borderColor: node.colorHex,
                            boxShadow: `0 0 18px ${node.colorHex}55`,
                          }
                        : undefined
                  }
                >
                  {isFinal ? (
                    <Crown size={20} strokeWidth={2.3} />
                  ) : isUnlocked ? (
                    <CheckCircle2 size={20} strokeWidth={2.4} />
                  ) : isInProgress ? (
                    <Flame size={19} strokeWidth={2.2} style={{ color: node.colorHex }} />
                  ) : (
                    <Lock size={16} strokeWidth={2} />
                  )}

                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#090F1B] border border-white/20 text-[9px] font-mono font-black text-zinc-200 flex items-center justify-center tabular-nums">
                    {node.tier}
                  </span>
                </button>

                {/* Floating Label Card */}
                <button
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className={`absolute ${
                    node.align === 'center' ? labelSideClass : `top-1/2 -translate-y-1/2 ${labelSideClass}`
                  } w-[132px] px-2 py-1 rounded-xl bg-[#0A111D]/92 border transition-colors ${
                    isUnlocked
                      ? 'border-emerald-400/35 hover:border-emerald-300'
                      : isInProgress
                        ? 'border-cyan-400/45 hover:border-cyan-300'
                        : 'border-white/[0.08] opacity-75 hover:opacity-100'
                  }`}
                >
                  <p className="text-[11px] font-extrabold text-zinc-100 leading-tight truncate">
                    {node.title}
                  </p>
                  <p
                    className="text-[9px] font-mono font-bold truncate mt-0.5"
                    style={{ color: isUnlocked || isInProgress ? node.colorHex : '#71717A' }}
                  >
                    {statusMeta(node.status).label}
                  </p>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-zinc-400 text-center">
        Tap any node to inspect its unlock requirement &amp; key drills.
      </p>

      {drawerNode && typeof document !== 'undefined'
        ? createPortal(drawerNode, document.body)
        : drawerNode}
    </div>
  );
}
