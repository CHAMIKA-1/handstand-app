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
    matchPaths: ['/', '/workout', '/handstand', '/roadmap'],
    matchPrefixes: ['/day/', '/phase-test/'],
  },
  {
    id: 'strength',
    labelKey: 'nav.strength',
    to: '/strength',
    icon: Dumbbell,
    matchPaths: ['/strength'],
    matchPrefixes: ['/strength/'],
  },
  {
    id: 'daily',
    labelKey: 'nav.daily',
    to: '/daily',
    icon: CalendarCheck2,
    matchPaths: ['/daily', '/health'],
    matchPrefixes: ['/daily/', '/health/'],
  },
  {
    id: 'tools',
    labelKey: 'nav.tools',
    to: '/tools',
    icon: LayoutGrid,
    matchPaths: ['/tools'],
    matchPrefixes: ['/tools/'],
  },
  {
    id: 'profile',
    labelKey: 'nav.profile',
    to: '/profile',
    icon: User,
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
        className={`pointer-events-auto w-full bg-[var(--app-surface,#FFFFFF)] border-t border-[var(--app-border,#E8EDF5)] sm:border-x sm:rounded-t-2xl pb-[max(0.6rem,env(safe-area-inset-bottom,0px))] shadow-[0_-4px_18px_rgba(15,23,42,0.05)] transition-colors duration-200 ${
          wide ? 'max-w-5xl' : 'max-w-lg'
        }`}
      >
        <div className="w-full mx-auto flex items-center justify-around px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = isItemActive(item, location.pathname);

            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                onPointerEnter={() => prefetchRouteChunk(item.to)}
                onTouchStart={() => prefetchRouteChunk(item.to)}
                className={`relative flex-1 min-h-[56px] min-w-[44px] flex flex-col items-center justify-center py-1.5 rounded-xl outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30 transition-colors duration-200 select-none ${
                  isActive
                    ? 'text-[#0D5BFF] font-semibold'
                    : 'text-[#8A94A6] hover:text-[var(--app-text,#111827)]'
                }`}
              >
                <span
                  className={`flex items-center justify-center rounded-full transition-colors duration-200 ${
                    isActive
                      ? 'bg-[#EEF4FF] dark:bg-[#0D5BFF]/20 px-3.5 py-1'
                      : 'px-3.5 py-1 bg-transparent'
                  }`}
                >
                  <Icon size={20} strokeWidth={isActive ? 2.3 : 1.8} />
                </span>
                <span className="text-[10px] tracking-tight mt-0.5 leading-none whitespace-nowrap">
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
