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
      {/* Clean White Log Body Weight Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0D5BFF]">
            <Scale size={14} />
            <span>{t('strength.logWeight')}</span>
          </div>
          <span className="text-[11px] font-medium text-[var(--app-text-muted,#9CA3AF)]">
            0.1 kg precision
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="bulk-weight-kg"
              className="block text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] mb-1"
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
              className="w-full h-11 rounded-xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] px-3 text-sm font-bold text-[var(--app-text,#111827)] focus:border-[#0D5BFF] tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="bulk-weight-date"
              className="block text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] mb-1"
            >
              Date
            </label>
            <input
              id="bulk-weight-date"
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full h-11 rounded-xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] px-2.5 text-xs font-semibold text-[var(--app-text,#111827)] focus:border-[#0D5BFF] tabular-nums"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="bulk-weight-note"
            className="block text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] mb-1"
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
            className="w-full h-10 rounded-xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] px-3 text-xs text-[var(--app-text,#111827)] placeholder:text-[var(--app-text-muted,#9CA3AF)] focus:border-[#0D5BFF]"
          />
        </div>

        {formError && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full h-11 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          <Plus size={15} />
          <span>{saving ? 'Logging...' : 'Save Body Weight'}</span>
        </button>
      </form>

      {/* Summary KPI Grid (2x2 White Cards) */}
      <div className="grid grid-cols-2 gap-2.5 tabular-nums">
        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <p className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
            Current Weight
          </p>
          <p className="text-xl font-extrabold text-[#0D5BFF] mt-1">
            {kpis.current !== null ? `${kpis.current.toFixed(1)} kg` : '—'}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <p className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
            Starting Weight
          </p>
          <p className="text-xl font-extrabold text-[var(--app-text,#111827)] mt-1">
            {kpis.starting !== null ? `${kpis.starting.toFixed(1)} kg` : '—'}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <p className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] flex items-center gap-1">
            {gainPositive ? (
              <TrendingUp size={12} className="text-[#10B981]" />
            ) : (
              <TrendingDown size={12} className="text-[#0D5BFF]" />
            )}
            <span>Total Change</span>
          </p>
          <p
            className={`text-xl font-extrabold mt-1 ${
              kpis.change === null
                ? 'text-[var(--app-text-muted,#9CA3AF)]'
                : gainPositive
                  ? 'text-[#10B981]'
                  : 'text-[#0D5BFF]'
            }`}
          >
            {kpis.change !== null
              ? `${kpis.change >= 0 ? '+' : ''}${kpis.change.toFixed(1)} kg`
              : '—'}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <p className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] flex items-center gap-1">
            <Dumbbell size={12} className="text-[#0D5BFF]" />
            <span>Strength Sessions</span>
          </p>
          <p className="text-xl font-extrabold text-[var(--app-text,#111827)] mt-1">
            {totalSessions}
          </p>
        </div>
      </div>

      {/* Responsive Clean Weight Trend Chart */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[var(--app-text,#111827)]">
            Bulk Weight Progression
          </h3>
          <span className="text-xs font-medium text-[var(--app-text-muted,#9CA3AF)] tabular-nums">
            {weightLogs.length} {weightLogs.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {chart.points.length === 0 ? (
          <div className="rounded-xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-5 flex flex-col items-center justify-center text-center space-y-2.5">
            <div className="w-11 h-11 rounded-full bg-[#EFF6FF] text-[#0D5BFF] flex items-center justify-center">
              <Scale size={20} strokeWidth={2} />
            </div>
            <div className="space-y-0.5 max-w-xs">
              <p className="text-sm font-bold text-[var(--app-text,#111827)]">
                {t('v7.emptyBulkTitle')}
              </p>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed">
                {t('v7.emptyBulkDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const input =
                  typeof document !== 'undefined'
                    ? document.getElementById('bulk-weight-kg')
                    : null;
                if (input) {
                  input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  input.focus();
                }
              }}
              className="h-9 px-4 rounded-full bg-[#0D5BFF] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus size={13} />
              <span>{t('v7.emptyBulkCta')}</span>
            </button>
          </div>
        ) : (
          <svg
            viewBox="0 0 320 152"
            className="w-full h-40 rounded-xl bg-[#F8FAFC] border border-[#E8EDF5] overflow-visible"
            role="img"
            aria-label="Body weight trend line chart"
          >
            <defs>
              <linearGradient id="bulkAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0D5BFF" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#0D5BFF" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {chart.yTicks.map((tick) => (
              <g key={tick.y}>
                <line
                  x1="38"
                  y1={tick.y}
                  x2="306"
                  y2={tick.y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x="33"
                  y={tick.y + 3}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="9"
                  fontFamily="sans-serif"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {chart.areaPath && <path d={chart.areaPath} fill="url(#bulkAreaGrad)" />}
            {chart.linePath && (
              <path
                d={chart.linePath}
                fill="none"
                stroke="#0D5BFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {chart.points.map((pt, idx) => {
              const isLatest = idx === chart.points.length - 1;
              return (
                <g key={pt.id}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isLatest ? '4.2' : '3'}
                    fill="#0D5BFF"
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                  />
                  <title>{`${pt.weightKg.toFixed(1)} kg on ${pt.date}${pt.note ? ` — ${pt.note}` : ''}`}</title>
                </g>
              );
            })}

            {chart.points.length > 0 && (
              <>
                <text x="38" y="145" textAnchor="start" fill="#64748B" fontSize="8.5">
                  {chart.points[0].date}
                </text>
                {chart.points.length > 1 && (
                  <text x="306" y="145" textAnchor="end" fill="#111827" fontSize="8.5" fontWeight="600">
                    {chart.points[chart.points.length - 1].date}
                  </text>
                )}
              </>
            )}
          </svg>
        )}
      </div>

      {/* Compact Strength Personal Bests Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--app-text,#111827)]">
            <Trophy size={15} className="text-[#D97706]" />
            <span>Strength Personal Bests</span>
          </div>
          <span className="text-[11px] font-medium text-[var(--app-text-muted,#9CA3AF)]">
            Auto-tracked
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 tabular-nums">
          {Object.values(personalBests).map((pb) => (
            <div
              key={pb.label}
              className="rounded-xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-2.5"
            >
              <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)] truncate">
                {pb.label}
              </p>
              <p className="text-sm font-extrabold text-[var(--app-text,#111827)] mt-0.5">
                {pb.value > 0
                  ? pb.weight
                    ? `${pb.value} ${pb.unit} @ ${pb.weight}kg`
                    : `${pb.value} ${pb.unit}`
                  : '—'}
              </p>
              {pb.date && (
                <p className="text-[10px] text-[var(--app-text-muted,#9CA3AF)] mt-0.5">
                  {pb.date}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Private On-Device Progress Vault Shortcut */}
      {showVaultShortcut && (
        <button
          type="button"
          onClick={() => setVaultOpen(true)}
          className="w-full text-left rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 flex items-center justify-between gap-3 hover:bg-[var(--app-subtle,#F8FAFC)] transition-colors shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <Lock size={17} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                {t('v4.vaultTitle')}
              </h3>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                {t('v4.vaultSub')}
              </p>
            </div>
          </div>
          <ChevronRight size={17} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
        </button>
      )}

      {/* Recent Body Weight History List */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5">
        <h3 className="text-sm font-extrabold text-[var(--app-text,#111827)]">
          Recent Weigh-Ins
        </h3>

        {orderedNewest.length === 0 ? (
          <p className="text-xs text-[var(--app-text-muted,#9CA3AF)] py-2">
            No weigh-ins recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--app-border,#EDF0F5)] rounded-xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] overflow-hidden">
            {orderedNewest.slice(0, 15).map((entry) => (
              <div
                key={entry.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 tabular-nums"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[#0D5BFF]">
                      {Number(entry.weight_kg).toFixed(1)} kg
                    </span>
                    <span className="text-xs font-medium text-[var(--app-text-secondary,#6B7280)]">
                      {entry.log_date}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate mt-0.5">
                      {entry.note}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteWeight?.(entry.id)}
                  aria-label={`Delete weigh-in on ${entry.log_date}`}
                  className="w-8 h-8 rounded-full bg-white border border-[#E8EDF5] text-[#6B7280] hover:text-rose-600 hover:border-rose-200 flex items-center justify-center shrink-0 transition-colors"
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
