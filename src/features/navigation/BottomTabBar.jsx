import { Link, useLocation } from 'react-router-dom';
import { CalendarCheck2, Dumbbell, Flame, LayoutGrid, User } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { prefetchRouteChunk } from '../../lib/routePrefetch';

const NAV_ITEMS = [
  {
    id: 'handstand',
    labelKey: 'nav.handstand',
    to: '/',
    icon: Flame,
    accent: 'neon',
    matchPaths: ['/', '/workout', '/handstand', '/roadmap'],
    matchPrefixes: ['/day/', '/phase-test/'],
  },
  {
    id: 'strength',
    labelKey: 'nav.strength',
    to: '/strength',
    icon: Dumbbell,
    accent: 'amber',
    matchPaths: ['/strength'],
    matchPrefixes: ['/strength/'],
  },
  {
    id: 'daily',
    labelKey: 'nav.daily',
    to: '/daily',
    icon: CalendarCheck2,
    accent: 'cyan',
    matchPaths: ['/daily', '/health'],
    matchPrefixes: ['/daily/', '/health/'],
  },
  {
    id: 'tools',
    labelKey: 'nav.tools',
    to: '/tools',
    icon: LayoutGrid,
    accent: 'violet',
    matchPaths: ['/tools'],
    matchPrefixes: ['/tools/'],
  },
  {
    id: 'profile',
    labelKey: 'nav.profile',
    to: '/profile',
    icon: User,
    accent: 'neon',
    matchPaths: ['/profile'],
    matchPrefixes: ['/profile/'],
  },
];

function isItemActive(item, pathname) {
  if (item.matchPaths.includes(pathname)) return true;
  return item.matchPrefixes.some((prefix) => pathname.startsWith(prefix));
}

export function BottomTabBar({ wide = false }) {
  const location = useLocation();
  const { t } = useLanguage();

  return (
    <div className="pointer-events-none fixed bottom-0 inset-x-0 z-50 flex justify-center sm:px-4">
      <nav
        aria-label="Bottom Navigation"
        className={`pointer-events-auto w-full bg-[#080C14]/96 backdrop-blur-2xl border-t border-white/12 sm:border-x sm:border-white/[0.1] sm:rounded-t-2xl pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-10px_35px_rgba(0,0,0,0.68)] transition-colors duration-200 ${
          wide ? 'max-w-5xl' : 'max-w-lg'
        }`}
      >
        <div className="w-full mx-auto flex items-center justify-around px-2 sm:px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = isItemActive(item, location.pathname);
          const isAmber = item.accent === 'amber';
          const isCyan = item.accent === 'cyan';
          const isViolet = item.accent === 'violet';

          const activeColorStyle = !isActive
            ? undefined
            : isAmber
              ? { color: '#F59E0B' }
              : isCyan
                ? { color: '#22D3EE' }
                : isViolet
                  ? { color: '#C084FC' }
                  : { color: 'var(--accent-primary, #39FF14)' };

          const topBarStyle = isAmber
            ? {
                background: 'linear-gradient(90deg, #F97316, #F59E0B, #EC4899)',
                boxShadow: '0 0 14px #F59E0B',
              }
            : isCyan
              ? {
                  background: 'linear-gradient(90deg, #06B6D4, #38BDF8)',
                  boxShadow: '0 0 14px #06B6D4',
                }
              : isViolet
                ? {
                    background: 'linear-gradient(90deg, #A855F7, #EC4899)',
                    boxShadow: '0 0 14px #A855F7',
                  }
                : {
                    background:
                      'linear-gradient(90deg, var(--accent-secondary, #06B6D4), var(--accent-primary, #39FF14))',
                    boxShadow: '0 0 14px var(--accent-primary, #39FF14)',
                  };

          const auraBg = isAmber
            ? 'linear-gradient(180deg, #F59E0B, transparent)'
            : isCyan
              ? 'linear-gradient(180deg, #06B6D4, transparent)'
              : isViolet
                ? 'linear-gradient(180deg, #A855F7, transparent)'
                : 'linear-gradient(180deg, var(--accent-primary, #39FF14), transparent)';

          return (
            <Link
              key={item.id}
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              onPointerEnter={() => prefetchRouteChunk(item.to)}
              onTouchStart={() => prefetchRouteChunk(item.to)}
              className={`group relative flex-1 min-h-[52px] min-w-[44px] flex flex-col items-center justify-center py-1 transition-all duration-200 select-none ${
                isActive ? 'font-bold' : 'text-zinc-400 hover:text-zinc-100 focus:text-zinc-100'
              }`}
              style={activeColorStyle}
            >
              {isActive && (
                <>
                  <span
                    className="absolute top-0.5 w-9 h-1 rounded-full"
                    style={topBarStyle}
                  />
                  <span
                    className="pointer-events-none absolute inset-x-1.5 inset-y-1 rounded-xl opacity-15"
                    style={{ background: auraBg }}
                  />
                </>
              )}
              <Icon
                size={20}
                strokeWidth={isActive ? 2.2 : 1.75}
                className={`relative transition-transform duration-200 ${
                  isActive ? 'scale-110' : 'group-hover:scale-105'
                }`}
              />
              <span className="relative text-[10px] tracking-wide mt-1 leading-none whitespace-nowrap">
                {t(item.labelKey)}
              </span>
            </Link>
          );
        })}
        </div>
      </nav>
    </div>
  );
}
