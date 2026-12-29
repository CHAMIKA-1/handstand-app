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
    tone: 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300',
  },
  {
    nameKey: 'nav.strength',
    descKey: 'help.tab.strength',
    icon: Dumbbell,
    tone: 'bg-amber-500/12 border-amber-400/35 text-amber-300',
  },
  {
    nameKey: 'nav.daily',
    descKey: 'help.tab.daily',
    icon: CalendarCheck2,
    tone: 'bg-cyan-500/12 border-cyan-400/35 text-cyan-300',
  },
  {
    nameKey: 'nav.tools',
    descKey: 'help.tab.tools',
    icon: LayoutGrid,
    tone: 'bg-violet-500/12 border-violet-400/35 text-violet-300',
  },
  {
    nameKey: 'nav.profile',
    descKey: 'help.tab.profile',
    icon: User,
    tone: 'bg-sky-500/12 border-sky-400/35 text-sky-300',
  },
];

export function HelpSafetyModal({ open, onClose, onReplayTour, onOpenSetupWizard }) {
  const { t } = useLanguage();
  if (!open) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/84 backdrop-blur-md flex items-end sm:items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Help & Safety Center"
    >
      <div className="w-full max-w-md max-h-[86vh] overflow-y-auto pro-card rounded-3xl p-5 border border-cyan-500/35 space-y-4 celebration-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <BookOpen size={18} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-base font-black text-zinc-50 leading-tight">
                {t('help.title')}
              </h2>
              <p className="text-[11px] text-zinc-400">
                {t('help.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close help modal"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
          >
            <X size={15} />
          </button>
        </div>

        {/* Replay Quick Tour & Re-run Setup Wizard CTAs */}
        {(onReplayTour || onOpenSetupWizard) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {onReplayTour && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onReplayTour();
                }}
                className="w-full min-h-[42px] px-3 rounded-xl bg-gradient-to-r from-[var(--accent-solid,#22C55E)] to-[var(--accent-secondary,#06B6D4)] text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_18px_var(--accent-glow,rgba(57,255,20,0.25))] hover:brightness-105 transition-all"
              >
                <Play size={14} fill="currentColor" />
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
                className="w-full min-h-[42px] px-3 rounded-xl bg-amber-500/15 border border-amber-400/45 text-amber-100 hover:bg-amber-500/22 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <SlidersHorizontal size={14} className="text-amber-300" />
                <span>{t('v7.wiz.rerunBtn')}</span>
              </button>
            )}
          </div>
        )}

        {/* Tab-by-Tab Cheat Sheet */}
        <div className="space-y-2">
          <h3 className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            {t('help.cheatSheet')}
          </h3>
          <div className="space-y-1.5">
            {TAB_GUIDE.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.nameKey}
                  className="rounded-xl bg-[#070C14]/85 border border-white/[0.08] p-2.5 flex items-start gap-2.5"
                >
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${item.tone}`}
                  >
                    <Icon size={15} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-100">{t(item.nameKey)}</p>
                    <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">
                      {t(item.descKey)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wrist & Shoulder Warm-Up Safety Guidelines */}
        <div className="rounded-2xl bg-amber-950/25 border border-amber-500/35 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert size={15} strokeWidth={2} />
            <span>{t('help.safetyTitle')}</span>
          </div>
          <ul className="space-y-1.5 text-[11px] text-zinc-300 leading-relaxed">
            <li>• {t('help.safety1')}</li>
            <li>• {t('help.safety2')}</li>
            <li>• {t('help.safety3')}</li>
          </ul>
        </div>

        {/* Mobile PWA Install Instructions */}
        <div className="rounded-2xl bg-[#070C14]/90 border border-white/10 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
            <Smartphone size={15} strokeWidth={2} />
            <span>{t('help.pwaTitle')}</span>
          </div>
          <p className="text-[11px] text-zinc-300 leading-relaxed">
            <strong className="text-zinc-100">Android / Chrome:</strong> {t('help.pwaAndroid')}
          </p>
          <p className="text-[11px] text-zinc-300 leading-relaxed flex items-start gap-1.5">
            <Share size={13} className="text-cyan-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-zinc-100">iPhone Safari:</strong> {t('help.pwaIos')}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-100 font-bold text-xs transition-colors"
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
