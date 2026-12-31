import { createPortal } from 'react-dom';
import {
  BookOpen,
  CalendarCheck2,
  Dumbbell,
  Flame,
  LayoutGrid,
  Play,
  Share,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import { useLanguage } from '../../features/i18n/LanguageContext';

const TAB_GUIDE = [
  {
    nameKey: 'nav.handstand',
    descKey: 'help.tab.handstand',
    icon: Flame,
    tone: 'bg-[#EEF4FF] text-[#0D5BFF]',
  },
  {
    nameKey: 'nav.strength',
    descKey: 'help.tab.strength',
    icon: Dumbbell,
    tone: 'bg-amber-50 text-amber-600',
  },
  {
    nameKey: 'nav.daily',
    descKey: 'help.tab.daily',
    icon: CalendarCheck2,
    tone: 'bg-teal-50 text-teal-600',
  },
  {
    nameKey: 'nav.tools',
    descKey: 'help.tab.tools',
    icon: LayoutGrid,
    tone: 'bg-indigo-50 text-indigo-600',
  },
  {
    nameKey: 'nav.profile',
    descKey: 'help.tab.profile',
    icon: User,
    tone: 'bg-sky-50 text-sky-600',
  },
];

export function HelpSafetyModal({ open, onClose, onReplayTour, onOpenSetupWizard }) {
  const { t } = useLanguage();
  if (!open) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Help & Safety Center"
    >
      <div className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center">
              <BookOpen size={19} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight">
                {t('help.title')}
              </h2>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
                {t('help.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close help modal"
            className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        {/* Replay Quick Tour & Setup Wizard CTAs */}
        {(onReplayTour || onOpenSetupWizard) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {onReplayTour && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onReplayTour();
                }}
                className="w-full min-h-[42px] px-3 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Play size={13} fill="currentColor" />
                <span>{t('help.replayTour')}</span>
              </button>
            )}

            {onOpenSetupWizard && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onOpenSetupWizard();
                }}
                className="w-full min-h-[42px] px-3 rounded-full bg-[#EEF4FF] text-[#0D5BFF] hover:bg-[#E0ECFF] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <SlidersHorizontal size={13} />
                <span>{t('v7.wiz.rerunBtn')}</span>
              </button>
            )}
          </div>
        )}

        {/* Tab-by-Tab Guide */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--app-text-secondary,#6B7280)]">
            {t('help.cheatSheet')}
          </h3>
          <div className="space-y-2">
            {TAB_GUIDE.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.nameKey}
                  className="rounded-2xl bg-[var(--app-subtle,#F1F4F9)] p-3 flex items-start gap-3"
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}
                  >
                    <Icon size={15} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--app-text,#111827)]">
                      {t(item.nameKey)}
                    </p>
                    <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-snug mt-0.5">
                      {t(item.descKey)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wrist & Shoulder Warm-Up Safety Guidelines */}
        <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-amber-800 text-xs font-bold uppercase tracking-wide">
            <ShieldAlert size={15} strokeWidth={2} />
            <span>{t('help.safetyTitle')}</span>
          </div>
          <ul className="space-y-1.5 text-xs text-amber-950/85 leading-relaxed">
            <li>• {t('help.safety1')}</li>
            <li>• {t('help.safety2')}</li>
            <li>• {t('help.safety3')}</li>
          </ul>
        </div>

        {/* Mobile PWA Install Instructions */}
        <div className="rounded-2xl bg-[var(--app-subtle,#F1F4F9)] p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-[#0D5BFF] text-xs font-bold uppercase tracking-wide">
            <Smartphone size={15} strokeWidth={2} />
            <span>{t('help.pwaTitle')}</span>
          </div>
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed">
            <strong className="text-[var(--app-text,#111827)]">Android / Chrome:</strong> {t('help.pwaAndroid')}
          </p>
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed flex items-start gap-1.5">
            <Share size={13} className="text-[#0D5BFF] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[var(--app-text,#111827)]">iPhone Safari:</strong> {t('help.pwaIos')}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-11 rounded-full bg-[var(--app-subtle,#F1F4F9)] hover:opacity-90 text-[var(--app-text,#111827)] font-bold text-sm transition-opacity"
        >
          {t('help.close')}
        </button>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

export default HelpSafetyModal;
