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
  Target,
  X,
} from 'lucide-react';
import { evaluateSkillTree } from '../../features/roadmap/skillTreeData';
import { useLanguage } from '../../features/i18n/LanguageContext';

const NODE_COORDS = [
  { x: 150, y: 44 },
  { x: 78, y: 136 },
  { x: 222, y: 228 },
  { x: 78, y: 320 },
  { x: 222, y: 412 },
  { x: 78, y: 504 },
  { x: 222, y: 596 },
  { x: 78, y: 688 },
  { x: 150, y: 782 },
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
        label: t('v4.statusUnlocked'),
        badge: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      };
    }
    if (status === 'in_progress') {
      return {
        label: t('v4.statusInProgress'),
        badge: 'bg-[#EFF6FF] border-[#BFDBFE] text-[#0D5BFF]',
      };
    }
    return {
      label: t('v4.statusLocked'),
      badge: 'bg-[#F1F4F9] border-[#E8EDF5] text-[#6B7280]',
    };
  };

  const drawerNode = selectedNode ? (
    <div
      className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={selectedNode.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) setSelectedNode(null);
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-[24px] bg-white border border-[#E8EDF5] shadow-2xl text-[#111827]">
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between gap-2 px-5 py-4 border-b border-[#E8EDF5]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5BFF]">
                Tier {selectedNode.tier} • {selectedNode.phaseLabel}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                  statusMeta(selectedNode.status).badge
                }`}
              >
                {statusMeta(selectedNode.status).label}
              </span>
            </div>
            <h3 className="text-base font-extrabold text-[#111827] mt-1 leading-tight">
              {selectedNode.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setSelectedNode(null)}
            aria-label="Close skill node details"
            className="w-9 h-9 rounded-full bg-[#F1F4F9] text-[#6B7280] hover:text-[#111827] flex items-center justify-center shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#6B7280] font-bold uppercase tracking-wider text-[10px] flex items-center gap-1">
                <Target size={12} className="text-[#0D5BFF]" />
                <span>{t('v4.requirement')}</span>
              </span>
              <span className="font-extrabold text-xs text-[#0D5BFF] tabular-nums">
                {selectedNode.progressPct}%
              </span>
            </div>
            <p className="text-xs font-bold text-[#111827]">{selectedNode.requirementText}</p>
            <div className="h-2 rounded-full bg-[#E8EDF5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0D5BFF] transition-all duration-500"
                style={{
                  width: `${Math.max(selectedNode.progressPct, selectedNode.status === 'unlocked' ? 100 : 4)}%`,
                }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              {t('v4.keyDrills')}
            </p>
            <div className="space-y-1.5">
              {selectedNode.drills.map((drill, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF5] px-3.5 py-2.5 text-xs font-medium text-[#111827] flex items-center gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0D5BFF] shrink-0" />
                  <span>{drill}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[#E8EDF5] p-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedNode(null)}
            className="flex-1 h-11 rounded-full bg-[#F1F4F9] text-[#111827] font-bold text-xs hover:bg-[#E8EDF5] transition-colors"
          >
            Close
          </button>
          <Link
            to={`/day/${unlockedDay}`}
            onClick={() => setSelectedNode(null)}
            className="flex-1 h-11 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-xs flex items-center justify-center gap-1.5"
          >
            <Play size={13} fill="currentColor" />
            <span>Train Day {unlockedDay}</span>
          </Link>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D5BFF]">
            <GitBranch size={13} />
            <span>{t('v4.skillTreeTitle')}</span>
          </div>
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5">
            {t('v4.skillTreeSub')}
          </p>
        </div>
        <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold tabular-nums">
          {tree.unlockedCount}/{tree.totalCount}
        </span>
      </div>

      {/* Clean Studio Vertical Skill Graph */}
      <div className="relative mx-auto w-full max-w-[330px] rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] py-3 px-2 overflow-hidden">
        <div className="relative w-full" style={{ height: 836 }}>
          <svg
            viewBox="0 0 300 836"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`treePathGrad_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="50%" stopColor="#0D5BFF" />
                <stop offset="100%" stopColor="#F59E0B" />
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
                  <path
                    d={d}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {isLit && (
                    <path
                      d={d}
                      fill="none"
                      stroke={`url(#treePathGrad_${uid})`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={nextNode.status === 'in_progress' ? '6 5' : undefined}
                    />
                  )}
                </g>
              );
            })}
          </svg>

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
                  className={`relative w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-transform active:scale-95 ${
                    isUnlocked
                      ? 'bg-[#10B981] border-[#10B981] text-white'
                      : isInProgress
                        ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                        : 'bg-[var(--app-surface,#FFFFFF)] border-[#CBD5E1] text-[#9CA3AF]'
                  }`}
                >
                  {isFinal ? (
                    <Crown size={20} strokeWidth={2.2} />
                  ) : isUnlocked ? (
                    <CheckCircle2 size={20} strokeWidth={2.4} />
                  ) : isInProgress ? (
                    <Flame size={19} strokeWidth={2.2} />
                  ) : (
                    <Lock size={16} strokeWidth={2} />
                  )}

                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[10px] font-bold text-[var(--app-text,#111827)] flex items-center justify-center tabular-nums shadow-sm">
                    {node.tier}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className={`absolute ${
                    node.align === 'center' ? labelSideClass : `top-1/2 -translate-y-1/2 ${labelSideClass}`
                  } w-[132px] px-2.5 py-1.5 rounded-xl bg-[var(--app-surface,#FFFFFF)] border shadow-sm transition-colors ${
                    isUnlocked
                      ? 'border-emerald-200'
                      : isInProgress
                        ? 'border-[#0D5BFF]/40'
                        : 'border-[var(--app-border,#E8EDF5)] opacity-80'
                  }`}
                >
                  <p className="text-[11px] font-bold text-[var(--app-text,#111827)] leading-tight truncate">
                    {node.title}
                  </p>
                  <p
                    className={`text-[10px] font-semibold truncate mt-0.5 ${
                      isUnlocked
                        ? 'text-[#10B981]'
                        : isInProgress
                          ? 'text-[#0D5BFF]'
                          : 'text-[var(--app-text-muted,#9CA3AF)]'
                    }`}
                  >
                    {statusMeta(node.status).label}
                  </p>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-[var(--app-text-secondary,#6B7280)] text-center">
        Tap any node to inspect its unlock requirement and key drills.
      </p>

      {drawerNode && typeof document !== 'undefined'
        ? createPortal(drawerNode, document.body)
        : drawerNode}
    </div>
  );
}
