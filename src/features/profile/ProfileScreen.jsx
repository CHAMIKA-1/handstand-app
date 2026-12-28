import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useProgression } from '../progression/useProgression';
import { getDayInfo } from '../progression/progression';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { BrandLogo } from '../navigation/BrandLogo';
import { IOSInstallModal } from '../navigation/PWAInstallBanner';
import { isAdminUser } from '../admin/adminAuth';
import { canAccessStrength } from '../strength/strengthAuth';
import {
  AlertTriangle,
  Compass,
  Download,
  CheckCircle,
  Smartphone,
  User,
  Shield,
  LogOut,
  ChevronRight,
  Info,
  Dumbbell,
  Sparkles,
  RotateCcw,
  Loader2,
  X,
  Trophy,
} from 'lucide-react';

function ResetHandstandModal({ open, resetting, onConfirm, onClose }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Reset Handstand Progress Confirmation"
    >
      <div className="relative w-full max-w-sm pro-card rounded-3xl p-5 border border-rose-500/45 space-y-4 celebration-modal-in">
        <button
          type="button"
          onClick={onClose}
          disabled={resetting}
          aria-label="Close reset confirmation"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/45 flex items-center justify-center text-rose-400 shrink-0">
            <AlertTriangle size={22} />
          </div>
          <div>
            <h3 className="text-base font-black text-zinc-50 leading-tight">
              Reset Handstand to Day 1?
            </h3>
            <p className="text-[11px] font-mono text-rose-300 mt-0.5">
              Handstand Program Only
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs leading-relaxed">
          <div className="rounded-xl bg-rose-950/35 border border-rose-500/35 p-3 text-rose-100/95 space-y-1">
            <p className="font-bold text-rose-200">What WILL reset:</p>
            <p className="text-zinc-300">
              Your 6-Month Handstand program returns to <strong>Phase 1, Week 1, Day 1</strong>{' '}
              (<code className="text-rose-200">unlockedDay = 1</code>, completed days cleared, Handstand streak set to 0).
            </p>
          </div>

          <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/35 p-3 text-emerald-100/95 space-y-1">
            <p className="font-bold text-emerald-300">What stays 100% SAFE &amp; UNTOUCHED:</p>
            <p className="text-zinc-300">
              Your <strong>Strength 4-Day Cycle</strong>, <strong>Daily Routine &amp; Custom Habits</strong>,{' '}
              <strong>Bulk Progress &amp; Body Weight logs</strong>, and Admin settings will NOT be deleted or affected.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={resetting}
            className="min-h-[44px] rounded-xl bg-zinc-900 border border-white/10 text-zinc-200 font-bold text-xs hover:bg-zinc-800 transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={resetting}
            className="min-h-[44px] rounded-xl bg-rose-500 hover:bg-rose-400 text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-60"
          >
            {resetting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Resetting...</span>
              </>
            ) : (
              <>
                <RotateCcw size={14} />
                <span>Yes, Reset to Day 1</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProfileScreen() {
  const { user, profile, session, signOut } = useAuth();
  const {
    progression,
    unlockedDay,
    completedDays,
    resetHandstandToDayOne,
  } = useProgression();
  const {
    isInstallable,
    isInstalled,
    installApp,
    isIOS,
    showIOSGuide,
    setShowIOSGuide,
  } = usePWAInstall();

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Athlete Profile';
  const userEmail = user?.email || '';
  const currentPhase = progression?.current_phase || 1;
  const currentDay = unlockedDay || 1;
  const currentWeek = getDayInfo(currentDay)?.week || 1;
  const isAdmin = isAdminUser(user, profile, session);
  const canOpenStrength = canAccessStrength(user, session);

  const handleConfirmReset = async () => {
    setResetting(true);
    setResetSuccessMsg('');
    try {
      await resetHandstandToDayOne();
      setShowResetModal(false);
      setResetSuccessMsg(
        'Handstand program reset to Phase 1, Week 1, Day 1. Your Strength & Daily Routine data remained completely untouched.'
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Quick Shortcut to Strength & Daily Routine for all logged-in users */}
      {canOpenStrength && (
        <Link
          to="/strength"
          className="relative overflow-hidden rounded-2xl p-4 bg-gradient-to-r from-[#F97316]/20 via-[#0E1624] to-[#06B6D4]/20 border border-[#F59E0B]/50 shadow-[0_0_24px_rgba(245,158,11,0.18)] flex items-center justify-between gap-3 hover:border-[#F59E0B] transition-all group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.45)]">
              <Dumbbell size={20} strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#F59E0B]">
                <Sparkles size={10} />
                <span>4-Day Cycle &amp; Habits</span>
              </div>
              <h3 className="text-sm font-extrabold text-zinc-50 truncate">
                Open Strength &amp; Routine →
              </h3>
              <p className="text-[11px] text-zinc-300/85 truncate">
                Strength Workouts • Daily Timeline • Bulk Progress
              </p>
            </div>
          </div>
          <ChevronRight
            size={18}
            className="text-[#F59E0B] shrink-0 group-hover:translate-x-1 transition-transform"
          />
        </Link>
      )}

      {/* Profile Header */}
      <div className="pro-card rounded-2xl p-4 flex items-center gap-3">
        <div className="w-14 h-14 rounded-full bg-zinc-900 border-2 border-[#22C55E]/60 flex items-center justify-center text-[#22C55E] shrink-0 shadow-[0_0_16px_rgba(34,197,94,0.2)]">
          <User size={28} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-zinc-100 truncate">{displayName}</h2>
          <p className="text-xs text-zinc-400 truncate">{userEmail}</p>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/70 border border-cyan-500/30 px-2 py-0.5 rounded-full">
              {`Phase ${currentPhase} • Wk ${currentWeek} • Day ${currentDay}`}
            </span>
            {profile?.height_cm && profile?.weight_kg && (
              <span className="text-[10px] font-mono text-zinc-300 bg-zinc-900 border border-white/10 px-2 py-0.5 rounded-full">
                {`${profile.height_cm}cm / ${profile.weight_kg}kg`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Handstand Progress Section + Safe Reset to Day 1 */}
      <div className="pro-card rounded-2xl p-4 space-y-3 border-emerald-500/25">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-neon text-xs font-mono font-bold uppercase tracking-wider">
            <Trophy size={14} />
            <span>Handstand Progress</span>
          </div>
          <span className="text-[11px] font-mono text-zinc-400">
            Day {currentDay} / 182
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#070C14]/85 border border-white/10 p-2.5">
            <p className="text-[10px] text-zinc-400">Phase / Wk</p>
            <p className="text-xs font-mono font-bold text-cyan-300 mt-0.5">
              P{currentPhase} • W{currentWeek}
            </p>
          </div>
          <div className="rounded-xl bg-[#070C14]/85 border border-white/10 p-2.5">
            <p className="text-[10px] text-zinc-400">Completed</p>
            <p className="text-xs font-mono font-bold text-neon mt-0.5">
              {completedDays.length} days
            </p>
          </div>
          <div className="rounded-xl bg-[#070C14]/85 border border-white/10 p-2.5">
            <p className="text-[10px] text-zinc-400">Streak</p>
            <p className="text-xs font-mono font-bold text-orange-300 mt-0.5">
              {progression?.current_streak || 0}d
            </p>
          </div>
        </div>

        {resetSuccessMsg && (
          <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/45 p-2.5 text-xs text-emerald-200 flex items-start gap-2">
            <CheckCircle size={15} className="text-emerald-400 shrink-0 mt-0.5" />
            <span>{resetSuccessMsg}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <Link
            to="/placement"
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-cyan-500/10 border border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/20 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <Compass size={14} />
            <span>Optional Placement Test</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 hover:bg-rose-950/70 hover:border-rose-400/70 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <RotateCcw size={14} />
            <span>Reset Handstand to Day 1</span>
          </button>
        </div>
      </div>

      {/* Admin Entry (STRICTLY visible to VITE_ADMIN_EMAIL only) */}
      {isAdmin && (
        <Link
          to="/admin"
          className="pro-card rounded-2xl p-4 border-cyan-500/40 flex items-center justify-between gap-3 hover:border-cyan-400/70 transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950/70 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
              <Shield size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-100">Admin Panel</h3>
              <p className="text-xs text-zinc-400">View athlete KPIs, wrist alerts &amp; CSV exports</p>
            </div>
          </div>
          <ChevronRight size={18} className="text-cyan-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}

      {/* PWA Installation Card */}
      <div className="pro-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-[#22C55E] text-xs font-semibold uppercase tracking-wider">
          <Smartphone size={16} />
          <span>Mobile App Installation</span>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-zinc-100">Install 6 Month Handstand</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Run standalone on your home screen with offline workouts, Web Audio cues, and wake lock.
          </p>
        </div>

        {isInstalled ? (
          <div className="bg-[#0A0F14]/80 border border-[#22C55E]/35 rounded-xl p-3 flex items-center gap-3 text-[#22C55E]">
            <CheckCircle size={20} className="shrink-0" />
            <div className="text-xs">
              <span className="font-semibold block text-zinc-100">App Installed</span>
              <span className="text-zinc-400">Running cleanly in standalone mode.</span>
            </div>
          </div>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={installApp}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#22C55E] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#22C55E]/90 active:scale-[0.98] transition-all shadow-[0_0_16px_rgba(34,197,94,0.3)]"
          >
            <Download size={18} />
            <span>Install App</span>
          </button>
        ) : isIOS ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold text-xs flex items-center justify-center gap-2 hover:bg-cyan-500/30 transition-all"
          >
            <Smartphone size={16} />
            <span>Add to iPhone Home Screen Guide</span>
          </button>
        ) : (
          <div className="bg-[#0A0F14]/70 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <Smartphone size={16} className="text-zinc-500 shrink-0" />
              <span>Available via browser Install / Share menu</span>
            </div>
            <button
              type="button"
              onClick={installApp}
              className="min-h-[38px] px-3 py-1 rounded-lg bg-zinc-800 text-zinc-200 font-medium hover:bg-zinc-700 transition-colors shrink-0"
            >
              Install App
            </button>
          </div>
        )}
      </div>

      {/* About App & Logo Card */}
      <div className="pro-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
          <Info size={15} />
          <span>About Application</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <BrandLogo size={44} showWordmark={true} subtitle="Version 2.0 • Progressive Calisthenics" />
        </div>
      </div>

      {/* Account Actions */}
      <div className="pro-card rounded-2xl overflow-hidden divide-y divide-white/10">
        <button
          type="button"
          onClick={signOut}
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between hover:bg-white/[0.04] transition-colors text-left"
        >
          <div className="flex items-center gap-3 text-sm text-rose-400 font-medium">
            <LogOut size={18} />
            <span>Sign Out</span>
          </div>
        </button>

        <div className="min-h-[48px] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm text-zinc-200">
            <Shield size={18} className="text-[#22C55E]" />
            <span>Safety Disclaimer &amp; Terms</span>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            {profile?.disclaimer_accepted_at ? 'Accepted' : 'Required'}
          </span>
        </div>
      </div>

      <IOSInstallModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
      <ResetHandstandModal
        open={showResetModal}
        resetting={resetting}
        onConfirm={handleConfirmReset}
        onClose={() => setShowResetModal(false)}
      />
    </div>
  );
}
