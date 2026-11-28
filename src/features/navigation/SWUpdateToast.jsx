import { useState, useEffect } from 'react';
import { RefreshCw, X } from 'lucide-react';

export function SWUpdateToast() {
  const [updateHandler, setUpdateHandler] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onNeedRefresh = (event) => {
      if (typeof event.detail?.updateSW === 'function') {
        setUpdateHandler(() => event.detail.updateSW);
      }
    };
    window.addEventListener('pwa-need-refresh', onNeedRefresh);
    return () => window.removeEventListener('pwa-need-refresh', onNeedRefresh);
  }, []);

  if (!updateHandler) return null;

  return (
    <div
      role="status"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm pro-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 border-[#22C55E]/40 shadow-[0_0_24px_rgba(34,197,94,0.25)]"
    >
      <div className="flex items-center gap-2 min-w-0">
        <RefreshCw size={15} className="text-[#22C55E] shrink-0" />
        <span className="text-xs font-semibold text-zinc-100 truncate">
          New Update Available
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => updateHandler(true)}
          className="min-h-[32px] px-3 rounded-lg bg-[#22C55E] text-zinc-950 font-bold text-[11px]"
        >
          Refresh
        </button>
        <button
          type="button"
          onClick={() => setUpdateHandler(null)}
          aria-label="Dismiss update notification"
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
