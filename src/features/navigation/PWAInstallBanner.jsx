import { createPortal } from 'react-dom';
import { Download, Smartphone, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export function IOSInstallModal({ open, onClose }) {
  if (!open) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Install on iPhone or iPad"
    >
      <div className="w-full max-w-sm pro-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
            <Smartphone size={15} />
            <span>Install on iOS Safari</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close iOS install instructions"
            className="p-1.5 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>

        <ol className="space-y-3 text-xs text-zinc-300">
          <li className="flex items-start gap-3 bg-[#0A0F14]/80 border border-white/10 rounded-xl p-3">
            <Share size={18} className="text-cyan-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-zinc-100 block">1. Tap the Share button</strong>
              Look for the <span className="text-cyan-300 font-semibold">Share ↑</span> icon in Safari&apos;s bottom toolbar.
            </span>
          </li>
          <li className="flex items-start gap-3 bg-[#0A0F14]/80 border border-white/10 rounded-xl p-3">
            <PlusSquare size={18} className="text-[#22C55E] shrink-0 mt-0.5" />
            <span>
              <strong className="text-zinc-100 block">2. Tap &quot;Add to Home Screen&quot;</strong>
              Scroll down in the share sheet and confirm <span className="text-[#22C55E] font-semibold">Add</span> to launch fullscreen offline.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#22C55E] text-zinc-950 font-bold text-xs"
        >
          Got It
        </button>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

export function PWAInstallBanner() {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isDismissed,
    dismissBanner,
    installApp,
    showIOSGuide,
    setShowIOSGuide,
  } = usePWAInstall();

  if (isInstalled || isDismissed || (!isInstallable && !isIOS)) {
    return <IOSInstallModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />;
  }

  return (
    <>
      <div className="mb-3 pro-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 border-cyan-500/30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#06B6D4]/25 to-[#22C55E]/25 border border-white/10 flex items-center justify-center shrink-0">
            <Download size={15} className="text-[#22C55E]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-zinc-100 truncate">Install App on Phone</p>
            <p className="text-[11px] text-zinc-400 truncate">
              {isInstallable ? '1-tap standalone offline access' : 'Add to iPhone Home Screen'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={isInstallable ? installApp : () => setShowIOSGuide(true)}
            className="min-h-[34px] px-3 rounded-lg bg-[#22C55E] text-zinc-950 font-bold text-[11px] hover:bg-[#22C55E]/90 active:scale-95 transition-all"
          >
            {isInstallable ? 'Install' : 'How'}
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss install banner"
            className="min-h-[34px] min-w-[34px] rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-zinc-200"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <IOSInstallModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
    </>
  );
}
