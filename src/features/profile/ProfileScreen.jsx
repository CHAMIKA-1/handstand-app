import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useProgression } from '../progression/useProgression';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { BrandLogo } from '../navigation/BrandLogo';
import { IOSInstallModal } from '../navigation/PWAInstallBanner';
import { isAdminUser } from '../admin/adminAuth';
import { canAccessStrength } from '../strength/strengthAuth';
import {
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
} from 'lucide-react';

export function ProfileScreen() {
  const { user, profile, session, signOut } = useAuth();
  const { progression } = useProgression();
  const {
    isInstallable,
    isInstalled,
    installApp,
    isIOS,
    showIOSGuide,
    setShowIOSGuide,
  } = usePWAInstall();

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Athlete Profile';
  const userEmail = user?.email || '';
  const currentPhase = progression?.current_phase || 1;
  const currentDay = progression?.current_unlocked_day || 1;
  const isAdmin = isAdminUser(user, profile, session);
  const canOpenStrength = canAccessStrength(user, session);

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
              {`Phase ${currentPhase} • Day ${currentDay}`}
            </span>
            {profile?.height_cm && profile?.weight_kg && (
              <span className="text-[10px] font-mono text-zinc-300 bg-zinc-900 border border-white/10 px-2 py-0.5 rounded-full">
                {`${profile.height_cm}cm / ${profile.weight_kg}kg`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Admin Entry (ONLY visible to Admin email or role) */}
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
    </div>
  );
}
