import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../features/i18n/LanguageContext';

const SPLASH_SESSION_KEY = 'v8_splash_shown';
const AUTO_DISMISS_MS = 1350;
const FADE_OUT_MS = 260;

/**
 * V8 Cinematic Native Launch Splash Screen.
 * Triggers once per browser session (`sessionStorage` key `v8_splash_shown`),
 * auto-dismissing smoothly after ~1.35s (tap anywhere to skip immediately).
 * Never blocks auth or data loading underneath.
 */
export function AppSplashScreen() {
  const { t } = useLanguage();

  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return undefined;
    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in restricted environments
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const holdMs = prefersReduced ? 450 : AUTO_DISMISS_MS;

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, holdMs);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, holdMs + FADE_OUT_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  const handleSkipNow = () => {
    if (fading) return;
    setFading(true);
    window.setTimeout(() => setVisible(false), 180);
  };

  const splashNode = (
    <div
      role="status"
      aria-label="Loading Handstand Pro"
      onClick={handleSkipNow}
      className={`fixed inset-0 z-[10000] bg-[#080C16] flex flex-col justify-end select-none cursor-pointer transition-opacity duration-200 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed studio photography backdrop */}
      <img
        src="/images/splash-bg.jpeg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Deep smooth dark gradient overlay for crisp foreground readability */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,12,22,0.35) 0%, rgba(8,12,22,0.58) 48%, rgba(8,12,22,0.94) 100%)',
        }}
      />

      {/* Lower-Center Clean Brand Lockup + Slim Native Progress Bar */}
      <div className="relative z-10 w-full max-w-md mx-auto px-7 pb-[max(2.75rem,env(safe-area-inset-bottom,0px))] flex flex-col items-center text-center">
        {/* Official App Emblem */}
        <div className="w-20 h-20 rounded-[22px] overflow-hidden shadow-[0_14px_38px_rgba(245,158,11,0.22),0_4px_18px_rgba(0,0,0,0.6)]">
          <img
            src="/images/app-logo.png"
            alt="Handstand Pro logo"
            className="w-full h-full object-cover block"
          />
        </div>

        {/* Crisp Brand Wordmark */}
        <h1 className="mt-5 text-[28px] sm:text-[30px] font-extrabold tracking-tight uppercase leading-none text-white">
          HANDSTAND{' '}
          <span className="text-[#F59E0B]">PRO</span>
        </h1>

        <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-300/90">
          {t('v8.splashSubtitle')}
        </p>

        {/* Bottom Slim Native Loading Bar (4px height, 0% -> 100% smooth fill) */}
        <div className="w-full max-w-[240px] mt-8 space-y-2.5">
          <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
            <div className="h-full w-full rounded-full bg-gradient-to-r from-[#0D5BFF] via-[#38BDF8] to-[#F59E0B] origin-left v8-splash-progress" />
          </div>
          <p className="text-[11px] font-medium text-slate-400 tracking-wide">
            {t('v8.splashLoading')}
          </p>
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
