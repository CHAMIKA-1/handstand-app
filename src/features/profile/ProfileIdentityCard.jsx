import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Loader2,
  Pencil,
  Target,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ATHLETE_AVATAR_PRESETS,
  AthletePresetAvatar,
  UserAvatar,
} from '../../components/profile/AthleteAvatars';
import { useToast } from '../../components/common/ToastContext';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { isLocalModeEnabled } from '../../lib/localStore';

const AvatarCropModal = lazy(() => import('../../components/profile/AvatarCropModal'));

export function ProfileIdentityCard({
  userEmail,
  currentPhase,
  currentWeek,
  currentDay,
  profileMetrics,
  appProfile,
  onUpdateAppProfile,
  onUploadAvatar,
  onRemoveAvatar,
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [nameInput, setNameInput] = useState(appProfile?.display_name || '');
  const [goalInput, setGoalInput] = useState(appProfile?.fitness_goal || '');
  const [savingText, setSavingText] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    setNameInput(appProfile?.display_name || '');
    setGoalInput(appProfile?.fitness_goal || '');
  }, [appProfile?.display_name, appProfile?.fitness_goal]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const cloudSynced = Boolean(isOnline && isSupabaseConfigured && !isLocalModeEnabled());

  const handleSaveIdentity = async (e) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (!cleanName) {
      showToast({
        type: 'error',
        title: 'Display Name Required',
        message: 'Please enter a display name.',
      });
      return;
    }

    setSavingText(true);
    try {
      const saved = await onUpdateAppProfile({
        display_name: cleanName,
        fitness_goal: goalInput.trim() || 'Freestanding Handstand & Lean Strength',
      });
      if (saved?.user_id) {
        syncLeaderboardIfOptedIn(saved.user_id, saved).catch(() => {});
      }
      setEditing(false);
      showToast({
        type: 'success',
        title: 'Profile Saved',
        message: 'Your athlete name and fitness goal have been updated.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Save Failed',
        message: err?.message || 'Could not update profile.',
      });
    } finally {
      setSavingText(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type?.startsWith('image/')) {
      showToast({
        type: 'error',
        title: 'Invalid File',
        message: 'Please select a JPG, PNG, or WebP image.',
      });
      return;
    }
    setPendingCropFile(file);
  };

  const handleConfirmCroppedUpload = async (croppedPayload) => {
    setUploading(true);
    try {
      const res = await onUploadAvatar(croppedPayload);
      if (res?.profile?.user_id) {
        syncLeaderboardIfOptedIn(res.profile.user_id, res.profile).catch(() => {});
      }
      showToast({
        type: 'success',
        title: 'Profile Photo Updated',
        message: res?.uploadedRemote
          ? `Cropped & compressed (${res.sizeKb} KB) and synced to Cloud.`
          : `Cropped & compressed (${res?.sizeKb || 30} KB) and saved locally.`,
      });
      setPendingCropFile(null);
      setShowAvatarPicker(false);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Photo Upload Failed',
        message: err?.message || 'Could not upload cropped photo.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    setUploading(true);
    try {
      const saved = await onRemoveAvatar();
      if (saved?.user_id) {
        syncLeaderboardIfOptedIn(saved.user_id, saved).catch(() => {});
      }
      showToast({
        type: 'info',
        title: 'Photo Removed',
        message: 'Switched back to your selected neon athlete avatar.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSelectPreset = async (presetId) => {
    const saved = await onUpdateAppProfile({ avatar_preset: presetId, avatar_url: null });
    if (saved?.user_id) {
      syncLeaderboardIfOptedIn(saved.user_id, saved).catch(() => {});
    }
    showToast({
      type: 'success',
      title: 'Avatar Updated',
      message: 'Your athlete emblem is now live across the app.',
    });
  };

  return (
    <div className="pro-card rounded-2xl p-4 space-y-3.5 border-white/12">
      {/* Top Row: Avatar + Identity + Cloud Sync Pill */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <UserAvatar
              avatarUrl={appProfile?.avatar_url}
              avatarPreset={appProfile?.avatar_preset}
              displayName={appProfile?.display_name}
              size={60}
            />
            <button
              type="button"
              onClick={() => setShowAvatarPicker((p) => !p)}
              disabled={uploading}
              aria-label="Change profile photo or avatar"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-zinc-900 border border-cyan-400/60 text-cyan-300 hover:bg-cyan-950 flex items-center justify-center shadow-lg transition-all"
            >
              {uploading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Camera size={13} strokeWidth={2} />
              )}
            </button>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-base font-black text-zinc-50 truncate">
                {appProfile?.display_name || 'Athlete'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing((p) => !p)}
                aria-label="Edit display name and goal"
                className="w-6 h-6 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-zinc-100 flex items-center justify-center shrink-0"
              >
                {editing ? <X size={12} /> : <Pencil size={11} />}
              </button>
            </div>
            <p className="text-[11px] text-zinc-400 truncate">{userEmail}</p>
            {appProfile?.fitness_goal && (
              <p className="text-[11px] text-cyan-300/90 flex items-center gap-1 truncate mt-0.5">
                <Target size={11} strokeWidth={2} className="shrink-0" />
                <span className="truncate">{appProfile.fitness_goal}</span>
              </p>
            )}
          </div>
        </div>

        {/* Cloud Sync / Offline Indicator Pill */}
        <span
          className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-mono font-bold ${
            cloudSynced
              ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-300'
              : 'bg-amber-500/12 border-amber-400/40 text-amber-300'
          }`}
        >
          {cloudSynced ? <Wifi size={11} strokeWidth={2} /> : <WifiOff size={11} strokeWidth={2} />}
          <span>{cloudSynced ? 'Cloud Synced' : 'Offline Mode'}</span>
        </span>
      </div>

      {/* Meta Chips */}
      <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
        <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/70 border border-cyan-500/30 px-2 py-0.5 rounded-full">
          {`Phase ${currentPhase} • Wk ${currentWeek} • Day ${currentDay}`}
        </span>
        {profileMetrics?.height_cm && profileMetrics?.weight_kg && (
          <span className="text-[10px] font-mono text-zinc-300 bg-zinc-900 border border-white/10 px-2 py-0.5 rounded-full">
            {`${profileMetrics.height_cm}cm / ${profileMetrics.weight_kg}kg`}
          </span>
        )}
      </div>

      {/* Inline Name & Fitness Goal Editor */}
      {editing && (
        <form
          onSubmit={handleSaveIdentity}
          className="pt-3 border-t border-white/10 space-y-2.5"
        >
          <div className="space-y-1">
            <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              Display Name
            </label>
            <input
              type="text"
              maxLength={40}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Your Athlete Name"
              className="w-full min-h-[38px] rounded-xl bg-[#070C14] border border-white/15 px-3 text-xs font-semibold text-zinc-100 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              Fitness Goal
            </label>
            <input
              type="text"
              maxLength={70}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder="e.g., 30s Freestanding Handstand + 65 kg Lean Bulk"
              className="w-full min-h-[38px] rounded-xl bg-[#070C14] border border-white/15 px-3 text-xs text-zinc-100 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <button
            type="submit"
            disabled={savingText}
            className="w-full min-h-[38px] rounded-xl bg-gradient-to-r from-[var(--accent-solid,#22C55E)] to-[var(--accent-secondary,#06B6D4)] text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
          >
            {savingText ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            <span>{savingText ? 'Saving...' : 'Save Identity'}</span>
          </button>
        </form>
      )}

      {/* Photo Upload + 8 Built-in Neon Athlete Avatars Drawer */}
      {showAvatarPicker && (
        <div className="pt-3 border-t border-white/10 space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex-1 min-h-[38px] px-3 rounded-xl bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/25 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              {uploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Camera size={14} strokeWidth={2} />
              )}
              <span>{uploading ? 'Compressing & Uploading...' : 'Upload Photo (Auto-256px)'}</span>
            </button>

            {appProfile?.avatar_url && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                disabled={uploading}
                aria-label="Remove uploaded photo"
                className="min-h-[38px] px-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 hover:bg-rose-950/80 text-xs font-bold flex items-center gap-1"
              >
                <Trash2 size={13} />
                <span>Remove</span>
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              Or Pick a Neon Athlete Avatar
            </p>
            <div className="grid grid-cols-4 gap-2">
              {ATHLETE_AVATAR_PRESETS.map((preset) => {
                const isSelected = !appProfile?.avatar_url && appProfile?.avatar_preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`rounded-xl p-2 border flex flex-col items-center gap-1 transition-all ${
                      isSelected
                        ? 'bg-white/[0.08] border-[var(--accent-primary,#39FF14)] shadow-[0_0_12px_var(--accent-glow,rgba(57,255,20,0.28))]'
                        : 'bg-[#070C14]/80 border-white/[0.08] hover:border-white/25'
                    }`}
                  >
                    <AthletePresetAvatar presetId={preset.id} size={38} />
                    <span className="text-[9px] font-medium text-zinc-300 truncate max-w-full">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Circular Crop & Zoom Modal (lazy-loaded on image select) */}
      {pendingCropFile && (
        <Suspense fallback={null}>
          <AvatarCropModal
            open={true}
            file={pendingCropFile}
            onCancel={() => setPendingCropFile(null)}
            onConfirm={handleConfirmCroppedUpload}
          />
        </Suspense>
      )}
    </div>
  );
}
