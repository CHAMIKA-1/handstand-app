import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from './UserAppProfileContext';
import { useTheme } from '../../context/ThemeContext';
import { getDayInfo, toLocalDateString } from '../progression/progression';
import { getFreestandingHolds, getWorkoutCheckins } from '../health/trackingRepo';
import {
  addBodyWeightLog,
  fetchBodyWeightLogs,
  fetchDailyRoutineHistory,
  fetchStrengthCycleState,
  fetchStrengthWorkoutLogs,
  resetStrengthOnlyForUser,
} from '../strength/strengthRepo';
import { fetchStrengthProgression } from '../strength/strengthProgressionRepo';
import { computeUserAchievements } from '../achievements/achievementsEngine';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import {
  activateStreakFreezeForToday,
  getExpressWorkoutLogs,
  getStreakFreezeState,
} from '../gamification/streakFreeze';
import { AchievementBadgesGrid } from '../../components/profile/AchievementBadgesGrid';
import { AthleteRankCard } from '../../components/profile/AthleteRankCard';
import { StreakFreezePill } from '../../components/gamification/StreakFreezeModal';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfileSettingsCard } from './ProfileSettingsCard';
import { useLanguage } from '../i18n/LanguageContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useToast } from '../../components/common/ToastContext';
import { BrandLogo } from '../navigation/BrandLogo';
import { IOSInstallModal } from '../navigation/PWAInstallBanner';
import { isAdminUser } from '../admin/adminAuth';
import {
  isVoiceCoachSupported,
  setVoiceCoachEnabled,
  speakTestVoiceCue,
} from '../../lib/voiceCoach';
import { triggerSetHaptic } from '../../lib/haptics';
import { computeUnifiedActivityStats } from '../../lib/activityStats';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  Download,
  Dumbbell,
  Flame,
  Globe,
  HelpCircle,
  History,
  Loader2,
  LogOut,
  Mic,
  Moon,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Settings,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Timer,
  TriangleAlert,
  Trophy,
  X,
} from 'lucide-react';

const HelpSafetyModal = lazy(() => import('../../components/onboarding/HelpSafetyModal'));
const StreakFreezeModal = lazy(() => import('../../components/gamification/StreakFreezeModal'));

const BMI_THRESHOLDS = [15, 16, 18.5, 25, 30, 35, 40];

const BMI_SEGMENTS = [
  { label: 'Severely Underweight', color: '#4F46E5' },
  { label: 'Underweight', color: '#3B82F6' },
  { label: 'Healthy weight', color: '#2DD4BF' },
  { label: 'Overweight', color: '#FACC15' },
  { label: 'Obese I', color: '#FB923C' },
  { label: 'Obese II', color: '#F43F5E' },
];

const BMI_TICKS = BMI_THRESHOLDS.map((num, idx) => ({
  val: String(num),
  pct: (idx / (BMI_THRESHOLDS.length - 1)) * 100,
}));

/**
 * Piece-wise linear interpolation mapping any BMI value cleanly onto
 * the 6 equal-width colored segments [15, 16, 18.5, 25, 30, 35, 40]
 * so tick labels never overlap while the pointer remains mathematically exact.
 */
function computeBmiPointerPct(bmi) {
  if (!Number.isFinite(bmi) || bmi <= 0) return 42;
  if (bmi <= BMI_THRESHOLDS[0]) return 1.5;
  const lastIdx = BMI_THRESHOLDS.length - 1;
  if (bmi >= BMI_THRESHOLDS[lastIdx]) return 98.5;
  const segSpan = 100 / lastIdx;
  for (let i = 0; i < lastIdx; i += 1) {
    const low = BMI_THRESHOLDS[i];
    const high = BMI_THRESHOLDS[i + 1];
    if (bmi >= low && bmi <= high) {
      const ratio = (bmi - low) / (high - low);
      return Math.max(1.5, Math.min(98.5, (i + ratio) * segSpan));
    }
  }
  return 50;
}

function getBmiCategory(bmi) {
  if (!Number.isFinite(bmi) || bmi <= 0) {
    return { label: 'Set height & weight', dotColor: '#9CA3AF', textColor: 'text-[var(--app-text-secondary,#6B7280)]' };
  }
  if (bmi < 16) return { label: 'Severely underweight', dotColor: '#4F46E5', textColor: 'text-indigo-600' };
  if (bmi < 18.5) return { label: 'Underweight', dotColor: '#3B82F6', textColor: 'text-blue-600' };
  if (bmi < 25) return { label: 'Healthy weight', dotColor: '#10B981', textColor: 'text-emerald-600' };
  if (bmi < 30) return { label: 'Overweight', dotColor: '#EAB308', textColor: 'text-amber-600' };
  if (bmi < 35) return { label: 'Moderately obese', dotColor: '#F97316', textColor: 'text-orange-600' };
  return { label: 'Severely obese', dotColor: '#F43F5E', textColor: 'text-rose-600' };
}

function formatFeetInches(cm) {
  const num = Number(cm);
  if (!Number.isFinite(num) || num <= 0) return '--';
  const totalIn = Math.round(num / 2.54);
  const ft = Math.floor(totalIn / 12);
  const inches = totalIn % 12;
  return `${ft} ft ${inches} in`;
}

function formatMonthTitle(year, monthIdx) {
  const d = new Date(year, monthIdx, 1);
  return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function ResetProgressModal({ open, mode = 'handstand', resetting, onConfirm, onClose }) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  const isFullReset = mode === 'full';
  const isStrengthReset = mode === 'strength';

  const modalTitle = isFullReset
    ? 'Full Fresh Start (Reset All)?'
    : isStrengthReset
      ? 'Reset Strength to Level 1 Day 1?'
      : 'Reset Handstand to Day 1?';

  const modalSubtitle = isFullReset
    ? 'Handstand + Strength + Routine + Bulk'
    : isStrengthReset
      ? '6-Level Strength Program Only'
      : 'Handstand Program Only';

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
    >
      <div className="relative w-full max-w-sm rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl p-5 space-y-4">
        <button
          type="button"
          onClick={onClose}
          disabled={resetting}
          aria-label="Close reset confirmation"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <TriangleAlert size={22} strokeWidth={2} />
          </div>
          <div>
            <h3 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight">
              {modalTitle}
            </h3>
            <p className="text-xs font-medium text-rose-600 mt-0.5">{modalSubtitle}</p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs leading-relaxed">
          <div className="rounded-2xl bg-rose-50/75 border border-rose-200/80 p-3.5 space-y-1">
            <p className="font-bold text-rose-700">What will reset:</p>
            {isFullReset ? (
              <p className="text-[var(--app-text-secondary,#6B7280)]">
                Resets your <strong>6-Month Handstand</strong> progress (Day 1, logs, holds, streak) AND your <strong>6-Level Strength</strong> progression, <strong>Daily Routine</strong>, and <strong>Weight logs</strong>.
              </p>
            ) : isStrengthReset ? (
              <p className="text-[var(--app-text-secondary,#6B7280)]">
                Returns your <strong>6-Level Strength Program</strong> to <strong>Level 1, Day 1 — Push</strong> and clears Strength session logs.
              </p>
            ) : (
              <p className="text-[var(--app-text-secondary,#6B7280)]">
                Returns your <strong>6-Month Handstand</strong> program to <strong>Phase 1, Week 1, Day 1</strong> and resets Handstand streak to 0.
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-emerald-50/75 border border-emerald-200/80 p-3.5 space-y-1">
            <p className="font-bold text-emerald-700">What stays safe:</p>
            {isFullReset ? (
              <p className="text-[var(--app-text-secondary,#6B7280)]">
                You stay signed in with your photo, display name, My Gear weights, preferences, and Private Vault photos intact.
              </p>
            ) : isStrengthReset ? (
              <p className="text-[var(--app-text-secondary,#6B7280)]">
                Handstand progress, My Gear weights, Daily Routine, Weight logs, and Private Vault stay untouched.
              </p>
            ) : (
              <p className="text-[var(--app-text-secondary,#6B7280)]">
                6-Level Strength progress, My Gear, Daily Routine, Weight logs, and profile settings stay untouched.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={resetting}
            className="min-h-[44px] rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-sm hover:opacity-90 transition-opacity"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={resetting}
            className="min-h-[44px] rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {resetting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Resetting...</span>
              </>
            ) : (
              <>
                <RotateCcw size={14} />
                <span>
                  {isFullReset
                    ? 'Reset All'
                    : isStrengthReset
                      ? 'Reset Strength'
                      : 'Reset Handstand'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

function WeightLogModal({ open, initialWeightKg, unit, onSave, onClose }) {
  const [inputVal, setInputVal] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const baseKg = Number(initialWeightKg) || 68;
    const display = unit === 'lbs' ? (baseKg * 2.20462).toFixed(1) : baseKg.toFixed(1);
    setInputVal(display);
    setNote('');
  }, [open, initialWeightKg, unit]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = Number(inputVal);
    if (!Number.isFinite(num) || num <= 0) return;
    const kg = unit === 'lbs' ? Number((num / 2.20462).toFixed(2)) : Number(num.toFixed(2));
    setSaving(true);
    try {
      await onSave(kg, note.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const content = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Log body weight"
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl p-5 space-y-4">
        <div className="flex justify-center sm:hidden -mt-1.5 -mb-1">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight text-[var(--app-text,#111827)]">
              Log Weight
            </h3>
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
              Updates your Weight chart &amp; live BMI immediately
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
              Weight ({unit})
            </label>
            <input
              type="number"
              step="0.1"
              min="25"
              max="500"
              required
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="w-full h-12 rounded-2xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-4 text-xl font-extrabold tabular-nums text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
              Optional Note
            </label>
            <input
              type="text"
              maxLength={60}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Morning fasted weigh-in"
              className="w-full h-11 rounded-2xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3.5 text-sm text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-12 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-12 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Plus size={16} />}
              <span>{saving ? 'Saving...' : 'Save Entry'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}

function BmiEditModal({ open, initialHeightCm, initialWeightKg, onSave, onClose }) {
  const [heightInput, setHeightInput] = useState('170');
  const [weightInput, setWeightInput] = useState('68');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setHeightInput(String(Math.round(Number(initialHeightCm) || 170)));
    setWeightInput(String(Number(initialWeightKg) ? Number(initialWeightKg).toFixed(1) : '68.0'));
  }, [open, initialHeightCm, initialWeightKg]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const hCm = Number(heightInput) || 170;
  const wKg = Number(weightInput) || 68;
  const previewBmi = hCm > 80 && wKg > 20 ? Number((wKg / ((hCm / 100) * (hCm / 100))).toFixed(1)) : 0;
  const previewCat = getBmiCategory(previewBmi);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!Number.isFinite(hCm) || hCm < 100 || hCm > 240) return;
    if (!Number.isFinite(wKg) || wKg < 25 || wKg > 300) return;
    setSaving(true);
    try {
      await onSave(Math.round(hCm), Number(wKg.toFixed(1)));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const content = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Height and Weight for BMI"
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl p-5 space-y-4">
        <div className="flex justify-center sm:hidden -mt-1.5 -mb-1">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight text-[var(--app-text,#111827)]">
              Edit Body Metrics
            </h3>
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
              Height &amp; weight calculate your live BMI gauge
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
                Height (cm)
              </label>
              <input
                type="number"
                step="1"
                min="100"
                max="240"
                required
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                className="w-full h-12 rounded-2xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3.5 text-lg font-extrabold tabular-nums text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
              />
              <p className="text-[11px] text-[var(--app-text-muted,#9CA3AF)] tabular-nums">
                {formatFeetInches(hCm)}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
                Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="25"
                max="300"
                required
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full h-12 rounded-2xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3.5 text-lg font-extrabold tabular-nums text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
              />
              <p className="text-[11px] text-[var(--app-text-muted,#9CA3AF)] tabular-nums">
                {(wKg * 2.20462).toFixed(1)} lbs
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--app-subtle,#F1F4F9)] px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
              Preview BMI
            </span>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tabular-nums text-[var(--app-text,#111827)]">
                {previewBmi || '--'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: previewCat.dotColor }}
                />
                <span className={previewCat.textColor}>{previewCat.label}</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-12 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-12 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : null}
              <span>{saving ? 'Saving...' : 'Save Metrics'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}

export function ProfileScreen() {
  const { user, profile, session, signOut, updateProfile, recordBodyMetric } = useAuth();
  const { showToast } = useToast();
  const { lang, setLang, t } = useLanguage();
  const { isDark, themeMode, setThemeMode } = useTheme();
  const {
    appProfile,
    updateAppProfile,
    uploadAvatar,
    removeAvatar,
    openQuickTour,
    openSetupWizard,
  } = useUserAppProfile();
  const {
    progression,
    unlockedDay,
    completedDays,
    workoutLogs,
    phaseTestResults,
    refreshProgression,
    resetHandstandToDayOne,
    resetEverythingToDayOne,
  } = useProgression();
  const {
    isInstallable,
    isInstalled,
    installApp,
    isIOS,
    showIOSGuide,
    setShowIOSGuide,
  } = usePWAInstall();

  const [resetModalMode, setResetModalMode] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [activatingFreeze, setActivatingFreeze] = useState(false);

  // V8 Report / Settings interactive UI states
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [showHistory, setShowHistory] = useState(false);
  const [weightUnit, setWeightUnit] = useState('kg');
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [bmiModalOpen, setBmiModalOpen] = useState(false);
  const [workoutSettingsOpen, setWorkoutSettingsOpen] = useState(false);
  const [ttsStatusText, setTtsStatusText] = useState('');

  const [badgeData, setBadgeData] = useState({
    holds: [],
    strengthLogs: [],
    routineHistory: [],
    expressLogs: [],
    weightLogs: [],
    strengthUnlockedDay: 1,
    strengthLevel: 1,
  });

  useEffect(() => {
    let active = true;
    const loadBadgeStats = () => {
      if (!user?.id) {
        setBadgeData({
          holds: [],
          strengthLogs: [],
          routineHistory: [],
          expressLogs: [],
          weightLogs: [],
          strengthUnlockedDay: 1,
          strengthLevel: 1,
        });
        return;
      }
      Promise.all([
        getFreestandingHolds(user.id).catch(() => []),
        fetchStrengthWorkoutLogs(user.id, 120).catch(() => []),
        fetchDailyRoutineHistory(user.id, 60).catch(() => ({ history: [] })),
        fetchStrengthProgression(user.id).catch(() => null),
        fetchBodyWeightLogs(user.id).catch(() => []),
      ]).then(([holds, strengthLogs, routineRes, strProg, weightLogs]) => {
        if (!active) return;
        setBadgeData({
          holds: Array.isArray(holds) ? holds : [],
          strengthLogs: Array.isArray(strengthLogs) ? strengthLogs : [],
          routineHistory: Array.isArray(routineRes?.history) ? routineRes.history : [],
          expressLogs: getExpressWorkoutLogs(user.id),
          weightLogs: Array.isArray(weightLogs) ? weightLogs : [],
          strengthUnlockedDay: Number(strProg?.unlocked_day) || 1,
          strengthLevel: Number(strProg?.current_level) || 1,
        });
      });
    };

    loadBadgeStats();
    if (typeof window !== 'undefined') {
      window.addEventListener('handstand-progression-updated', loadBadgeStats);
      window.addEventListener('strength-data-reset', loadBadgeStats);
      window.addEventListener('strength-progression-updated', loadBadgeStats);
    }
    return () => {
      active = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('handstand-progression-updated', loadBadgeStats);
        window.removeEventListener('strength-data-reset', loadBadgeStats);
        window.removeEventListener('strength-progression-updated', loadBadgeStats);
      }
    };
  }, [user?.id]);

  const achievements = useMemo(
    () =>
      computeUserAchievements({
        unlockedDay,
        currentPhase: progression?.current_phase || 1,
        completedDaysCount: completedDays.length,
        handstandStreak: progression?.current_streak || 0,
        holds: badgeData.holds,
        strengthWorkoutLogs: badgeData.strengthLogs,
        routineHistory: badgeData.routineHistory,
      }),
    [unlockedDay, progression?.current_phase, progression?.current_streak, completedDays.length, badgeData]
  );

  const xpState = useMemo(
    () =>
      computeAthleteXpAndRank({
        completedDaysCount: completedDays.length,
        strengthLogs: badgeData.strengthLogs,
        routineHistory: badgeData.routineHistory,
        holds: badgeData.holds,
        expressLogs: badgeData.expressLogs,
      }),
    [completedDays.length, badgeData]
  );

  const freezeState = useMemo(
    () => getStreakFreezeState(appProfile, user?.id),
    [appProfile, user?.id]
  );

  const todayStr = toLocalDateString();

  // Unified Single Source of Truth for Workouts, Kcal, Minutes, Calendar dots, Streak & History
  const activitySummary = useMemo(() => {
    const unified = computeUnifiedActivityStats({
      workoutLogs,
      strengthLogs: badgeData.strengthLogs,
      expressLogs: badgeData.expressLogs,
      completedDays,
      progression,
      frozenDates: freezeState?.frozenDates,
    });
    return {
      dateSet: unified.activeDateSet,
      recent: unified.recentSessions,
      totalWorkouts: unified.totalWorkouts,
      totalKcal: unified.totalKcal,
      totalMinutes: unified.totalMinutes,
      currentStreak: unified.currentStreak,
      personalBestStreak: unified.personalBestStreak,
      trainedToday: unified.trainedToday,
      weeklyMinutes: unified.weeklyMinutes,
      weeklyTotalMinutes: unified.weeklyTotalMinutes,
    };
  }, [workoutLogs, badgeData.strengthLogs, badgeData.expressLogs, completedDays, progression, freezeState?.frozenDates]);

  const longestHoldSec = useMemo(() => {
    const fromRows = (badgeData.holds || []).reduce((max, h) => {
      const sec =
        Number(h?.duration_sec) ||
        (Number(h?.duration_ms) ? Number(h.duration_ms) / 1000 : 0);
      return Math.max(max, Number.isFinite(sec) ? sec : 0);
    }, 0);
    let stored = 0;
    if (user?.id && typeof window !== 'undefined' && window.localStorage) {
      try {
        stored = Number(window.localStorage.getItem(`v8_longest_hold_sec_${user.id}`)) || 0;
      } catch {
        stored = 0;
      }
    }
    return Number(Math.max(fromRows, stored).toFixed(1));
  }, [badgeData.holds, user?.id]);

  const maxWeeklyBarMin = useMemo(() => {
    const maxVal = Math.max(...(activitySummary.weeklyMinutes || []).map((d) => d.minutes), 0);
    return Math.max(30, maxVal);
  }, [activitySummary.weeklyMinutes]);

  const trainedToday = activitySummary.trainedToday;

  // Calendar grid cells for selected month
  const calendarCells = useMemo(() => {
    const { year, month } = calendarMonth;
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push({ empty: true, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      const iso = `${year}-${mm}-${dd}`;
      cells.push({
        empty: false,
        key: iso,
        dayNum: d,
        iso,
        completed: activitySummary.dateSet.has(iso),
        isToday: iso === todayStr,
      });
    }
    return cells;
  }, [calendarMonth, activitySummary.dateSet, todayStr]);

  // Weight tracker metrics & minimalist SVG polyline data
  const weightSummary = useMemo(() => {
    const logs = Array.isArray(badgeData.weightLogs) ? badgeData.weightLogs : [];
    const fallbackWeight = Number(profile?.weight_kg) || 0;
    const latestKg = logs.length > 0 ? Number(logs[logs.length - 1].weight_kg) : fallbackWeight;
    const allKg = logs.map((l) => Number(l.weight_kg)).filter((v) => Number.isFinite(v) && v > 0);
    if (allKg.length === 0 && fallbackWeight > 0) allKg.push(fallbackWeight);
    const heaviestKg = allKg.length > 0 ? Math.max(...allKg) : 0;
    const lightestKg = allKg.length > 0 ? Math.min(...allKg) : 0;

    // Chart points (last 10 entries)
    const chartSlice = logs.slice(-10);
    const width = 280;
    const height = 88;
    const padX = 16;
    const padTop = 22;
    const padBottom = 14;
    let points = [];
    if (chartSlice.length > 0) {
      const vals = chartSlice.map((l) => Number(l.weight_kg));
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const range = Math.max(1, maxV - minV);
      points = chartSlice.map((entry, idx) => {
        const x =
          chartSlice.length === 1
            ? width / 2
            : padX + (idx / (chartSlice.length - 1)) * (width - padX * 2);
        const y =
          padTop + (1 - (Number(entry.weight_kg) - minV) / range) * (height - padTop - padBottom);
        return {
          x: Number(x.toFixed(1)),
          y: Number(y.toFixed(1)),
          kg: Number(entry.weight_kg),
          date: entry.log_date,
        };
      });
    } else if (fallbackWeight > 0) {
      points = [{ x: width / 2, y: height / 2 + 4, kg: fallbackWeight, date: todayStr }];
    }

    return {
      logsCount: logs.length,
      latestKg,
      heaviestKg,
      lightestKg,
      points,
      polyline: points.map((p) => `${p.x},${p.y}`).join(' '),
    };
  }, [badgeData.weightLogs, profile?.weight_kg, todayStr]);

  const formatWeight = (kg) => {
    if (!Number.isFinite(kg) || kg <= 0) return '--';
    if (weightUnit === 'lbs') return `${(kg * 2.20462).toFixed(1)} lbs`;
    return `${kg.toFixed(1)} kg`;
  };

  // BMI calculation & pointer position (15 → 40)
  const heightCm = Number(profile?.height_cm) || 170;
  const activeWeightKg = weightSummary.latestKg || Number(profile?.weight_kg) || 68;
  const bmiValue = useMemo(() => {
    if (!heightCm || !activeWeightKg) return 0;
    const hM = heightCm / 100;
    return Number((activeWeightKg / (hM * hM)).toFixed(1));
  }, [heightCm, activeWeightKg]);

  const bmiCategory = getBmiCategory(bmiValue);
  const bmiPointerPct = computeBmiPointerPct(bmiValue);

  const handleSaveWeightLog = async (kg, note) => {
    if (!user?.id) return;
    try {
      const res = await addBodyWeightLog(user.id, {
        weightKg: kg,
        logDate: todayStr,
        note,
      });
      if (typeof updateProfile === 'function') {
        await updateProfile({ weight_kg: kg }).catch(() => {});
      }
      if (typeof recordBodyMetric === 'function') {
        await recordBodyMetric({ height_cm: heightCm, weight_kg: kg }).catch(() => {});
      }
      setBadgeData((prev) => ({
        ...prev,
        weightLogs: Array.isArray(res?.logs) ? res.logs : prev.weightLogs,
      }));
      triggerSetHaptic();
      showToast({
        type: 'success',
        title: 'Weight Logged',
        message: `${formatWeight(kg)} saved to your Report & BMI.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could Not Save Weight',
        message: err?.message || 'Unable to save weight log.',
      });
    }
  };

  const handleSaveBmiMetrics = async (nextHeightCm, nextWeightKg) => {
    if (!user?.id) return;
    try {
      if (typeof updateProfile === 'function') {
        await updateProfile({ height_cm: nextHeightCm, weight_kg: nextWeightKg });
      }
      if (typeof recordBodyMetric === 'function') {
        await recordBodyMetric({ height_cm: nextHeightCm, weight_kg: nextWeightKg }).catch(() => {});
      }
      const res = await addBodyWeightLog(user.id, {
        weightKg: nextWeightKg,
        logDate: todayStr,
        note: 'BMI profile update',
      }).catch(() => null);
      if (Array.isArray(res?.logs)) {
        setBadgeData((prev) => ({ ...prev, weightLogs: res.logs }));
      }
      triggerSetHaptic();
      showToast({
        type: 'success',
        title: 'Body Metrics Updated',
        message: `${nextHeightCm} cm • ${nextWeightKg} kg saved.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: err?.message || 'Unable to update height and weight.',
      });
    }
  };

  const handleVoiceCoachTest = () => {
    triggerSetHaptic();
    if (!isVoiceCoachSupported()) {
      setTtsStatusText('Speech synthesis unsupported on this browser');
      showToast({
        type: 'info',
        title: 'Voice Coach Unavailable',
        message: 'Your browser does not support Web Speech synthesis.',
      });
      return;
    }
    const voices = window.speechSynthesis?.getVoices?.() || [];
    const spoke = speakTestVoiceCue();
    const engVoice =
      voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      voices[0];
    const info = engVoice
      ? `${engVoice.name} (${engVoice.lang}) • ${voices.length} voices`
      : `${voices.length || 1} system voice ready`;
    setTtsStatusText(info);
    showToast({
      type: spoke ? 'success' : 'info',
      title: spoke ? 'Voice Coach Playing' : 'Voice Coach Blocked',
      message: spoke ? info : 'Tap again with device volume unmuted.',
    });
  };

  const handleToggleVoiceQuick = async (e) => {
    e.stopPropagation();
    const next = appProfile?.voice_coach_enabled === false;
    setVoiceCoachEnabled(next);
    await updateAppProfile({ voice_coach_enabled: next });
    showToast({
      type: 'info',
      title: next ? 'Voice Coach On' : 'Voice Coach Muted',
      message: next ? 'Spoken countdown cues enabled.' : 'Voice cues muted.',
    });
  };

  const handleActivateFreeze = async () => {
    if (!user?.id || activatingFreeze) return;
    setActivatingFreeze(true);
    try {
      await activateStreakFreezeForToday({
        userId: user.id,
        appProfile,
        updateAppProfile,
        progression,
      });
      await refreshProgression();
      setFreezeOpen(false);
      showToast({
        type: 'success',
        title: 'Streak Freeze Activated',
        message: 'Your streak is protected for today. Refreshes next Monday.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could Not Activate Freeze',
        message: err?.message || 'Unable to activate streak freeze.',
      });
    } finally {
      setActivatingFreeze(false);
    }
  };

  const userEmail = user?.email || '';
  const currentPhase = progression?.current_phase || 1;
  const currentDay = unlockedDay || 1;
  const currentWeek = getDayInfo(currentDay)?.week || 1;
  const isAdmin = isAdminUser(user, profile, session);
  const voiceEnabled = appProfile?.voice_coach_enabled !== false;

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      if (resetModalMode === 'full') {
        await resetEverythingToDayOne();
        setBadgeData({
          holds: [],
          strengthLogs: [],
          routineHistory: [],
          expressLogs: [],
          weightLogs: [],
          strengthUnlockedDay: 1,
          strengthLevel: 1,
        });
        setResetModalMode(null);
        showToast({
          type: 'success',
          title: 'Full Fresh Start Complete',
          message: 'Handstand, Strength Levels, Daily Routine & Weight logs reset to Day 1.',
        });
      } else if (resetModalMode === 'strength') {
        await resetStrengthOnlyForUser(user?.id);
        setBadgeData((prev) => ({
          ...prev,
          strengthLogs: [],
          strengthUnlockedDay: 1,
          strengthLevel: 1,
        }));
        setResetModalMode(null);
        showToast({
          type: 'success',
          title: 'Strength Reset to Level 1 Day 1',
          message: 'Handstand, Daily Routine & Weight logs stayed untouched.',
        });
      } else {
        await resetHandstandToDayOne();
        setResetModalMode(null);
        showToast({
          type: 'success',
          title: 'Handstand Reset to Day 1',
          message: 'Phase 1, Week 1, Day 1 ready. Strength & Routine data untouched.',
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Reset Failed',
        message: err?.message || 'Could not complete reset.',
      });
    } finally {
      setResetting(false);
    }
  };

  const handleExportJson = async () => {
    if (!user?.id) return;
    try {
      const [
        checkins,
        holds,
        cycleState,
        strengthProg,
        strengthLogs,
        routineRes,
        weightLogs,
      ] = await Promise.all([
        getWorkoutCheckins(user.id, 200).catch(() => []),
        getFreestandingHolds(user.id).catch(() => []),
        fetchStrengthCycleState(user.id).catch(() => null),
        fetchStrengthProgression(user.id).catch(() => null),
        fetchStrengthWorkoutLogs(user.id, 200).catch(() => []),
        fetchDailyRoutineHistory(user.id, 120).catch(() => ({ history: [] })),
        fetchBodyWeightLogs(user.id).catch(() => []),
      ]);

      const exportBundle = {
        exportedAt: new Date().toISOString(),
        app: 'Handstand Pro • 6-Month Handstand & Strength PWA (V8)',
        athlete: {
          displayName: appProfile?.display_name,
          fitnessGoal: appProfile?.fitness_goal,
          email: userEmail,
          heightCm,
          weightKg: activeWeightKg,
          strengthGear: appProfile?.strength_gear,
          trainingSplitMode: appProfile?.training_split_mode,
        },
        handstand: {
          progression,
          completedDays,
          workoutLogs,
          phaseTestResults,
          checkins,
          freestandingHolds: holds,
        },
        strengthAndRoutine: {
          strengthProgression: strengthProg,
          cycleState,
          workoutLogs: strengthLogs,
          dailyRoutineHistory: routineRes?.history || [],
          bodyWeightLogs: weightLogs,
        },
        achievements: {
          unlockedCount: achievements.unlockedCount,
          badges: achievements.badges,
        },
      };

      const blob = new Blob([JSON.stringify(exportBundle, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `handstand-strength-progress-${toLocalDateString()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      showToast({
        type: 'success',
        title: 'Progress Exported (JSON)',
        message: 'Your personal workout backup has been downloaded.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Export Failed',
        message: err?.message || 'Unable to export progress JSON.',
      });
    }
  };

  const shiftMonth = (delta) => {
    setCalendarMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const handleLanguageSwitch = async (nextLang) => {
    triggerSetHaptic();
    await setLang(nextLang);
    showToast({
      type: 'success',
      title: nextLang === 'si' ? 'භාෂාව: සිංහල' : 'Language: English',
      message: nextLang === 'si' ? 'සිංහල අතුරුමුහුණත සක්‍රීය කළා.' : 'Switched interface to English.',
    });
  };

  return (
    <div className="space-y-4 pb-10">
      {/* 1. Clean Athlete Header Card */}
      <ProfileIdentityCard
        userEmail={userEmail}
        currentPhase={currentPhase}
        currentWeek={currentWeek}
        currentDay={currentDay}
        profileMetrics={{ height_cm: heightCm, weight_kg: activeWeightKg }}
        appProfile={appProfile}
        onUpdateAppProfile={updateAppProfile}
        onUploadAvatar={uploadAvatar}
        onRemoveAvatar={removeAvatar}
      />

      {/* 2. Top 3-Metric Summary Card (Workouts | Kcal | Minutes) */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_4px_20px_rgba(13,91,255,0.05)] px-3 py-4">
        <div className="grid grid-cols-3 divide-x divide-[var(--app-border,#E8EDF5)] text-center">
          <div className="px-2 space-y-1">
            <div className="w-8 h-8 mx-auto rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center">
              <Trophy size={16} strokeWidth={2} />
            </div>
            <p className="text-xl font-extrabold tracking-tight tabular-nums text-[var(--app-text,#111827)]">
              {activitySummary.totalWorkouts}
            </p>
            <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)]">
              {t('v8.report.workouts')}
            </p>
          </div>

          <div className="px-2 space-y-1">
            <div className="w-8 h-8 mx-auto rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
              <Flame size={16} strokeWidth={2} />
            </div>
            <p className="text-xl font-extrabold tracking-tight tabular-nums text-[var(--app-text,#111827)]">
              {activitySummary.totalKcal.toLocaleString()}
            </p>
            <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)]">
              {t('v8.report.kcal')}
            </p>
          </div>

          <div className="px-2 space-y-1">
            <div className="w-8 h-8 mx-auto rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock size={16} strokeWidth={2} />
            </div>
            <p className="text-xl font-extrabold tracking-tight tabular-nums text-[var(--app-text,#111827)]">
              {activitySummary.totalMinutes}
            </p>
            <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)]">
              {t('v8.report.minutes')}
            </p>
          </div>
        </div>
      </div>

      {/* 2B. PR Trophy Strip (Longest Hold | Best Streak | Total Sessions) */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_4px_20px_rgba(13,91,255,0.05)] p-3 space-y-2">
          <div className="flex items-center justify-between gap-1">
            <div className="w-7 h-7 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Timer size={14} strokeWidth={2.2} />
            </div>
            <span className="px-1.5 py-0.5 rounded-full bg-amber-50 text-[#D97706] text-[9px] font-extrabold tracking-wide">
              PR
            </span>
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight tabular-nums text-[var(--app-text,#111827)] leading-tight">
              {longestHoldSec > 0 ? `${longestHoldSec.toFixed(1)}s` : '0.0s'}
            </p>
            <p className="text-[10px] font-semibold text-[var(--app-text-secondary,#6B7280)] truncate mt-0.5">
              {t('v81.longestHold')}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_4px_20px_rgba(13,91,255,0.05)] p-3 space-y-2">
          <div className="flex items-center justify-between gap-1">
            <div className="w-7 h-7 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
              <Trophy size={14} strokeWidth={2.2} />
            </div>
            <span className="px-1.5 py-0.5 rounded-full bg-amber-50 text-[#D97706] text-[9px] font-extrabold tracking-wide">
              PR
            </span>
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight tabular-nums text-[var(--app-text,#111827)] leading-tight">
              {activitySummary.personalBestStreak}d
            </p>
            <p className="text-[10px] font-semibold text-[var(--app-text-secondary,#6B7280)] truncate mt-0.5">
              {t('v81.bestStreak')}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_4px_20px_rgba(13,91,255,0.05)] p-3 space-y-2">
          <div className="flex items-center justify-between gap-1">
            <div className="w-7 h-7 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <CheckCircle2 size={14} strokeWidth={2.2} />
            </div>
            <span className="px-1.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-[9px] font-extrabold tracking-wide">
              LOG
            </span>
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight tabular-nums text-[var(--app-text,#111827)] leading-tight">
              {activitySummary.totalWorkouts}
            </p>
            <p className="text-[10px] font-semibold text-[var(--app-text-secondary,#6B7280)] truncate mt-0.5">
              {t('v81.totalSessions')}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Monthly Activity Dot Calendar & Streak Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-[#0D5BFF]" />
            <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
              {t('v8.report.history')}
            </h3>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="w-7 h-7 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF] flex items-center justify-center"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="min-w-[78px] text-center text-xs font-bold tabular-nums text-[var(--app-text,#111827)]">
              {formatMonthTitle(calendarMonth.year, calendarMonth.month)}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="w-7 h-7 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF] flex items-center justify-center"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {/* S M T W T F S Header */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((lbl, idx) => (
            <span
              key={`${lbl}-${idx}`}
              className="text-[11px] font-semibold text-[var(--app-text-muted,#9CA3AF)] py-1"
            >
              {lbl}
            </span>
          ))}
          {calendarCells.map((cell) => {
            if (cell.empty) {
              return <div key={cell.key} className="h-8" />;
            }
            return (
              <div key={cell.key} className="flex items-center justify-center h-8">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs tabular-nums transition-colors ${
                    cell.completed
                      ? 'bg-[#0D5BFF] text-white font-bold'
                      : cell.isToday
                        ? 'ring-2 ring-[#0D5BFF] text-[#0D5BFF] font-extrabold'
                        : 'text-[var(--app-text-secondary,#6B7280)] font-medium'
                  }`}
                >
                  {cell.dayNum}
                </span>
              </div>
            );
          })}
        </div>

        {/* Streak & Personal Best Footer */}
        <div className="pt-3 border-t border-[var(--app-border,#E8EDF5)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
              <Flame size={16} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)]">
                {t('v8.report.dayStreak')}
              </p>
              <p className="text-sm font-extrabold tabular-nums text-[var(--app-text,#111827)]">
                {activitySummary.currentStreak} {t('v8.report.days')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)]">
                {t('v8.report.personalBest')}
              </p>
              <p className="text-sm font-extrabold tabular-nums text-[#D97706]">
                {activitySummary.personalBestStreak}{' '}
                {t('v8.report.days')}
              </p>
            </div>
            <StreakFreezePill
              freezeState={freezeState}
              onClick={() => setFreezeOpen(true)}
              compact
            />
          </div>
        </div>

        {/* Collapsible Recent Workout History */}
        <div className="pt-2 border-t border-[var(--app-border,#E8EDF5)]">
          <button
            type="button"
            onClick={() => setShowHistory((p) => !p)}
            className="w-full flex items-center justify-between py-1 text-xs font-semibold text-[#0D5BFF] focus:outline-none"
          >
            <span className="inline-flex items-center gap-1.5">
              <History size={14} />
              <span>
                {t('v8.report.recentSessions')} ({activitySummary.recent.length})
              </span>
            </span>
            {showHistory ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showHistory && (
            <div className="mt-2 space-y-1.5">
              {activitySummary.recent.length === 0 ? (
                <p className="text-xs text-[var(--app-text-muted,#9CA3AF)] py-2 text-center">
                  Complete your first workout to populate session history.
                </p>
              ) : (
                activitySummary.recent.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--app-text,#111827)] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)] tabular-nums">
                        {item.date} • {item.timeLabel}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-[#0D5BFF] tabular-nums">
                      {item.durationMin} min
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3B. Weekly Training Minutes Bar Chart (M T W T F S S) */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_4px_20px_rgba(13,91,255,0.05)] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
              {t('v81.weeklyMinutes')}
            </h3>
            <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)]">
              Mon – Sun active training duration
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-xs font-extrabold tabular-nums">
            {activitySummary.weeklyTotalMinutes} min
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-[116px] pt-3 px-1">
          {(activitySummary.weeklyMinutes || []).map((day) => {
            const pct =
              day.minutes > 0
                ? Math.max(16, Math.round((day.minutes / maxWeeklyBarMin) * 100))
                : 0;
            return (
              <div key={day.dateStr} className="flex flex-col items-center justify-end h-full gap-1.5">
                <span className="text-[10px] font-bold tabular-nums text-[var(--app-text-secondary,#6B7280)] h-3.5 leading-none">
                  {day.minutes > 0 ? `${day.minutes}m` : ''}
                </span>
                <div className="w-full max-w-[26px] flex-1 rounded-t-xl rounded-b-md bg-[var(--app-subtle,#F1F4F9)] flex items-end overflow-hidden">
                  {day.minutes > 0 ? (
                    <div
                      className="w-full rounded-t-xl bg-gradient-to-t from-[#0D5BFF] to-[#38BDF8] transition-all duration-500"
                      style={{ height: `${pct}%` }}
                    />
                  ) : (
                    <div className="w-full h-1 bg-[var(--app-border,#E8EDF5)]" />
                  )}
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    day.isToday
                      ? 'text-[#0D5BFF]'
                      : 'text-[var(--app-text-muted,#9CA3AF)]'
                  }`}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Weight Tracker Card */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)]">
            {t('v8.report.weight')}
          </h3>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full bg-[var(--app-subtle,#F1F4F9)] p-0.5 text-[11px] font-bold">
              {['kg', 'lbs'].map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setWeightUnit(u)}
                  className={`px-2.5 py-0.5 rounded-full transition-colors ${
                    weightUnit === u
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setWeightModalOpen(true)}
              className="px-3.5 py-1.5 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white text-xs font-bold transition-colors"
            >
              {t('v8.report.logBtn')}
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3">
          <div className="flex items-end justify-between gap-2 tabular-nums">
            <div>
              <p className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
                {t('v8.report.current')}
              </p>
              <p className="text-2xl font-extrabold tracking-tight text-[var(--app-text,#111827)] mt-0.5">
                {formatWeight(weightSummary.latestKg)}
              </p>
            </div>

            <div className="flex items-center gap-4 text-right">
              <div>
                <p className="text-[11px] text-[var(--app-text-muted,#9CA3AF)]">
                  {t('v8.report.heaviest')}
                </p>
                <p className="text-xs font-bold text-[var(--app-text,#111827)]">
                  {formatWeight(weightSummary.heaviestKg)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--app-text-muted,#9CA3AF)]">
                  {t('v8.report.lightest')}
                </p>
                <p className="text-xs font-bold text-[var(--app-text,#111827)]">
                  {formatWeight(weightSummary.lightestKg)}
                </p>
              </div>
            </div>
          </div>

          {/* Minimalist SVG Line/Point Chart */}
          {weightSummary.points.length > 0 ? (
            <div className="w-full overflow-hidden rounded-xl bg-[var(--app-subtle,#F1F4F9)]/55 px-2 pt-1 pb-2">
              <svg viewBox="0 0 280 92" className="w-full h-24 overflow-visible" role="img" aria-label="Weight progress chart">
                {/* Subtle horizontal guides */}
                <line x1="12" y1="26" x2="268" y2="26" stroke="currentColor" className="text-[var(--app-border,#E8EDF5)]" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="12" y1="54" x2="268" y2="54" stroke="currentColor" className="text-[var(--app-border,#E8EDF5)]" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="12" y1="78" x2="268" y2="78" stroke="currentColor" className="text-[var(--app-border,#E8EDF5)]" strokeWidth="1" />

                {weightSummary.points.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#0D5BFF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={weightSummary.polyline}
                  />
                )}

                {weightSummary.points.map((pt, idx) => {
                  const isLast = idx === weightSummary.points.length - 1;
                  const label =
                    weightUnit === 'lbs'
                      ? (pt.kg * 2.20462).toFixed(1)
                      : pt.kg.toFixed(1);
                  const pillX = Math.max(24, Math.min(256, pt.x));
                  const pillY = Math.max(12, pt.y - 16);
                  return (
                    <g key={`${pt.date}-${idx}`}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isLast ? 4.5 : 3}
                        fill={isLast ? '#0D5BFF' : '#FFFFFF'}
                        stroke="#0D5BFF"
                        strokeWidth="2"
                      />
                      {isLast && (
                        <g>
                          <rect
                            x={pillX - 20}
                            y={pillY - 10}
                            width="40"
                            height="18"
                            rx="9"
                            fill="#111827"
                          />
                          <text
                            x={pillX}
                            y={pillY + 2}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="9"
                            fontWeight="700"
                          >
                            {label}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] py-4 px-3 text-center text-xs text-[var(--app-text-secondary,#6B7280)]">
              Tap <strong>Log</strong> to record your first weigh-in and start tracking trends.
            </div>
          )}
        </div>
      </div>

      {/* 5. Colored BMI Gauge Bar Card (15 — 16 — 18.5 — 25 — 30 — 35 — 40) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)]">
            {t('v8.report.bmi')}
          </h3>
          <button
            type="button"
            onClick={() => setBmiModalOpen(true)}
            className="px-3.5 py-1.5 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white text-xs font-bold transition-colors"
          >
            {t('v8.report.editBtn')}
          </button>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-3xl font-extrabold tracking-tight tabular-nums text-[var(--app-text,#111827)]">
              {bmiValue > 0 ? bmiValue.toFixed(1) : '--'}
            </span>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: bmiCategory.dotColor }}
              />
              <span className={bmiCategory.textColor}>{bmiCategory.label}</span>
            </div>
          </div>

          {/* 6-Segment Horizontal BMI Gauge with Accurate Pointer */}
          <div className="space-y-1.5 pt-2">
            <div className="relative h-3">
              <div
                className="absolute bottom-0 -translate-x-1/2 transition-all duration-300"
                style={{ left: `${bmiPointerPct}%` }}
              >
                <div
                  className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px]"
                  style={{ borderTopColor: isDark ? '#F8FAFC' : '#111827' }}
                />
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-[2px]">
              {BMI_SEGMENTS.map((seg) => (
                <div
                  key={seg.label}
                  style={{ backgroundColor: seg.color }}
                  className="flex-1 h-full first:rounded-l-full last:rounded-r-full"
                />
              ))}
            </div>

            <div className="relative h-4 text-[10px] font-semibold tabular-nums text-[var(--app-text-muted,#9CA3AF)]">
              {BMI_TICKS.map((tick) => (
                <span
                  key={tick.val}
                  style={{ left: `${tick.pct}%` }}
                  className={`absolute top-0 ${
                    tick.pct === 0
                      ? 'translate-x-0'
                      : tick.pct === 100
                        ? '-translate-x-full'
                        : '-translate-x-1/2'
                  }`}
                >
                  {tick.val}
                </span>
              ))}
            </div>
          </div>

          {/* Hairline Divider + Height Row */}
          <div className="pt-3 border-t border-[var(--app-border,#E8EDF5)] flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
              {t('v8.report.height')}
            </span>
            <button
              type="button"
              onClick={() => setBmiModalOpen(true)}
              className="inline-flex items-center gap-2 text-xs font-bold tabular-nums text-[var(--app-text,#111827)] hover:text-[#0D5BFF] transition-colors"
            >
              <span>
                {heightCm} cm ({formatFeetInches(heightCm)})
              </span>
              <Pencil size={12} className="text-[var(--app-text-muted,#9CA3AF)]" />
            </button>
          </div>
        </div>
      </div>

      {/* 6. Clean White Athlete Rank & Achievements */}
      <AthleteRankCard xpState={xpState} />
      <AchievementBadgesGrid
        badges={achievements.badges}
        unlockedCount={achievements.unlockedCount}
        totalCount={achievements.totalCount}
      />

      {/* 7. Play Store Clean Grouped Settings List */}
      <div className="space-y-3 pt-1">
        <h3 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] px-0.5">
          {t('v8.settings.title')}
        </h3>

        {/* Group 1: Training, Voice TTS, Body Profile, Language, Appearance */}
        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden divide-y divide-[var(--app-border,#E8EDF5)]">
          {/* Workout & Rest Settings (Expandable) */}
          <div>
            <button
              type="button"
              onClick={() => setWorkoutSettingsOpen((p) => !p)}
              className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--app-subtle,#F1F4F9)]/60 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
                  <Settings size={18} strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                    {t('v8.settings.workoutRest')}
                  </p>
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                    Sound, haptics, AM/PM split, export &amp; resets
                  </p>
                </div>
              </div>
              {workoutSettingsOpen ? (
                <ChevronUp size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
              ) : (
                <ChevronRight size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
              )}
            </button>

            {workoutSettingsOpen && (
              <div className="px-4 pb-4 space-y-3 border-t border-[var(--app-border,#E8EDF5)] bg-[var(--app-surface,#FFFFFF)]">
                <ProfileSettingsCard
                  appProfile={appProfile}
                  onUpdateAppProfile={updateAppProfile}
                  onExportJson={handleExportJson}
                />

                {/* Placement Test & Safe Program Resets */}
                <div className="pt-2 border-t border-[var(--app-border,#E8EDF5)] space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] tabular-nums">
                    <span>Program Progress</span>
                    <span>
                      HS D{currentDay}/182 • STR L{badgeData.strengthLevel} D{badgeData.strengthUnlockedDay}/168
                    </span>
                  </div>

                  <Link
                    to="/placement"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] hover:bg-[#E0ECFF] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Compass size={14} strokeWidth={2} />
                    <span>Handstand Placement Test</span>
                  </Link>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setResetModalMode('handstand')}
                      className="min-h-[38px] px-2.5 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-700 hover:bg-rose-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <RotateCcw size={13} />
                      <span>Reset Handstand</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setResetModalMode('strength')}
                      className="min-h-[38px] px-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-800 hover:bg-amber-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Dumbbell size={13} />
                      <span>Reset Strength</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setResetModalMode('full')}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-rose-600/10 border border-rose-300/70 text-rose-700 hover:bg-rose-600/15 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <TriangleAlert size={14} />
                    <span>Full Fresh Start (Reset Everything)</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Voice Coach (TTS Test) */}
          <div
            role="button"
            tabIndex={0}
            onClick={handleVoiceCoachTest}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleVoiceCoachTest();
              }
            }}
            className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--app-subtle,#F1F4F9)]/60 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Mic size={18} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                  {t('v8.settings.voiceTts')}
                </p>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                  {ttsStatusText || 'Tap to test live countdown voice'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-[11px] font-bold">
                <Play size={10} fill="currentColor" />
                <span>Test</span>
              </span>
              <button
                type="button"
                onClick={handleToggleVoiceQuick}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  voiceEnabled
                    ? 'bg-[#0D5BFF] text-white'
                    : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)]'
                }`}
              >
                {voiceEnabled ? t('settings.on') : t('settings.off')}
              </button>
            </div>
          </div>

          {/* Body Profile & Onboarding */}
          <button
            type="button"
            onClick={() => {
              triggerSetHaptic();
              openSetupWizard();
            }}
            className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--app-subtle,#F1F4F9)]/60 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <SlidersHorizontal size={18} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                  {t('v8.settings.bodyProfile')}
                </p>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                  Update goals, height, weight &amp; gear setup
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
          </button>

          {/* Language Options (EN / සිංහල) */}
          <div className="min-h-[60px] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <Globe size={18} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                  {t('v8.settings.language')}
                </p>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                  {lang === 'si' ? 'සිංහල' : 'English'}
                </p>
              </div>
            </div>
            <div className="inline-flex rounded-full bg-[var(--app-subtle,#F1F4F9)] p-0.5 text-xs font-bold shrink-0">
              <button
                type="button"
                onClick={() => handleLanguageSwitch('en')}
                className={`px-3 py-1 rounded-full transition-colors ${
                  lang === 'en'
                    ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                    : 'text-[var(--app-text-secondary,#6B7280)]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleLanguageSwitch('si')}
                className={`px-3 py-1 rounded-full transition-colors ${
                  lang === 'si'
                    ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                    : 'text-[var(--app-text-secondary,#6B7280)]'
                }`}
              >
                සිං
              </button>
            </div>
          </div>

          {/* Appearance (3-Way Segmented Switch: Light | Dark | Auto Night) */}
          <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                {isDark ? <Moon size={18} strokeWidth={2} /> : <Sun size={18} strokeWidth={2} />}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                  {t('v8.settings.appearance')}
                </p>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                  {themeMode === 'auto'
                    ? t('v84.themeAutoDesc')
                    : isDark
                      ? t('v8.settings.darkMode')
                      : t('v8.settings.lightMode')}
                </p>
              </div>
            </div>
            <div
              role="group"
              aria-label="Theme mode"
              className="inline-flex rounded-full bg-[var(--app-subtle,#F1F4F9)] p-0.5 text-[11px] font-bold shrink-0"
            >
              {[
                { id: 'light', label: t('v84.themeLight') },
                { id: 'dark', label: t('v84.themeDark') },
                { id: 'auto', label: t('v84.themeAuto') },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    triggerSetHaptic();
                    setThemeMode(opt.id);
                  }}
                  aria-pressed={themeMode === opt.id}
                  className={`px-2.5 py-1 rounded-full transition-colors ${
                    themeMode === opt.id
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Group 2: Quick Tour, Safety & Wrist Guide, Admin (if admin), Sign Out */}
        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden divide-y divide-[var(--app-border,#E8EDF5)]">
          <button
            type="button"
            onClick={openQuickTour}
            className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--app-subtle,#F1F4F9)]/60 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <BookOpen size={18} strokeWidth={2} />
              </div>
              <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                {t('v8.settings.quickTour')}
              </p>
            </div>
            <ChevronRight size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--app-subtle,#F1F4F9)]/60 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <HelpCircle size={18} strokeWidth={2} />
              </div>
              <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                {t('v8.settings.safetyGuide')}
              </p>
            </div>
            <ChevronRight size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
          </button>

          {/* Strictly gated to authorized admin */}
          {isAdmin && (
            <Link
              to="/admin"
              className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--app-subtle,#F1F4F9)]/60 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
                  <Shield size={18} strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                    Admin Panel
                  </p>
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                    Athlete KPIs, wrist alerts &amp; exports
                  </p>
                </div>
              </div>
              <ChevronRight size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
            </Link>
          )}

          <button
            type="button"
            onClick={signOut}
            className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-rose-50/50 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <LogOut size={18} strokeWidth={2} />
              </div>
              <p className="text-sm font-bold text-rose-600 truncate">
                {t('v8.settings.signOut')}
              </p>
            </div>
            <ChevronRight size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
          </button>
        </div>
      </div>

      {/* PWA Installation Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Smartphone size={18} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[var(--app-text,#111827)]">
                Install Mobile App
              </h3>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
                Offline workouts, voice coach &amp; fullscreen home icon
              </p>
            </div>
          </div>
          {isInstalled && <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />}
        </div>

        {!isInstalled && (
          isInstallable ? (
            <button
              type="button"
              onClick={installApp}
              className="w-full h-11 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Download size={16} />
              <span>Install App</span>
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="w-full h-11 rounded-full bg-[#EEF4FF] text-[#0D5BFF] font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#E0ECFF] transition-colors"
            >
              <Smartphone size={15} />
              <span>Add to iPhone Home Screen Guide</span>
            </button>
          ) : (
            <div className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] px-3 py-2.5 flex items-center justify-between gap-2 text-xs text-[var(--app-text-secondary,#6B7280)]">
              <span>Available via browser Install / Share menu</span>
              <button
                type="button"
                onClick={installApp}
                className="px-3 py-1 rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[#0D5BFF] font-bold shrink-0"
              >
                Install
              </button>
            </div>
          )
        )}
      </div>

      {/* Minimal About Footer */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] px-4 py-3 flex items-center justify-between gap-3">
        <BrandLogo size={36} showWordmark={true} subtitle="Version 8.4 • Pro Edition" />
        <Scale size={16} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
      </div>

      <IOSInstallModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
      <WeightLogModal
        open={weightModalOpen}
        initialWeightKg={activeWeightKg}
        unit={weightUnit}
        onSave={handleSaveWeightLog}
        onClose={() => setWeightModalOpen(false)}
      />
      <BmiEditModal
        open={bmiModalOpen}
        initialHeightCm={heightCm}
        initialWeightKg={activeWeightKg}
        onSave={handleSaveBmiMetrics}
        onClose={() => setBmiModalOpen(false)}
      />
      {helpOpen && (
        <Suspense fallback={null}>
          <HelpSafetyModal
            open={true}
            onClose={() => setHelpOpen(false)}
            onReplayTour={openQuickTour}
            onOpenSetupWizard={openSetupWizard}
          />
        </Suspense>
      )}
      <ResetProgressModal
        open={Boolean(resetModalMode)}
        mode={resetModalMode || 'handstand'}
        resetting={resetting}
        onConfirm={handleConfirmReset}
        onClose={() => setResetModalMode(null)}
      />
      {freezeOpen && (
        <Suspense fallback={null}>
          <StreakFreezeModal
            open={true}
            onClose={() => setFreezeOpen(false)}
            freezeState={freezeState}
            streak={activitySummary.currentStreak}
            trainedToday={trainedToday}
            activating={activatingFreeze}
            onConfirmActivate={handleActivateFreeze}
          />
        </Suspense>
      )}
    </div>
  );
}

export default ProfileScreen;
