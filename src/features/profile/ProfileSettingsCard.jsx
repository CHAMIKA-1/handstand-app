import {
  Clock,
  FileJson,
  Layers,
  Mic,
  MicOff,
  Play,
  Sun,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
  onExportJson,
}) {
  const { showToast } = useToast();
  const { t } = useLanguage();
  const soundEnabled = appProfile?.sound_enabled !== false;
  const hapticsEnabled = appProfile?.haptics_enabled !== false;
  const voiceEnabled = appProfile?.voice_coach_enabled !== false;
  const splitMode =
    appProfile?.training_split_mode === TRAINING_SPLIT_MODES.COMBINED
      ? TRAINING_SPLIT_MODES.COMBINED
      : TRAINING_SPLIT_MODES.SPLIT_AM_PM;
  const voiceSupported = isVoiceCoachSupported();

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

  return (
    <div className="space-y-3 pt-1">
      {/* Sound & Haptics Toggles */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleToggleSound}
          className="w-full min-h-[46px] px-3 rounded-xl bg-[var(--app-subtle,#F1F4F9)] flex items-center justify-between gap-2 transition-colors hover:bg-[#E8EEF7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#0D5BFF] flex items-center justify-center">
              {soundEnabled ? <Volume2 size={14} strokeWidth={2} /> : <VolumeX size={14} strokeWidth={2} />}
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-[var(--app-text,#111827)]">{t('settings.soundTitle')}</p>
              <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)]">{t('settings.soundDesc')}</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
              soundEnabled
                ? 'bg-[#0D5BFF] text-white'
                : 'bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)]'
            }`}
          >
            {soundEnabled ? t('settings.on') : t('settings.off')}
          </span>
        </button>

        <button
          type="button"
          onClick={handleToggleHaptics}
          className="w-full min-h-[46px] px-3 rounded-xl bg-[var(--app-subtle,#F1F4F9)] flex items-center justify-between gap-2 transition-colors hover:bg-[#E8EEF7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Vibrate size={14} strokeWidth={2} />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-[var(--app-text,#111827)]">{t('settings.hapticsTitle')}</p>
              <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)]">{t('settings.hapticsDesc')}</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
              hapticsEnabled
                ? 'bg-[#0D5BFF] text-white'
                : 'bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)]'
            }`}
          >
            {hapticsEnabled ? t('settings.on') : t('settings.off')}
          </span>
        </button>

        {/* Voice Coach Toggle + Quick Test */}
        <div className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] px-3 py-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleToggleVoice}
            className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
          >
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              {voiceEnabled ? <Mic size={14} strokeWidth={2} /> : <MicOff size={14} strokeWidth={2} />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--app-text,#111827)] truncate">{t('settings.voiceTitle')}</p>
              <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)] truncate">
                {voiceSupported ? t('settings.voiceDesc') : t('settings.voiceUnsupported')}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {voiceSupported && (
              <button
                type="button"
                onClick={handleTestVoice}
                className="min-h-[28px] px-2.5 rounded-lg bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[#0D5BFF] hover:bg-[#EEF4FF] text-[11px] font-bold flex items-center gap-1"
              >
                <Play size={10} fill="currentColor" />
                <span>{t('settings.test')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleVoice}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                voiceEnabled
                  ? 'bg-[#0D5BFF] text-white'
                  : 'bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)]'
              }`}
            >
              {voiceEnabled ? t('settings.on') : t('settings.off')}
            </button>
          </div>
        </div>
      </div>

      {/* Training Split Preference */}
      <div className="pt-2 border-t border-[var(--app-border,#E8EDF5)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--app-text,#111827)]">
            <Clock size={14} className="text-[#0D5BFF]" />
            <span>{t('split.sectionTitle')}</span>
          </div>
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
            className={`min-h-[40px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-colors ${
              splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                ? 'bg-[#F5F9FF] border-[#0D5BFF] text-[#0D5BFF]'
                : 'bg-[var(--app-subtle,#F1F4F9)] border-transparent text-[var(--app-text-secondary,#6B7280)]'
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
            className={`min-h-[40px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-colors ${
              splitMode === TRAINING_SPLIT_MODES.COMBINED
                ? 'bg-[#F5F9FF] border-[#0D5BFF] text-[#0D5BFF]'
                : 'bg-[var(--app-subtle,#F1F4F9)] border-transparent text-[var(--app-text-secondary,#6B7280)]'
            }`}
          >
            <Layers size={13} />
            <span className="truncate">{t('split.combinedShort')}</span>
          </button>
        </div>
      </div>

      {/* Export JSON */}
      <button
        type="button"
        onClick={onExportJson}
        className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text,#111827)] hover:bg-[#E8EEF7] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
      >
        <FileJson size={14} strokeWidth={2} className="text-[#0D5BFF]" />
        <span>{t('settings.exportJson')}</span>
      </button>
    </div>
  );
}
