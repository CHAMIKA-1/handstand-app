import { useState } from 'react';
import { Loader2, Share2 } from 'lucide-react';
import { shareOrDownloadWorkoutCard } from '../../lib/shareWorkoutCard';
import { useUserAppProfile } from '../../features/profile/UserAppProfileContext';
import { useToast } from './ToastContext';

export function ShareWorkoutButton({
  eyebrow,
  title,
  subtitle,
  statLabel,
  statValue,
  secondaryStat = '',
  accentPrimary = '#0D5BFF',
  accentSecondary = '#38BDF8',
  variant = 'dark',
  className = '',
  label = 'Share Workout Card',
}) {
  const { appProfile } = useUserAppProfile();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const handleShare = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await shareOrDownloadWorkoutCard({
        eyebrow,
        title,
        subtitle,
        statLabel,
        statValue,
        secondaryStat,
        displayName: appProfile?.display_name || 'Athlete',
        avatarUrl: appProfile?.avatar_url || null,
        accentPrimary,
        accentSecondary,
      });
      if (res.method === 'download') {
        showToast({
          type: 'success',
          title: 'Story Card Downloaded',
          message: '1080×1920 PNG saved—ready for WhatsApp Status or Instagram Story!',
        });
      } else if (res.method === 'share') {
        showToast({
          type: 'success',
          title: 'Workout Card Shared',
          message: 'Poster shared successfully.',
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could Not Generate Card',
        message: err?.message || 'Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const isLight = variant === 'light';

  return (
    <button
      type="button"
      onClick={handleShare}
      disabled={busy}
      className={`${
        isLight
          ? 'w-full h-12 rounded-full bg-white hover:bg-[#F8FAFC] border border-[#E8EDF5] text-[#111827] font-bold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.98] disabled:opacity-60'
          : 'w-full min-h-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 text-zinc-100 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60'
      } ${className}`}
    >
      {busy ? (
        <>
          <Loader2 size={15} className="animate-spin" />
          <span>Creating 1080×1920 Poster...</span>
        </>
      ) : (
        <>
          <Share2 size={15} strokeWidth={2} />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
