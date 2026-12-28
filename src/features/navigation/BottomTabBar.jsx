import { NavLink } from 'react-router-dom';
import { Dumbbell, MapPin, Activity, User } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { isStrengthAdminUser } from '../strength/strengthAuth';

const baseNavItems = [
  {
    name: 'Workout',
    to: '/',
    icon: Dumbbell,
    accent: 'neon',
  },
  {
    name: 'Roadmap',
    to: '/roadmap',
    icon: MapPin,
    accent: 'neon',
  },
  {
    name: 'Health',
    to: '/health',
    icon: Activity,
    accent: 'neon',
  },
  {
    name: 'Profile',
    to: '/profile',
    icon: User,
    accent: 'neon',
  },
];

const strengthTabItem = {
  name: 'Strength',
  to: '/strength',
  icon: Dumbbell,
  accent: 'amber',
};

export function BottomTabBar() {
  const { user, profile, session } = useAuth();
  const showStrengthTab = isStrengthAdminUser(user, profile, session);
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
              className={({ isActive }) =>
                `group relative flex-1 min-h-[50px] min-w-[44px] flex flex-col items-center justify-center py-1 transition-all duration-200 select-none ${
                  isActive
                    ? isAmber
                      ? 'text-[#F59E0B] font-bold'
                      : 'text-neon font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100 focus:text-zinc-100'
                }`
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
                            : 'bg-gradient-to-r from-[#06B6D4] via-[#39FF14] to-[#10B981] shadow-[0_0_14px_#39FF14]'
                        }`}
                      />
                      <span
                        className={`pointer-events-none absolute inset-x-2 inset-y-1 rounded-xl opacity-15 ${
                          isAmber
                            ? 'bg-gradient-to-b from-[#F59E0B] to-transparent'
                            : 'bg-gradient-to-b from-[#39FF14] to-transparent'
                        }`}
                      />
                    </>
                  )}
                  <Icon
                    size={showStrengthTab ? 20 : 22}
                    className={`relative transition-transform duration-200 ${
                      isActive
                        ? isAmber
                          ? 'scale-110 stroke-[2.3] drop-shadow-[0_0_8px_rgba(245,158,11,0.7)]'
                          : 'scale-110 stroke-[2.3] drop-shadow-[0_0_8px_rgba(57,255,20,0.65)]'
                        : 'group-hover:scale-105 stroke-[1.75]'
                    }`}
                  />
                  <span
                    className={`relative tracking-wide mt-1 leading-none whitespace-nowrap ${
                      showStrengthTab ? 'text-[10px]' : 'text-[11px]'
                    }`}
                  >
                    {item.name}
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
