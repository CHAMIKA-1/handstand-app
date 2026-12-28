import { NavLink } from 'react-router-dom';
import { Dumbbell, MapPin, Activity, User } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { canAccessStrength } from '../strength/strengthAuth';
import { useLanguage } from '../i18n/LanguageContext';
import { prefetchRouteChunk } from '../../lib/routePrefetch';

const baseNavItems = [
  {
    name: 'Workout',
    labelKey: 'nav.workout',
    to: '/',
    icon: Dumbbell,
    accent: 'neon',
  },
  {
    name: 'Roadmap',
    labelKey: 'nav.roadmap',
    to: '/roadmap',
    icon: MapPin,
    accent: 'neon',
  },
  {
    name: 'Health',
    labelKey: 'nav.health',
    to: '/health',
    icon: Activity,
    accent: 'neon',
  },
  {
    name: 'Profile',
    labelKey: 'nav.profile',
    to: '/profile',
    icon: User,
    accent: 'neon',
  },
];

const strengthTabItem = {
  name: 'Strength',
  labelKey: 'nav.strength',
  to: '/strength',
  icon: Dumbbell,
  accent: 'amber',
};

export function BottomTabBar() {
  const { user, session } = useAuth();
  const { t } = useLanguage();
  const showStrengthTab = canAccessStrength(user, session);
  const navItems = showStrengthTab ? [...baseNavItems, strengthTabItem] : baseNavItems;

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 bg-[#080C14]/94 backdrop-blur-2xl border-t border-white/12 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-10px_35px_rgba(0,0,0,0.6)] transition-colors duration-200"
    >
      <div className={`max-w-md mx-auto flex items-center justify-around ${showStrengthTab ? 'px-1' : 'px-2'}`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isAmber = item.accent === 'amber';
          return (
            <NavLink
              key={item.name}
              to={item.to}
              end={item.to === '/'}
              onPointerEnter={() => prefetchRouteChunk(item.to)}
              onTouchStart={() => prefetchRouteChunk(item.to)}
              className={({ isActive }) =>
                `group relative flex-1 min-h-[50px] min-w-[44px] flex flex-col items-center justify-center py-1 transition-all duration-200 select-none ${
                  isActive
                    ? isAmber
                      ? 'text-[#F59E0B] font-bold'
                      : 'font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100 focus:text-zinc-100'
                }`
              }
              style={({ isActive }) =>
                isActive && !isAmber
                  ? { color: 'var(--accent-primary, #39FF14)' }
                  : undefined
              }
            >
              {({ isActive }) => (
                <>
                  {/* Luminous active top glow indicator */}
                  {isActive && (
                    <>
                      <span
                        className={`absolute top-0.5 w-9 h-1 rounded-full ${
                          isAmber
                            ? 'bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#EC4899] shadow-[0_0_14px_#F59E0B]'
                            : ''
                        }`}
                        style={
                          !isAmber
                            ? {
                                background:
                                  'linear-gradient(90deg, var(--accent-secondary, #06B6D4), var(--accent-primary, #39FF14))',
                                boxShadow: '0 0 14px var(--accent-primary, #39FF14)',
                              }
                            : undefined
                        }
                      />
                      <span
                        className={`pointer-events-none absolute inset-x-2 inset-y-1 rounded-xl opacity-15 ${
                          isAmber ? 'bg-gradient-to-b from-[#F59E0B] to-transparent' : ''
                        }`}
                        style={
                          !isAmber
                            ? {
                                background:
                                  'linear-gradient(180deg, var(--accent-primary, #39FF14), transparent)',
                              }
                            : undefined
                        }
                      />
                    </>
                  )}
                  <Icon
                    size={showStrengthTab ? 20 : 22}
                    strokeWidth={isActive ? 2.15 : 1.75}
                    className={`relative transition-transform duration-200 ${
                      isActive
                        ? isAmber
                          ? 'scale-110 drop-shadow-[0_0_8px_rgba(245,158,11,0.7)]'
                          : 'scale-110'
                        : 'group-hover:scale-105'
                    }`}
                  />
                  <span
                    className={`relative tracking-wide mt-1 leading-none whitespace-nowrap ${
                      showStrengthTab ? 'text-[10px]' : 'text-[11px]'
                    }`}
                  >
                    {t(item.labelKey)}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
