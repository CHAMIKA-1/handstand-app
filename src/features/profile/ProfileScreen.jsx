import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Download, CheckCircle, Smartphone, User, Shield, LogIn, LogOut, ExternalLink } from 'lucide-react';

export function ProfileScreen() {
  const { user, profile, signOut, isGuest } = useAuth();
  const { isInstallable, isInstalled, installApp, isIOS } = usePWAInstall();

  const displayName = profile?.full_name || user?.email?.split('@')[0] || (isGuest ? 'Guest Athlete' : 'Athlete Profile');
  const userSubtitle = user ? user.email : (isGuest ? 'Offline Guest Mode' : 'Not Signed In');

  return (
    <div className="space-y-4">
      {/* Profile Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center gap-3">
        <div className="w-14 h-14 rounded-full bg-zinc-800 border-2 border-neon/50 flex items-center justify-center text-neon">
          <User size={28} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-zinc-100 truncate">{displayName}</h2>
          <p className="text-xs text-zinc-400 truncate">{userSubtitle}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/70 border border-cyan-800/40 px-2 py-0.5 rounded">
              Phase 1 • Day 1
            </span>
            {profile?.height_cm && profile?.weight_kg && (
              <span className="text-[10px] font-mono text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">
                {profile.height_cm}cm / {profile.weight_kg}kg
              </span>
            )}
          </div>
        </div>
      </div>

      {/* PWA Installation Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-neon text-xs font-semibold uppercase tracking-wider">
          <Smartphone size={16} />
          <span>Application Installation</span>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-zinc-100">Progressive Web App (PWA)</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Install on your device for fast standalone launch, offline workout tracking, and home screen access.
          </p>
        </div>

        {isInstalled ? (
          <div className="bg-zinc-950/80 border border-emerald-900/50 rounded-xl p-3 flex items-center gap-3 text-emerald-400">
            <CheckCircle size={20} className="shrink-0" />
            <div className="text-xs">
              <span className="font-semibold block text-zinc-100">App Installed</span>
              Running in standalone mobile application mode.
            </div>
          </div>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={installApp}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-neon text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 hover:bg-neon/90 active:scale-98 transition-all shadow-[0_0_15px_rgba(57,255,20,0.35)]"
          >
            <Download size={18} />
            Install App
          </button>
        ) : isIOS ? (
          <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-300 space-y-1">
            <div className="flex items-center gap-2 font-medium text-cyan-400">
              <Smartphone size={16} /> Install on iOS Safari
            </div>
            <p className="text-zinc-400">
              Tap the <span className="text-zinc-200 font-semibold">Share</span> button in Safari, then tap <span className="text-zinc-200 font-semibold">&apos;Add to Home Screen&apos;</span>.
            </p>
          </div>
        ) : (
          <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-3 flex items-center justify-between text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <Smartphone size={16} className="text-zinc-500" />
              <span>Available via browser menu or install icon</span>
            </div>
            <button
              type="button"
              onClick={installApp}
              className="min-h-[44px] px-3 py-1 rounded-lg bg-zinc-800 text-zinc-300 font-medium hover:text-white hover:bg-zinc-700 transition-colors"
            >
              Install App
            </button>
          </div>
        )}
      </div>

      {/* Account & Settings Links */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden divide-y divide-zinc-800/60">
        {user ? (
          <button
            type="button"
            onClick={signOut}
            className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between hover:bg-zinc-800/40 transition-colors text-left"
          >
            <div className="flex items-center gap-3 text-sm text-rose-400">
              <LogOut size={18} />
              <span>Sign Out ({user.email})</span>
            </div>
          </button>
        ) : (
          <Link
            to="/login"
            className="min-h-[48px] px-4 py-3 flex items-center justify-between hover:bg-zinc-800/40 transition-colors"
          >
            <div className="flex items-center gap-3 text-sm text-zinc-200">
              <LogIn size={18} className="text-cyan-400" />
              <span>Account Login / Supabase Auth</span>
            </div>
            <ExternalLink size={16} className="text-zinc-500" />
          </Link>
        )}

        <div className="min-h-[48px] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm text-zinc-200">
            <Shield size={18} className="text-neon" />
            <span>Safety Disclaimer & Terms</span>
          </div>
          <span className="text-xs text-zinc-500">
            {profile?.disclaimer_accepted_at ? 'Accepted' : 'Required'}
          </span>
        </div>
      </div>
    </div>
  );
}
