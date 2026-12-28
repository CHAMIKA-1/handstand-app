import {
  FileJson,
  HelpCircle,
  Palette,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ACCENT_THEMES } from '../../lib/themeConfig';
import { triggerSetHaptic } from '../../lib/haptics';
import { playGoChime, unlockAudio } from '../workout/audioCues';
import { useToast } from '../../components/common/ToastContext';

export function ProfileSettingsCard({
  appProfile,
  onUpdateAppProfile,
  onOpenHelp,
  onExportJson,
}) {
  const { showToast } = useToast();
  const activeTheme = appProfile?.accent_theme || 'emerald';
  const soundEnabled = appProfile?.sound_enabled !== false;
  const hapticsEnabled = appProfile?.haptics_enabled !== false;

  const handleSelectTheme = async (theme) => {
    triggerSetHaptic();
    await onUpdateAppProfile({ accent_theme: theme.id });
    showToast({
      type: 'success',
      title: `${theme.label} Applied`,
      message: 'Your neon theme accent is synced.',
    });
  };

  const handleToggleSound = async () => {
    const next = !soundEnabled;
    unlockAudio();
    await onUpdateAppProfile({ sound_enabled: next });
    if (next) playGoChime();
    showToast({
      type: 'info',
      title: next ? 'Timer Sound On' : 'Timer Sound Muted',
      message: next ? 'Audio cues enabled for Hold & Rest timers.' : 'Timers will run silently.',
    });
  };

  const handleToggleHaptics = async () => {
    const next = !hapticsEnabled;
    await onUpdateAppProfile({ haptics_enabled: next });
    if (next) triggerSetHaptic();
    showToast({
      type: 'info',
      title: next ? 'Haptics Enabled' : 'Haptics Off',
      message: next ? 'Gentle vibration active on set check-offs & timers.' : 'Vibration disabled.',
    });
  };

  return (
    <div className="pro-card rounded-2xl p-4 space-y-4 border-white/12">
      {/* Accent Theme Switcher */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
          <div className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-400/35 text-violet-300 flex items-center justify-center">
            <Palette size={14} strokeWidth={2} />
          </div>
          <span>Neon Accent Theme</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {ACCENT_THEMES.map((theme) => {
            const selected = activeTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectTheme(theme)}
                className={`min-h-[42px] px-3 rounded-xl border flex items-center gap-2.5 text-left transition-all ${
                  selected
                    ? 'bg-white/[0.08] border-white/40 text-zinc-50 shadow-md'
                    : 'bg-[#070C14]/80 border-white/[0.08] text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full bg-gradient-to-br shrink-0 ${theme.swatchGradient}`}
                  style={{ boxShadow: selected ? `0 0 10px ${theme.primary}` : undefined }}
                />
                <span className="text-xs font-bold truncate">{theme.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sound & Haptics Toggles */}
      <div className="pt-3 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={handleToggleSound}
          className="w-full min-h-[44px] px-3 rounded-xl bg-[#070C14]/85 border border-white/[0.08] flex items-center justify-between gap-2 hover:border-white/20 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/12 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
              {soundEnabled ? <Volume2 size={14} strokeWidth={2} /> : <VolumeX size={14} strokeWidth={2} />}
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-zinc-100">Timer Sound Effects</p>
              <p className="text-[10px] text-zinc-500">3-2-1 beeps &amp; finish chimes</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              soundEnabled
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                : 'bg-zinc-900 border-white/10 text-zinc-500'
            }`}
          >
            {soundEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleToggleHaptics}
          className="w-full min-h-[44px] px-3 rounded-xl bg-[#070C14]/85 border border-white/[0.08] flex items-center justify-between gap-2 hover:border-white/20 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-500/12 border border-amber-400/30 text-amber-300 flex items-center justify-center">
              <Vibrate size={14} strokeWidth={2} />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-zinc-100">Vibration / Haptics</p>
              <p className="text-[10px] text-zinc-500">Tactile pulse on set checks &amp; unlocks</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              hapticsEnabled
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                : 'bg-zinc-900 border-white/10 text-zinc-500'
            }`}
          >
            {hapticsEnabled ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Help Center & JSON Export Actions */}
      <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOpenHelp}
          className="min-h-[40px] px-3 rounded-xl bg-cyan-500/12 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/20 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
        >
          <HelpCircle size={14} strokeWidth={2} />
          <span>Help &amp; Quick Tour</span>
        </button>

        <button
          type="button"
          onClick={onExportJson}
          className="min-h-[40px] px-3 rounded-xl bg-white/[0.05] border border-white/15 text-zinc-200 hover:bg-white/[0.1] text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
        >
          <FileJson size={14} strokeWidth={2} />
          <span>Export Progress (JSON)</span>
        </button>
      </div>
    </div>
  );
}
