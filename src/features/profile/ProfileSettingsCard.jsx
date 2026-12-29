import {
  Clock,
  FileJson,
  Globe,
  HelpCircle,
  Layers,
  Mic,
  MicOff,
  Palette,
  Play,
  SlidersHorizontal,
  Sun,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ACCENT_THEMES } from '../../lib/themeConfig';
import { SUPPORTED_LANGUAGES } from '../../lib/i18n';
import { TRAINING_SPLIT_MODES } from '../strength/strengthData';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerSetHaptic } from '../../lib/haptics';
import { playGoChime, unlockAudio } from '../workout/audioCues';
import {
  isVoiceCoachSupported,
  setVoiceCoachEnabled,
  speakTestVoiceCue,
} from '../../lib/voiceCoach';
import { useToast } from '../../components/common/ToastContext';

export function ProfileSettingsCard({
  appProfile,
  onUpdateAppProfile,
  onOpenHelp,
  onOpenSetupWizard,
  onExportJson,
}) {
  const { showToast } = useToast();
  const { lang, setLang, t } = useLanguage();
  const activeTheme = appProfile?.accent_theme || 'emerald';
  const soundEnabled = appProfile?.sound_enabled !== false;
  const hapticsEnabled = appProfile?.haptics_enabled !== false;
  const voiceEnabled = appProfile?.voice_coach_enabled !== false;
  const splitMode =
    appProfile?.training_split_mode === TRAINING_SPLIT_MODES.COMBINED
      ? TRAINING_SPLIT_MODES.COMBINED
      : TRAINING_SPLIT_MODES.SPLIT_AM_PM;
  const voiceSupported = isVoiceCoachSupported();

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

  const handleToggleVoice = async () => {
    const next = !voiceEnabled;
    setVoiceCoachEnabled(next);
    await onUpdateAppProfile({ voice_coach_enabled: next });
    showToast({
      type: 'info',
      title: next ? 'Voice Coach On' : 'Voice Coach Muted',
      message: next
        ? 'Hands-free spoken cues active for Hold & Rest timers.'
        : 'Spoken coaching cues muted.',
    });
  };

  const handleTestVoice = () => {
    const spoke = speakTestVoiceCue();
    if (!spoke) {
      showToast({
        type: 'info',
        title: 'Voice Unavailable',
        message: 'Speech synthesis is not supported or blocked on this browser.',
      });
    }
  };

  const handleSelectLanguage = async (nextLang) => {
    triggerSetHaptic();
    await setLang(nextLang);
    showToast({
      type: 'success',
      title: nextLang === 'si' ? 'භාෂාව: සිංහල' : 'Language: English',
      message:
        nextLang === 'si'
          ? 'සිංහල අතුරුමුහුණත සක්‍රීය කළා.'
          : 'Switched app interface to English.',
    });
  };

  return (
    <div className="pro-card rounded-2xl p-4 space-y-4 border-white/12">
      {/* 1-Tap EN / සිංහල Language Switcher */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center">
              <Globe size={14} strokeWidth={2} />
            </div>
            <span>{t('settings.language')}</span>
          </div>
          <span className="text-[10px] font-mono text-zinc-400">
            {lang === 'si' ? 'සිංහල' : 'English'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {SUPPORTED_LANGUAGES.map((item) => {
            const active = lang === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectLanguage(item.id)}
                className={`min-h-[40px] px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[var(--accent-solid,#22C55E)]/20 to-[var(--accent-secondary,#06B6D4)]/20 border-[var(--accent-primary,#39FF14)] text-zinc-50 shadow-[0_0_14px_var(--accent-glow,rgba(57,255,20,0.2))]'
                    : 'bg-[#070C14]/80 border-white/[0.08] text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                }`}
              >
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/40 border border-white/10">
                  {item.shortLabel}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accent Theme Switcher */}
      <div className="pt-3 border-t border-white/10 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
          <div className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-400/35 text-violet-300 flex items-center justify-center">
            <Palette size={14} strokeWidth={2} />
          </div>
          <span>{t('settings.accentTheme')}</span>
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
              <p className="text-xs font-bold text-zinc-100">{t('settings.soundTitle')}</p>
              <p className="text-[10px] text-zinc-500">{t('settings.soundDesc')}</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              soundEnabled
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                : 'bg-zinc-900 border-white/10 text-zinc-500'
            }`}
          >
            {soundEnabled ? t('settings.on') : t('settings.off')}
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
              <p className="text-xs font-bold text-zinc-100">{t('settings.hapticsTitle')}</p>
              <p className="text-[10px] text-zinc-500">{t('settings.hapticsDesc')}</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              hapticsEnabled
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                : 'bg-zinc-900 border-white/10 text-zinc-500'
            }`}
          >
            {hapticsEnabled ? t('settings.on') : t('settings.off')}
          </span>
        </button>

        {/* Hands-Free Voice Coach Toggle + Quick Test Button */}
        <div className="rounded-xl bg-[#070C14]/85 border border-white/[0.08] px-3 py-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleToggleVoice}
            className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
          >
            <div className="w-7 h-7 rounded-lg bg-emerald-500/12 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
              {voiceEnabled ? <Mic size={14} strokeWidth={2} /> : <MicOff size={14} strokeWidth={2} />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-100 truncate">{t('settings.voiceTitle')}</p>
              <p className="text-[10px] text-zinc-500 truncate">
                {voiceSupported
                  ? t('settings.voiceDesc')
                  : t('settings.voiceUnsupported')}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {voiceSupported && (
              <button
                type="button"
                onClick={handleTestVoice}
                className="min-h-[28px] px-2 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25 text-[10px] font-bold flex items-center gap-1"
              >
                <Play size={10} fill="currentColor" />
                <span>{t('settings.test')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleVoice}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${
                voiceEnabled
                  ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                  : 'bg-zinc-900 border-white/10 text-zinc-500'
              }`}
            >
              {voiceEnabled ? t('settings.on') : t('settings.off')}
            </button>
          </div>
        </div>
      </div>

      {/* Training Split Preference (AM/PM Split vs Combined) */}
      <div className="pt-3 border-t border-white/10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
            <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
              <Clock size={14} strokeWidth={2} />
            </div>
            <span>{t('split.sectionTitle')}</span>
          </div>
          <span className="text-[10px] font-mono text-zinc-400">
            {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
              ? t('split.amPmShort')
              : t('split.combinedShort')}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={async () => {
              triggerSetHaptic();
              await onUpdateAppProfile({ training_split_mode: TRAINING_SPLIT_MODES.SPLIT_AM_PM });
              showToast({
                type: 'success',
                title: t('split.amPmShort'),
                message: t('split.amPmDesc'),
              });
            }}
            className={`min-h-[40px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-all ${
              splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                ? 'bg-cyan-500/18 border-cyan-400/60 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                : 'bg-[#070C14]/80 border-white/[0.08] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Sun size={13} />
            <span className="truncate">{t('split.amPmShort')}</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              triggerSetHaptic();
              await onUpdateAppProfile({ training_split_mode: TRAINING_SPLIT_MODES.COMBINED });
              showToast({
                type: 'success',
                title: t('split.combinedShort'),
                message: t('split.combinedDesc'),
              });
            }}
            className={`min-h-[40px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-all ${
              splitMode === TRAINING_SPLIT_MODES.COMBINED
                ? 'bg-amber-500/18 border-amber-400/60 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                : 'bg-[#070C14]/80 border-white/[0.08] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Layers size={13} />
            <span className="truncate">{t('split.combinedShort')}</span>
          </button>
        </div>
      </div>

      {/* Setup Wizard, Help Center & JSON Export Actions */}
      <div className="pt-3 border-t border-white/10 space-y-2">
        {typeof onOpenSetupWizard === 'function' && (
          <button
            type="button"
            onClick={() => {
              triggerSetHaptic();
              onOpenSetupWizard();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl bg-gradient-to-r from-amber-500/15 via-orange-500/12 to-cyan-500/15 border border-amber-400/40 text-amber-100 hover:border-amber-300/70 text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <SlidersHorizontal size={14} strokeWidth={2} className="text-amber-300" />
            <span>{t('v7.wiz.rerunBtn')}</span>
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenHelp}
            className="min-h-[40px] px-3 rounded-xl bg-cyan-500/12 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/20 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <HelpCircle size={14} strokeWidth={2} />
            <span>{t('settings.helpTour')}</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[40px] px-3 rounded-xl bg-white/[0.05] border border-white/15 text-zinc-200 hover:bg-white/[0.1] text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <FileJson size={14} strokeWidth={2} />
            <span>{t('settings.exportJson')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
