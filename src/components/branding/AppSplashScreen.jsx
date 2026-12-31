import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../features/i18n/LanguageContext';

const FILL_DURATION_MS = 3400;
const FADE_OUT_MS = 400;
const SKIP_HINT_DELAY_MS = 1200;

function notifySplashEnded() {
  if (typeof window === 'undefined') return;
  window.__v8SplashEnded = true;
  window.dispatchEvent(new CustomEvent('v8-splash-ended'));
}

/**
 * V8.1 3.8-Second Cinematic Native Launch Splash Screen.
 * - Seamlessly removes the 0ms pre-JS #initial-boot-screen once mounted (zero white flash)
 * - 3400ms smooth eased 0% -> 100% progress + 400ms fade-out = 3800ms total
 * - Instant tap-anywhere-to-skip with subtle "Tap to skip" hint appearing after 1.2s
 * - Hands off theme-color & root background smoothly to Light (#F5F7FA) / Dark (#0F172A) on finish
 */
export function AppSplashScreen() {
  const { t } = useLanguage();

  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showSkipHint, setShowSkipHint] = useState(false);

  // Seamlessly remove the 0ms pre-JS Royal Navy boot screen right after first React paint
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const raf = window.requestAnimationFrame(() => {
      const bootEl = document.getElementById('initial-boot-screen');
      if (bootEl && bootEl.parentNode) {
        bootEl.parentNode.removeChild(bootEl);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const fillMs = prefersReduced ? 650 : FILL_DURATION_MS;

    const startTs = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - startTs;
      const linear = Math.min(1, Math.max(0, elapsed / fillMs));
      const eased = 1 - Math.pow(1 - linear, 2.4);
      setProgress(Math.round(eased * 100));
      if (linear < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    const hintTimer = window.setTimeout(
      () => setShowSkipHint(true),
      prefersReduced ? 200 : SKIP_HINT_DELAY_MS
    );

    const fadeTimer = window.setTimeout(() => {
      setProgress(100);
      setFading(true);
      notifySplashEnded();
    }, fillMs);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, fillMs + FADE_OUT_MS);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(hintTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  const handleSkipNow = () => {
    if (fading) return;
    setFading(true);
    notifySplashEnded();
    window.setTimeout(() => setVisible(false), 200);
  };

  const statusCaption =
    progress < 35
      ? t('v81.splashCap1')
      : progress < 75
        ? t('v81.splashCap2')
        : t('v81.splashCap3');

  const splashNode = (
    <div
      role="status"
      aria-label="Loading Handstand Pro"
      onClick={handleSkipNow}
      className={`fixed inset-0 z-[10000] bg-[#070D1D] flex flex-col justify-between overflow-hidden select-none cursor-pointer transition-opacity duration-[400ms] ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed studio photography with subtle 3.8s Ken Burns zoom */}
      <img
        src="/images/splash-bg.jpeg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center v8-splash-kenburns"
      />

      {/* Smooth dark royal-navy editorial vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(7,13,29,0.42) 0%, rgba(11,18,36,0.58) 46%, rgba(7,13,29,0.95) 100%)',
        }}
      />

      {/* Top Skip Hint (fades in smoothly at 1.2s) */}
      <div className="relative z-10 w-full max-w-md mx-auto px-6 pt-[max(1.25rem,env(safe-area-inset-top,0px))] flex justify-end">
        <span
          className={`px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm text-[11px] font-semibold text-white/75 tracking-wide transition-opacity duration-500 ${
            showSkipHint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {t('v81.tapToSkip')}
        </span>
      </div>

      {/* Lower-Center Brand Lockup + Sleek 3.8s Progress Bar */}
      <div className="relative z-10 w-full max-w-md mx-auto px-7 pb-[max(2.75rem,env(safe-area-inset-bottom,0px))] flex flex-col items-center text-center">
        {/* Official Winged Emblem with Soft Warm-Gold Ambient Aura Pulse */}
        <div className="relative v8-splash-logo-in">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 rounded-[28px] v8-splash-gold-aura"
            style={{
              background:
                'radial-gradient(circle, rgba(245,158,11,0.38) 0%, rgba(13,91,255,0.16) 55%, transparent 75%)',
            }}
          />
          <div className="relative w-24 h-24 rounded-[24px] overflow-hidden border border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.65)] bg-[#070D1D]">
            <img
              src="/images/app-logo.png?v=8"
              alt="Handstand Pro logo"
              className="w-full h-full object-cover block"
            />
          </div>
        </div>

        {/* Crisp Brand Wordmark */}
        <div className="v8-splash-title-in">
          <h1 className="mt-5 text-[30px] sm:text-[32px] font-extrabold tracking-tight uppercase leading-none text-white">
            HANDSTAND{' '}
            <span className="text-[#F59E0B]">PRO</span>
          </h1>

          <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-200/85">
            {t('v8.splashSubtitle')}
          </p>
        </div>

        {/* Bottom Sleek Loading Bar (h-1.5) + Live Percentage + Cycling Status Caption */}
        <div className="w-full max-w-[268px] mt-8 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300/90">
            <span className="truncate pr-2">{statusCaption}</span>
            <span className="tabular-nums font-bold text-white shrink-0">
              {progress}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0D5BFF] via-[#38BDF8] to-[#F59E0B] transition-[width] duration-75 ease-linear"
              style={{ width: `${Math.max(3, progress)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(splashNode, document.body);
  }
  return splashNode;
}

export default AppSplashScreen;
