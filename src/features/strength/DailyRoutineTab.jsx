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
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Daily Routine"
    >
      <div className="w-full max-w-md max-h-[86vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0D5BFF]">
              Personalize Schedule
            </p>
            <h3 className="text-lg font-extrabold tracking-tight text-[var(--app-text,#111827)]">
              Customize Daily Routine
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close customize routine modal"
            className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        {/* Add Custom Habit Form */}
        <form
          onSubmit={handleAddCustomHabit}
          className="rounded-2xl bg-[var(--app-subtle,#F1F4F9)] p-3.5 space-y-2.5"
        >
          <p className="text-xs font-bold text-[var(--app-text,#111827)]">
            Add Custom Habit
          </p>

          <div className="grid grid-cols-[112px_1fr] gap-2">
            <div>
              <label
                htmlFor="custom-habit-time"
                className="block text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] mb-1"
              >
                Time
              </label>
              <input
                id="custom-habit-time"
                type="time"
                value={time24}
                onChange={(e) => setTime24(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] px-2 text-xs font-semibold tabular-nums text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
              />
            </div>

            <div>
              <label
                htmlFor="custom-habit-title"
                className="block text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] mb-1"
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
                className="w-full min-h-[40px] rounded-xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] px-3 text-xs text-[var(--app-text,#111827)] placeholder:text-[var(--app-text-muted,#9CA3AF)] focus:outline-none focus:border-[#0D5BFF]"
              />
            </div>
          </div>

          <input
            type="text"
            maxLength={80}
            placeholder="Optional note (e.g., 500ml water + electrolytes)"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full min-h-[38px] rounded-xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] px-3 text-xs text-[var(--app-text,#111827)] placeholder:text-[var(--app-text-muted,#9CA3AF)] focus:outline-none focus:border-[#0D5BFF]"
          />

          {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}

          <button
            type="submit"
            className="w-full min-h-[40px] rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus size={14} />
            <span>Add to Timeline</span>
          </button>
        </form>

        {/* Custom Habits List */}
        {customItems.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-[var(--app-text-secondary,#6B7280)]">
              Your Custom Habits ({customItems.length})
            </p>
            <div className="space-y-1.5">
              {customItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-[#0D5BFF] tabular-nums">
                      {item.timeLabel}
                    </span>
                    <p className="text-xs font-bold text-[var(--app-text,#111827)] truncate">
                      {item.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomHabit(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="w-8 h-8 rounded-lg bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)] hover:text-rose-600 flex items-center justify-center shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Default Starter Template Items */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-[var(--app-text-secondary,#6B7280)]">
              Default Schedule Items
            </p>
            {(hiddenIds.length > 0 || customItems.length > 0) && (
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D5BFF]"
              >
                <RotateCcw size={11} />
                <span>Reset Default</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-[var(--app-border,#E8EDF5)] rounded-2xl border border-[var(--app-border,#E8EDF5)] overflow-hidden">
            {defaultItems.map((item) => {
              const isHidden = hiddenIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="px-3 py-2.5 flex items-center justify-between gap-2 bg-[var(--app-surface,#FFFFFF)]"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-[#0D5BFF] tabular-nums">
                      {item.timeLabel}
                    </span>
                    <p
                      className={`text-xs font-semibold truncate ${
                        isHidden
                          ? 'text-[var(--app-text-muted,#9CA3AF)] line-through'
                          : 'text-[var(--app-text,#111827)]'
                      }`}
                    >
                      {item.title}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleDefaultVisibility(item.id)}
                    aria-label={isHidden ? `Show ${item.title}` : `Hide ${item.title}`}
                    className={`min-h-[30px] px-2.5 rounded-full text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors ${
                      isHidden
                        ? 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)]'
                        : 'bg-[#EEF4FF] text-[#0D5BFF]'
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
          className="w-full h-11 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm transition-colors"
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

  const ringSize = 84;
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
      {/* Clean White Daily Habits & Nutrition Timeline Hero Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3.5">
        <div className="flex items-center gap-4">
          {/* Crisp Royal Blue Circular Progress Ring */}
          <div className="relative w-[84px] h-[84px] shrink-0 flex items-center justify-center">
            <svg width={ringSize} height={ringSize} className="-rotate-90">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#E8EDF5"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#0D5BFF"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.4s ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
              <span className="text-lg font-extrabold text-[var(--app-text,#111827)] leading-none">
                {percent}%
              </span>
              <span className="text-[10px] font-semibold text-[var(--app-text-secondary,#6B7280)] mt-0.5">
                {doneCount}/{totalCount}
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-[11px] font-bold">
                <Calendar size={11} />
                <span>{schedule.isWeekend ? 'Weekend Mode' : 'Weekday Mode'}</span>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold tabular-nums">
                <Flame size={11} className="text-rose-500" />
                <span>{t('v84.habitStreak', { count: streak })}</span>
              </span>
            </div>

            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight">
                Daily Habits &amp; Nutrition Timeline
              </h2>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5 flex items-center gap-1.5 tabular-nums">
                <Clock size={12} className="text-[#0D5BFF]" />
                <span>
                  {formattedDate} • {formattedTime}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Clean White / Light-Blue Action Pills */}
        <div className="pt-3 border-t border-[var(--app-border,#E8EDF5)] flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setBreatheOpen(true)}
            className="flex-1 min-h-[38px] px-3 rounded-full bg-[#EEF4FF] text-[#0D5BFF] hover:bg-[#E0ECFF] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            <Wind size={14} />
            <span>{t('v4.breatheBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="flex-1 min-h-[38px] px-3 rounded-full bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text,#111827)] hover:bg-[#E8EEF7] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            <SlidersHorizontal size={13} />
            <span>{t('strength.customizeRoutine')}</span>
          </button>
        </div>

        {(customCount > 0 || hiddenCount > 0) && (
          <p className="text-[11px] text-[var(--app-text-muted,#9CA3AF)]">
            Customized ({customCount} added, {hiddenCount} hidden)
          </p>
        )}
      </div>

      {/* Pure White Habit Checklist Rows */}
      {schedule.items.length === 0 ? (
        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-6 text-center space-y-3">
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
            All routine items are currently hidden. Customize your routine to show items or add your own habits.
          </p>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="px-4 py-2 rounded-full bg-[#0D5BFF] text-white text-xs font-bold"
          >
            Customize Routine
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {schedule.items.map((item) => {
            const isChecked = Boolean(completedMap[item.id]);
            const isHighlighted = highlightInfo.id === item.id;
            const Icon = getCategoryIcon(item.category);

            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-[var(--app-surface,#FFFFFF)] border p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors ${
                  isHighlighted
                    ? 'border-[#0D5BFF]'
                    : 'border-[var(--app-border,#E8EDF5)]'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Crisp Circular Tap-to-Complete Checkbox */}
                  <button
                    type="button"
                    onClick={() => {
                      triggerSetHaptic();
                      onToggleItem?.(item.id);
                    }}
                    aria-label={`Toggle ${item.title}`}
                    className={`mt-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30 ${
                      isChecked
                        ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                        : 'bg-[var(--app-surface,#FFFFFF)] border-[#CBD5E1] text-[var(--app-text-muted,#9CA3AF)] hover:border-[#0D5BFF]'
                    }`}
                  >
                    {isChecked ? <Check size={14} strokeWidth={3} /> : <Icon size={12} />}
                  </button>

                  {/* Content */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#0D5BFF] tabular-nums">
                          {item.timeLabel}
                        </span>
                        {item.isCustom && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[10px] font-bold text-[var(--app-text-secondary,#6B7280)]">
                            Custom
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isHighlighted && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-[10px] font-bold uppercase tracking-wide">
                            {highlightInfo.badge}
                          </span>
                        )}
                        {item.isStrengthSession && isChecked && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            Logged
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleItem?.(item.id)}
                      className="text-left w-full focus:outline-none"
                    >
                      <h3
                        className={`text-sm font-bold leading-snug transition-colors ${
                          isChecked
                            ? 'text-[var(--app-text-muted,#9CA3AF)] line-through'
                            : 'text-[var(--app-text,#111827)]'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5 leading-snug">
                        {item.subtitle}
                      </p>
                    </button>

                    {/* Quick Jump Actions */}
                    {item.actionLink && (
                      <div className="pt-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(item.actionLink.to)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-xs font-bold hover:bg-[#E0ECFF] transition-colors"
                        >
                          <span>{item.actionLink.label}</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    )}

                    {item.isStrengthSession && !isChecked && onJumpToStrength && (
                      <div className="pt-1.5">
                        <button
                          type="button"
                          onClick={onJumpToStrength}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-xs font-bold hover:bg-[#E0ECFF] transition-colors"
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
                        {item.timers.map((timerCfg) => (
                          <InlineBlockTimer
                            key={timerCfg.id}
                            title={timerCfg.label}
                            durationSeconds={timerCfg.seconds}
                            accent={timerCfg.tone === 'calm' ? 'cyan' : 'amber'}
                            tone={timerCfg.tone}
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

      {/* Guided Box Breathing & Cooldown Visualizer */}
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
