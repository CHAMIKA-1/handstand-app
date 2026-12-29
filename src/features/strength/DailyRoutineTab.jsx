import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Utensils,
  Wind,
  X,
} from 'lucide-react';
import {
  getCustomizedRoutineForDate,
  parseTime24,
} from './strengthData';
import { InlineBlockTimer } from './StrengthTimerControls';
import { triggerSetHaptic } from '../../lib/haptics';
import { useLanguage } from '../i18n/LanguageContext';

const BreathingVisualizerModal = lazy(() => import('../../components/wellness/BreathingVisualizerModal'));

function getLiveMinutes(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes();
}

function getCategoryIcon(category) {
  switch (category) {
    case 'diet':
      return Utensils;
    case 'strength':
      return Dumbbell;
    case 'mind':
      return Sparkles;
    case 'recovery':
      return Moon;
    default:
      return Sun;
  }
}

function CustomizeRoutineModal({
  open,
  defaultItems,
  prefs,
  onSavePrefs,
  onClose,
}) {
  const [time24, setTime24] = useState('08:00');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [formError, setFormError] = useState('');

  if (!open) return null;

  const hiddenIds = Array.isArray(prefs?.hiddenIds) ? prefs.hiddenIds : [];
  const customItems = Array.isArray(prefs?.customItems) ? prefs.customItems : [];

  const handleToggleDefaultVisibility = (itemId) => {
    const isHidden = hiddenIds.includes(itemId);
    const nextHidden = isHidden
      ? hiddenIds.filter((id) => id !== itemId)
      : [...hiddenIds, itemId];
    onSavePrefs?.({ ...prefs, hiddenIds: nextHidden, customItems });
  };

  const handleAddCustomHabit = (e) => {
    e.preventDefault();
    setFormError('');
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Please enter a habit title.');
      return;
    }

    const parsed = parseTime24(time24);
    const newItem = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      time24,
      timeLabel: parsed.timeLabel,
      startMin: parsed.startMin,
      endMin: parsed.endMin,
      title: cleanTitle,
      subtitle: subtitle.trim() || 'Personal daily habit',
      category: 'habit',
      isCustom: true,
    };

    onSavePrefs?.({
      ...prefs,
      hiddenIds,
      customItems: [...customItems, newItem],
    });
    setTitle('');
    setSubtitle('');
  };

  const handleDeleteCustomHabit = (itemId) => {
    onSavePrefs?.({
      ...prefs,
      hiddenIds,
      customItems: customItems.filter((item) => item.id !== itemId),
    });
  };

  const handleResetDefaults = () => {
    onSavePrefs?.({ hiddenIds: [], customItems: [] });
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/84 backdrop-blur-md flex items-end sm:items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Daily Routine"
    >
      <div className="w-full max-w-md max-h-[85vh] overflow-y-auto strength-card rounded-3xl p-4 sm:p-5 border border-cyan-500/35 space-y-4 celebration-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <SlidersHorizontal size={11} />
              <span>Personalize Your Schedule</span>
            </p>
            <h3 className="text-base font-black text-zinc-50 mt-0.5">
              Customize Daily Routine
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close customize routine modal"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
          >
            <X size={15} />
          </button>
        </div>

        {/* Add Custom Habit Form */}
        <form
          onSubmit={handleAddCustomHabit}
          className="rounded-2xl bg-[#070C16]/90 border border-white/10 p-3.5 space-y-2.5"
        >
          <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#F59E0B]">
            Add Custom Habit
          </p>

          <div className="grid grid-cols-[112px_1fr] gap-2">
            <div>
              <label
                htmlFor="custom-habit-time"
                className="block text-[10px] font-mono text-zinc-400 mb-1"
              >
                Time
              </label>
              <input
                id="custom-habit-time"
                type="time"
                value={time24}
                onChange={(e) => setTime24(e.target.value)}
                className="w-full min-h-[38px] rounded-xl bg-zinc-950 border border-white/15 px-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label
                htmlFor="custom-habit-title"
                className="block text-[10px] font-mono text-zinc-400 mb-1"
              >
                Habit Title
              </label>
              <input
                id="custom-habit-title"
                type="text"
                maxLength={60}
                placeholder="e.g., Protein Shake / 10k Steps"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[38px] rounded-xl bg-zinc-950 border border-white/15 px-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          <input
            type="text"
            maxLength={80}
            placeholder="Optional note (e.g., 500ml water + electrolytes)"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full min-h-[36px] rounded-xl bg-zinc-950 border border-white/10 px-2.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/60"
          />

          {formError && (
            <p className="text-[11px] text-rose-300">{formError}</p>
          )}

          <button
            type="submit"
            className="w-full min-h-[38px] rounded-xl bg-gradient-to-r from-[#F97316] to-[#F59E0B] text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-1.5 hover:brightness-105 transition-all"
          >
            <Plus size={14} />
            <span>Add to My Timeline</span>
          </button>
        </form>

        {/* Custom Habits List */}
        {customItems.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
              Your Custom Habits ({customItems.length})
            </p>
            <div className="space-y-1.5">
              {customItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#090F1A] border border-amber-500/30 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono font-bold text-cyan-300">
                      {item.timeLabel}
                    </span>
                    <p className="text-xs font-bold text-zinc-100 truncate">
                      {item.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomHabit(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-rose-400 hover:border-rose-500/40 flex items-center justify-center shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Default Starter Template Items (Hide / Unhide) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
              Starter Schedule Items (Show / Hide)
            </p>
            {(hiddenIds.length > 0 || customItems.length > 0) && (
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-cyan-300 hover:text-cyan-200"
              >
                <RotateCcw size={10} />
                <span>Reset Default</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#070C16]/85 border border-white/10 overflow-hidden">
            {defaultItems.map((item) => {
              const isHidden = hiddenIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono text-cyan-300/85">
                      {item.timeLabel}
                    </span>
                    <p
                      className={`text-xs font-semibold truncate ${
                        isHidden ? 'text-zinc-500 line-through' : 'text-zinc-100'
                      }`}
                    >
                      {item.title}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleDefaultVisibility(item.id)}
                    aria-label={isHidden ? `Show ${item.title}` : `Hide ${item.title}`}
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 transition-all ${
                      isHidden
                        ? 'bg-zinc-900 border-white/10 text-zinc-500 hover:text-zinc-200'
                        : 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200'
                    }`}
                  >
                    {isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
                    <span>{isHidden ? 'Hidden' : 'Shown'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-100 font-bold text-xs transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

export function DailyRoutineTab({
  todayLog,
  streak = 0,
  routinePrefs,
  onToggleItem,
  onSaveRoutinePrefs,
  onJumpToStrength,
}) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [nowDate, setNowDate] = useState(() => new Date());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [breatheOpen, setBreatheOpen] = useState(false);

  // Refresh live clock every 30s so NOW / UP NEXT highlight & midnight date rollover stay live
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowDate(new Date());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const schedule = useMemo(
    () => getCustomizedRoutineForDate(nowDate, routinePrefs),
    [nowDate, routinePrefs]
  );
  const completedMap = todayLog?.completed_items || {};

  const { doneCount, totalCount, percent } = useMemo(() => {
    const total = schedule.items.length || 1;
    const done = schedule.items.filter((item) => Boolean(completedMap[item.id])).length;
    return {
      doneCount: done,
      totalCount: total,
      percent: Math.round((done / total) * 100),
    };
  }, [schedule.items, completedMap]);

  // Determine active NOW block or UP NEXT block based on local device time
  const highlightInfo = useMemo(() => {
    const nowMin = getLiveMinutes(nowDate);
    const activeItem = schedule.items.find(
      (item) => nowMin >= item.startMin && nowMin < item.endMin
    );
    if (activeItem) {
      return { id: activeItem.id, badge: 'NOW' };
    }
    const nextItem = schedule.items.find((item) => item.startMin > nowMin);
    if (nextItem) {
      return { id: nextItem.id, badge: 'UP NEXT' };
    }
    const lastItem = schedule.items[schedule.items.length - 1];
    return lastItem ? { id: lastItem.id, badge: 'WIND DOWN' } : { id: null, badge: '' };
  }, [nowDate, schedule.items]);

  // SVG completion ring geometry
  const ringSize = 86;
  const strokeWidth = 7;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percent / 100) * circumference;

  const formattedDate = nowDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const formattedTime = nowDate.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  const customCount = Array.isArray(routinePrefs?.customItems)
    ? routinePrefs.customItems.length
    : 0;
  const hiddenCount = Array.isArray(routinePrefs?.hiddenIds)
    ? routinePrefs.hiddenIds.length
    : 0;

  return (
    <div className="space-y-4">
      {/* Top Completion Ring + Streak + Mode Hero Card */}
      <div className="strength-card rounded-2xl p-4 border border-cyan-500/30 space-y-3">
        <div className="flex items-center gap-4">
          {/* Glowing SVG Progress Ring */}
          <div className="relative w-[86px] h-[86px] shrink-0 flex items-center justify-center">
            <svg width={ringSize} height={ringSize} className="-rotate-90">
              <defs>
                <linearGradient id="routineRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F97316" />
                  <stop offset="50%" stopColor="#EC4899" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="url(#routineRingGrad)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{
                  transition: 'stroke-dashoffset 0.5s ease',
                  filter: 'drop-shadow(0 0 8px rgba(6,182,212,0.55))',
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-mono font-black text-zinc-50 leading-none">
                {percent}%
              </span>
              <span className="text-[9px] font-mono text-zinc-400 mt-0.5">
                {doneCount}/{totalCount}
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  schedule.isWeekend
                    ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                    : 'bg-amber-500/15 border-amber-500/45 text-amber-300'
                }`}
              >
                <Calendar size={10} />
                <span>
                  {schedule.isWeekend ? 'Weekend Mode — 8:00 AM Wake' : 'Weekday Mode'}
                </span>
              </span>
            </div>

            <div>
              <h2 className="text-sm font-extrabold text-zinc-50 leading-tight">
                Daily Habits &amp; Nutrition Timeline
              </h2>
              <p className="text-[11px] font-mono text-zinc-400 mt-0.5 flex items-center gap-1.5">
                <Clock size={11} className="text-cyan-400" />
                <span>
                  {formattedDate} • {formattedTime}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#090F18] border border-amber-500/30 text-[11px] font-mono font-bold text-[#F59E0B]">
                <Flame size={12} />
                <span>{streak}d Streak</span>
              </span>
              <span className="text-[10px] text-zinc-500">Resets daily at midnight</span>
            </div>
          </div>
        </div>

        {/* Customize Routine + Guided Box Breathing Row */}
        <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setBreatheOpen(true)}
            className="min-h-[34px] px-3 rounded-xl bg-violet-500/15 border border-violet-400/45 text-violet-200 hover:bg-violet-500/25 text-[11px] font-bold flex items-center gap-1.5 transition-all"
          >
            <Wind size={12} />
            <span>{t('v4.breatheBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="min-h-[34px] px-3 rounded-xl bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/25 text-[11px] font-bold flex items-center gap-1.5 shrink-0 transition-all"
          >
            <SlidersHorizontal size={12} />
            <span>{t('strength.customizeRoutine')}</span>
          </button>
        </div>
        {(customCount > 0 || hiddenCount > 0) && (
          <p className="text-[10px] text-zinc-500">
            Customized ({customCount} added, {hiddenCount} hidden)
          </p>
        )}
      </div>

      {/* Live Timeline Checklist */}
      {schedule.items.length === 0 ? (
        <div className="strength-card rounded-2xl p-6 text-center border border-white/10 space-y-3">
          <p className="text-xs text-zinc-400">
            All routine items are currently hidden. Customize your routine to show items or add your own habits.
          </p>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-bold"
          >
            Customize Routine
          </button>
        </div>
      ) : (
        <div className="relative space-y-2.5">
          {schedule.items.map((item) => {
            const isChecked = Boolean(completedMap[item.id]);
            const isHighlighted = highlightInfo.id === item.id;
            const Icon = getCategoryIcon(item.category);

            return (
              <div
                key={item.id}
                className={`strength-card rounded-2xl p-3.5 border transition-all ${
                  isHighlighted
                    ? 'border-cyan-400/75 shadow-[0_0_24px_rgba(6,182,212,0.22)] ring-1 ring-amber-400/30'
                    : isChecked
                      ? 'border-amber-500/35 bg-[#0E1622]/75'
                      : 'border-white/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* 1-Tap Check Button */}
                  <button
                    type="button"
                    onClick={() => {
                      triggerSetHaptic();
                      onToggleItem?.(item.id);
                    }}
                    aria-label={`Toggle ${item.title}`}
                    className={`mt-0.5 w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition-all active:scale-90 ${
                      isChecked
                        ? 'bg-gradient-to-br from-[#F97316] to-[#F59E0B] border-amber-300 text-zinc-950 shadow-[0_0_14px_rgba(245,158,11,0.5)] set-check-pop'
                        : 'bg-zinc-900/90 border-white/20 text-zinc-500 hover:border-cyan-400/60'
                    }`}
                  >
                    {isChecked ? <Check size={15} strokeWidth={3} /> : <Icon size={13} />}
                  </button>

                  {/* Content */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono font-bold text-cyan-300">
                          {item.timeLabel}
                        </span>
                        {item.isCustom && (
                          <span className="px-1.5 py-[1px] rounded bg-fuchsia-500/15 border border-fuchsia-400/40 text-[9px] font-mono font-bold text-fuchsia-200">
                            CUSTOM
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isHighlighted && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/25 to-cyan-500/25 border border-cyan-400/60 text-[9px] font-mono font-black uppercase tracking-wider text-amber-200 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-300" />
                            <span>{highlightInfo.badge}</span>
                          </span>
                        )}
                        {item.isStrengthSession && isChecked && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[9px] font-mono font-bold text-emerald-300">
                            LOGGED ✓
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleItem?.(item.id)}
                      className="text-left w-full"
                    >
                      <h3
                        className={`text-sm font-bold leading-snug transition-colors ${
                          isChecked ? 'text-zinc-400 line-through decoration-amber-400/60' : 'text-zinc-100'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                        {item.subtitle}
                      </p>
                    </button>

                    {/* Quick Jump Actions */}
                    {item.actionLink && (
                      <div className="pt-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(item.actionLink.to)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-xs font-bold hover:bg-emerald-500/25 transition-all"
                        >
                          <span>{item.actionLink.label}</span>
                        </button>
                      </div>
                    )}

                    {item.isStrengthSession && !isChecked && onJumpToStrength && (
                      <div className="pt-1.5">
                        <button
                          type="button"
                          onClick={onJumpToStrength}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-300 text-xs font-bold hover:bg-amber-500/25 transition-all"
                        >
                          <span>Open Strength Workout</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    )}

                    {/* Inline Routine Countdown Timers (5m Meditation / 6m Face Exercise) */}
                    {Array.isArray(item.timers) && item.timers.length > 0 && (
                      <div
                        className={`pt-2 grid gap-2 ${
                          item.timers.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        {item.timers.map((t) => (
                          <InlineBlockTimer
                            key={t.id}
                            title={t.label}
                            durationSeconds={t.seconds}
                            accent={t.tone === 'calm' ? 'cyan' : 'amber'}
                            tone={t.tone}
                            compact
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Per-User Customize Routine Modal */}
      <CustomizeRoutineModal
        open={customizeOpen}
        defaultItems={schedule.defaultItems}
        prefs={routinePrefs}
        onSavePrefs={onSaveRoutinePrefs}
        onClose={() => setCustomizeOpen(false)}
      />

      {/* Guided Box Breathing & Cooldown Visualizer (lazy-loaded on tap) */}
      {breatheOpen && (
        <Suspense fallback={null}>
          <BreathingVisualizerModal
            open={true}
            initialMode="box"
            onClose={() => setBreatheOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
