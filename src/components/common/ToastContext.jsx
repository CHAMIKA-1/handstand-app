import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, Info, TriangleAlert, Trophy, X } from 'lucide-react';
import { ConfettiBurst } from './ConfettiBurst';

const ToastContext = createContext(null);

const TONE_MAP = {
  success: {
    icon: CheckCircle2,
    box: 'border-emerald-400/50 bg-[#081512]/95 text-emerald-200 shadow-[0_10px_28px_rgba(16,185,129,0.25)]',
    iconCls: 'text-emerald-400',
  },
  badge: {
    icon: Trophy,
    box: 'border-amber-400/60 bg-[#181107]/95 text-amber-100 shadow-[0_10px_30px_rgba(245,158,11,0.3)]',
    iconCls: 'text-amber-400',
  },
  error: {
    icon: TriangleAlert,
    box: 'border-rose-400/55 bg-[#1B0A10]/95 text-rose-100 shadow-[0_10px_28px_rgba(244,63,94,0.28)]',
    iconCls: 'text-rose-400',
  },
  info: {
    icon: Info,
    box: 'border-cyan-400/50 bg-[#08131E]/95 text-cyan-100 shadow-[0_10px_28px_rgba(6,182,212,0.25)]',
    iconCls: 'text-cyan-400',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type = 'success', title = '', message = '', duration = 3200 }) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, message }]);
      if (duration > 0 && typeof window !== 'undefined') {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
      return id;
    },
    []
  );

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Floating Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-[max(0.9rem,env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-[95] w-[calc(100%-1.5rem)] max-w-sm space-y-2"
      >
        {toasts.map((t) => {
          const cfg = TONE_MAP[t.type] || TONE_MAP.info;
          const Icon = cfg.icon;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-2xl border backdrop-blur-xl px-3.5 py-2.5 flex items-start gap-2.5 celebration-modal-in ${cfg.box}`}
            >
              <Icon size={17} strokeWidth={2} className={`shrink-0 mt-0.5 ${cfg.iconCls}`} />
              <div className="min-w-0 flex-1 text-xs leading-snug">
                {t.title && <p className="font-extrabold">{t.title}</p>}
                {t.message && <p className="opacity-90 mt-0.5">{t.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg opacity-70 hover:opacity-100 shrink-0"
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
      <ConfettiBurst />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      showToast: () => {},
      dismissToast: () => {},
    };
  }
  return ctx;
}
