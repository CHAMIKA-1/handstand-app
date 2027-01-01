import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Loader2,
  Pencil,
  Target,
  Trash2,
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
        message: 'Switched back to your selected athlete avatar.',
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
    <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3.5">
      {/* Top Row: Avatar + Full-Width Identity (No Mid-Word Name Cutoff) */}
      <div className="flex items-start gap-3.5">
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
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0D5BFF] text-white border-2 border-[var(--app-surface,#FFFFFF)] flex items-center justify-center shadow-sm transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            {uploading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Camera size={13} strokeWidth={2.2} />
            )}
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-snug break-words">
                {appProfile?.display_name || 'Athlete'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing((p) => !p)}
                aria-label="Edit display name and goal"
                className="w-6 h-6 rounded-lg bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF] flex items-center justify-center shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
              >
                {editing ? <X size={12} /> : <Pencil size={11} />}
              </button>
            </div>

            {/* Compact Micro-Pill: Synced */}
            <span
              className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                cloudSynced
                  ? 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
                  : 'bg-amber-50 border-amber-200/80 text-amber-700'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  cloudSynced ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>{cloudSynced ? 'Synced' : 'Offline'}</span>
            </span>
          </div>

          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate mt-0.5">
            {userEmail}
          </p>
          {appProfile?.fitness_goal && (
            <p className="text-xs text-[#0D5BFF] font-medium flex items-start gap-1 mt-1 leading-snug">
              <Target size={12} strokeWidth={2} className="shrink-0 mt-0.5" />
              <span className="line-clamp-2">{appProfile.fitness_goal}</span>
            </p>
          )}
        </div>
      </div>

      {/* Subtle Meta Line */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--app-text-secondary,#6B7280)] tabular-nums">
        <span className="px-2.5 py-0.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] font-semibold text-[var(--app-text,#111827)]">
          {`Phase ${currentPhase} • Wk ${currentWeek} • Day ${currentDay}`}
        </span>
        {profileMetrics?.height_cm && profileMetrics?.weight_kg && (
          <span className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)]">
            {`${profileMetrics.height_cm} cm • ${profileMetrics.weight_kg} kg`}
          </span>
        )}
      </div>

      {/* Inline Name & Fitness Goal Editor */}
      {editing && (
        <form
          onSubmit={handleSaveIdentity}
          className="pt-3 border-t border-[var(--app-border,#E8EDF5)] space-y-2.5"
        >
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
              Display Name
            </label>
            <input
              type="text"
              maxLength={40}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Your Athlete Name"
              className="w-full min-h-[42px] rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3 text-sm font-semibold text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
              Fitness Goal
            </label>
            <input
              type="text"
              maxLength={70}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder="e.g., 30s Freestanding Handstand & Lean Strength"
              className="w-full min-h-[42px] rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3 text-sm text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
            />
          </div>

          <button
            type="submit"
            disabled={savingText}
            className="w-full min-h-[42px] rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {savingText ? <Loader2 size={14} className="animate-spin" /> : <Check size={15} />}
            <span>{savingText ? 'Saving...' : 'Save Identity'}</span>
          </button>
        </form>
      )}

      {/* Photo Upload + Athlete Avatars Drawer */}
      {showAvatarPicker && (
        <div className="pt-3 border-t border-[var(--app-border,#E8EDF5)] space-y-3">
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
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#EEF4FF] border border-[#0D5BFF]/25 text-[#0D5BFF] hover:bg-[#E0ECFF] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              {uploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Camera size={14} strokeWidth={2} />
              )}
              <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
            </button>

            {appProfile?.avatar_url && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                disabled={uploading}
                aria-label="Remove uploaded photo"
                className="min-h-[40px] px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 text-xs font-bold flex items-center gap-1"
              >
                <Trash2 size={13} />
                <span>Remove</span>
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
              Or pick an athlete avatar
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
                        ? 'bg-[#F5F9FF] border-2 border-[#0D5BFF]'
                        : 'bg-[var(--app-subtle,#F1F4F9)] border-[var(--app-border,#E8EDF5)] hover:border-[#0D5BFF]/40'
                    }`}
                  >
                    <AthletePresetAvatar presetId={preset.id} size={36} />
                    <span className="text-[10px] font-semibold text-[var(--app-text-secondary,#6B7280)] truncate max-w-full">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Circular Crop & Zoom Modal */}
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
