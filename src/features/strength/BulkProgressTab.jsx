import { Suspense, lazy, useMemo, useState } from 'react';
import {
  ChevronRight,
  Dumbbell,
  Lock,
  Plus,
  Scale,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { toLocalDateString } from '../progression/progression';
import { computeStrengthPersonalBests } from './strengthRepo';
import { useLanguage } from '../i18n/LanguageContext';

const ProgressVaultModal = lazy(() => import('../../components/health/ProgressVaultModal'));

function buildWeightChart(logs, width = 320, height = 152) {
  const recent = (logs || []).slice(-24);
  if (recent.length === 0) {
    return { points: [], linePath: '', areaPath: '', yTicks: [] };
  }

  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const weights = recent.map((r) => Number(r.weight_kg));
  const rawMin = Math.min(...weights);
  const rawMax = Math.max(...weights);
  const span = Math.max(1.0, rawMax - rawMin);
  const minVal = Math.floor((rawMin - span * 0.25) * 2) / 2;
  const maxVal = Math.ceil((rawMax + span * 0.25) * 2) / 2;
  const safeSpan = Math.max(0.5, maxVal - minVal);

  const points = recent.map((item, idx) => {
    const x =
      recent.length === 1
        ? padL + plotW * 0.5
        : padL + (idx / (recent.length - 1)) * plotW;
    const w = Number(item.weight_kg);
    const normY = (w - minVal) / safeSpan;
    const y = padT + (1 - normY) * plotH;
    return {
      id: item.id,
      x,
      y,
      weightKg: w,
      date: item.log_date,
      note: item.note || '',
    };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const baselineY = padT + plotH;
  const areaPath =
    points.length >= 2
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : '';

  const tickCount = 4;
  const yTicks = Array.from({ length: tickCount }, (_, i) => {
    const ratio = i / (tickCount - 1);
    const val = maxVal - ratio * safeSpan;
    const y = padT + ratio * plotH;
    return { label: val.toFixed(1), y };
  });

  return { points, linePath, areaPath, yTicks };
}

export function BulkProgressTab({
  userId = '',
  weightLogs = [],
  workoutLogs = [],
  totalSessions = 0,
  onAddWeight,
  onDeleteWeight,
  showVaultShortcut = true,
}) {
  const { t } = useLanguage();
  const [weightInput, setWeightInput] = useState('');
  const [dateInput, setDateInput] = useState(() => toLocalDateString());
  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [vaultOpen, setVaultOpen] = useState(false);

  const kpis = useMemo(() => {
    if (!weightLogs.length) {
      return { current: null, starting: null, change: null };
    }
    const starting = Number(weightLogs[0].weight_kg);
    const current = Number(weightLogs[weightLogs.length - 1].weight_kg);
    const change = Number((current - starting).toFixed(2));
    return { current, starting, change };
  }, [weightLogs]);

  const chart = useMemo(() => buildWeightChart(weightLogs), [weightLogs]);
  const personalBests = useMemo(
    () => computeStrengthPersonalBests(workoutLogs),
    [workoutLogs]
  );

  const orderedNewest = useMemo(() => [...weightLogs].reverse(), [weightLogs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const parsed = Number(weightInput);
    if (!Number.isFinite(parsed) || parsed <= 20 || parsed >= 350) {
      setFormError('Enter a valid body weight between 20 and 350 kg.');
      return;
    }

    setSaving(true);
    try {
      await onAddWeight?.({
        weightKg: parsed,
        logDate: dateInput || toLocalDateString(),
        note: noteInput,
      });
      setWeightInput('');
      setNoteInput('');
    } catch (err) {
      setFormError(err.message || 'Could not save weight entry.');
    } finally {
      setSaving(false);
    }
  };

  const gainPositive = kpis.change !== null && kpis.change >= 0;

  return (
    <div className="space-y-4">
      {/* Quick Log Body Weight (kg) Card */}
      <form
        onSubmit={handleSubmit}
        className="strength-card rounded-2xl p-4 border border-amber-500/30 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#F59E0B]">
            <Scale size={14} />
            <span>{t('strength.logWeight')}</span>
          </div>
          <span className="text-[10px] font-mono text-zinc-500">0.1 kg precision</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="bulk-weight-kg"
              className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1"
            >
              Weight (kg)
            </label>
            <input
              id="bulk-weight-kg"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="20"
              max="350"
              placeholder={kpis.current ? kpis.current.toFixed(1) : '62.5'}
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-[#070C14] border border-white/15 px-3 text-sm font-mono font-bold text-zinc-50 focus:outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label
              htmlFor="bulk-weight-date"
              className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1"
            >
              Date
            </label>
            <input
              id="bulk-weight-date"
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-[#070C14] border border-white/15 px-2.5 text-xs font-mono text-zinc-200 focus:outline-none focus:border-[#06B6D4]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="bulk-weight-note"
            className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1"
          >
            Optional Note
          </label>
          <input
            id="bulk-weight-note"
            type="text"
            maxLength={80}
            placeholder="e.g., Morning fasted weigh-in"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            className="w-full min-h-[38px] rounded-xl bg-[#070C14] border border-white/10 px-3 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/60"
          />
        </div>

        {formError && (
          <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded-lg px-2.5 py-1.5">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[42px] rounded-xl bg-[#F59E0B] text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-[0_0_18px_rgba(245,158,11,0.28)] hover:bg-amber-400 transition-all disabled:opacity-60"
        >
          <Plus size={15} />
          <span>{saving ? 'Logging...' : 'Save Body Weight'}</span>
        </button>
      </form>

      {/* Summary KPI Pills (2x2 Grid) */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="strength-card rounded-2xl p-3.5 border border-white/10">
          <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
            Current Weight
          </p>
          <p className="text-xl font-mono font-black text-[#F59E0B] mt-1">
            {kpis.current !== null ? `${kpis.current.toFixed(1)} kg` : '—'}
          </p>
        </div>

        <div className="strength-card rounded-2xl p-3.5 border border-white/10">
          <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
            Starting Weight
          </p>
          <p className="text-xl font-mono font-black text-zinc-100 mt-1">
            {kpis.starting !== null ? `${kpis.starting.toFixed(1)} kg` : '—'}
          </p>
        </div>

        <div className="strength-card rounded-2xl p-3.5 border border-white/10">
          <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1">
            {gainPositive ? (
              <TrendingUp size={11} className="text-emerald-400" />
            ) : (
              <TrendingDown size={11} className="text-cyan-400" />
            )}
            <span>Total Gain / Change</span>
          </p>
          <p
            className={`text-xl font-mono font-black mt-1 ${
              kpis.change === null
                ? 'text-zinc-400'
                : gainPositive
                  ? 'text-emerald-400'
                  : 'text-cyan-300'
            }`}
          >
            {kpis.change !== null
              ? `${kpis.change >= 0 ? '+' : ''}${kpis.change.toFixed(1)} kg`
              : '—'}
          </p>
        </div>

        <div className="strength-card rounded-2xl p-3.5 border border-white/10">
          <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1">
            <Dumbbell size={11} className="text-[#06B6D4]" />
            <span>Strength Sessions</span>
          </p>
          <p className="text-xl font-mono font-black text-[#06B6D4] mt-1">
            {totalSessions}
          </p>
        </div>
      </div>

      {/* Responsive Weight Trend Line / Area Chart */}
      <div className="strength-card rounded-2xl p-4 border border-cyan-500/25 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
            Bulk Weight Progression
          </h3>
          <span className="text-[10px] font-mono text-zinc-500">
            {weightLogs.length} {weightLogs.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {chart.points.length === 0 ? (
          <div className="rounded-xl bg-[#070C14] border border-white/10 p-5 flex flex-col items-center justify-center text-center space-y-2.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
              <Scale size={20} strokeWidth={2} />
            </div>
            <div className="space-y-0.5 max-w-xs">
              <p className="text-xs font-black text-zinc-100">{t('v7.emptyBulkTitle')}</p>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {t('v7.emptyBulkDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const input = typeof document !== 'undefined' ? document.getElementById('bulk-weight-kg') : null;
                if (input) {
                  input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  input.focus();
                }
              }}
              className="min-h-[36px] px-3.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500/30 text-[11px] font-bold inline-flex items-center gap-1.5 transition-all active:scale-[0.97]"
            >
              <Plus size={13} />
              <span>{t('v7.emptyBulkCta')}</span>
            </button>
          </div>
        ) : (
          <svg
            viewBox="0 0 320 152"
            className="w-full h-40 rounded-xl bg-[#070C14] border border-white/10 overflow-visible"
            role="img"
            aria-label="Body weight trend line chart"
          >
            <defs>
              <linearGradient id="bulkAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="bulkLineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>

            {/* Horizontal dashed gridlines & kg ticks */}
            {chart.yTicks.map((tick) => (
              <g key={tick.y}>
                <line
                  x1="38"
                  y1={tick.y}
                  x2="306"
                  y2={tick.y}
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x="33"
                  y={tick.y + 3}
                  textAnchor="end"
                  fill="#64748b"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {/* Area & Trend Line */}
            {chart.areaPath && <path d={chart.areaPath} fill="url(#bulkAreaGrad)" />}
            {chart.linePath && (
              <path
                d={chart.linePath}
                fill="none"
                stroke="url(#bulkLineGrad)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data Points */}
            {chart.points.map((pt, idx) => {
              const isLatest = idx === chart.points.length - 1;
              return (
                <g key={pt.id}>
                  {isLatest && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="6.5"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="1.4"
                      opacity="0.75"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isLatest ? '3.8' : '2.8'}
                    fill={isLatest ? '#F59E0B' : '#06B6D4'}
                    stroke="#070C14"
                    strokeWidth="1.1"
                  />
                  <title>{`${pt.weightKg.toFixed(1)} kg on ${pt.date}${pt.note ? ` — ${pt.note}` : ''}`}</title>
                </g>
              );
            })}

            {/* First & Last Date Labels */}
            {chart.points.length > 0 && (
              <>
                <text
                  x="38"
                  y="145"
                  textAnchor="start"
                  fill="#64748b"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  {chart.points[0].date}
                </text>
                {chart.points.length > 1 && (
                  <text
                    x="306"
                    y="145"
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="8.5"
                    fontFamily="monospace"
                  >
                    {chart.points[chart.points.length - 1].date}
                  </text>
                )}
              </>
            )}
          </svg>
        )}
      </div>

      {/* Compact Strength Personal Bests Card */}
      <div className="strength-card rounded-2xl p-4 border border-amber-500/25 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[#F59E0B]">
            <Trophy size={14} />
            <span>Strength Personal Bests</span>
          </div>
          <span className="text-[10px] font-mono text-zinc-500">Auto-tracked</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {Object.values(personalBests).map((pb) => (
            <div
              key={pb.label}
              className="rounded-xl bg-[#070C14]/90 border border-white/[0.08] p-2.5"
            >
              <p className="text-[10px] text-zinc-400 truncate">{pb.label}</p>
              <p className="text-sm font-mono font-extrabold text-zinc-100 mt-0.5">
                {pb.value > 0
                  ? pb.weight
                    ? `${pb.value} ${pb.unit} @ ${pb.weight}kg`
                    : `${pb.value} ${pb.unit}`
                  : '—'}
              </p>
              {pb.date && (
                <p className="text-[9px] font-mono text-zinc-500 mt-0.5">{pb.date}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Private On-Device Progress Vault Card (hidden when Vault lives in Tools tab) */}
      {showVaultShortcut && (
        <button
          type="button"
          onClick={() => setVaultOpen(true)}
          className="w-full text-left strength-card rounded-2xl p-4 border border-emerald-400/40 bg-gradient-to-r from-emerald-500/14 via-[#0B1420] to-cyan-500/12 flex items-center justify-between gap-3 hover:border-emerald-300 transition-all group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(16,185,129,0.35)]">
              <Lock size={18} strokeWidth={2.3} />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                {t('v4.vaultBadge')}
              </span>
              <h3 className="text-sm font-extrabold text-zinc-50 truncate">
                {t('v4.vaultTitle')}
              </h3>
              <p className="text-[11px] text-zinc-400 truncate">{t('v4.vaultSub')}</p>
            </div>
          </div>
          <ChevronRight
            size={17}
            className="text-emerald-300 shrink-0 group-hover:translate-x-0.5 transition-transform"
          />
        </button>
      )}

      {/* Recent Body Weight History List with Delete */}
      <div className="strength-card rounded-2xl p-4 border border-white/10 space-y-2.5">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">
          Recent Weigh-Ins
        </h3>

        {orderedNewest.length === 0 ? (
          <p className="text-xs text-zinc-500 py-2">No weigh-ins recorded yet.</p>
        ) : (
          <div className="divide-y divide-white/[0.06] rounded-xl bg-[#070C14]/80 border border-white/[0.07] overflow-hidden">
            {orderedNewest.slice(0, 15).map((entry) => (
              <div
                key={entry.id}
                className="px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-extrabold text-[#F59E0B]">
                      {Number(entry.weight_kg).toFixed(1)} kg
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400">
                      {entry.log_date}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="text-[11px] text-zinc-500 truncate mt-0.5">{entry.note}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteWeight?.(entry.id)}
                  aria-label={`Delete weigh-in on ${entry.log_date}`}
                  className="w-8 h-8 rounded-lg bg-zinc-900/90 border border-white/10 text-zinc-400 hover:text-rose-400 hover:border-rose-500/40 flex items-center justify-center shrink-0 transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {vaultOpen && (
        <Suspense fallback={null}>
          <ProgressVaultModal
            open={true}
            onClose={() => setVaultOpen(false)}
            userId={userId}
          />
        </Suspense>
      )}
    </div>
  );
}
