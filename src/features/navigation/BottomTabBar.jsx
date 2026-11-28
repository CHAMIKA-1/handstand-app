import { NavLink } from 'react-router-dom';
import { Dumbbell, MapPin, Activity, User } from 'lucide-react';

const navItems = [
  {
    name: 'Workout',
    to: '/',
    icon: Dumbbell,
  },
  {
    name: 'Roadmap',
    to: '/roadmap',
    icon: MapPin,
  },
  {
    name: 'Health',
    to: '/health',
    icon: Activity,
  },
  {
    name: 'Profile',
    to: '/profile',
    icon: User,
  },
];

export function BottomTabBar() {
  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 bg-[#0A0F14]/92 backdrop-blur-xl border-t border-white/10 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-8px_30px_rgba(0,0,0,0.45)] transition-colors duration-200"
    >
      <div className="max-w-md mx-auto px-2 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `group relative flex-1 min-h-[48px] min-w-[44px] flex flex-col items-center justify-center py-1 transition-all select-none ${
                  isActive
                    ? 'text-neon font-medium'
                    : 'text-zinc-400 hover:text-zinc-200 focus:text-zinc-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Subtle active glow pill */}
                  {isActive && (
                    <span className="absolute top-1 w-8 h-1 rounded-full bg-neon shadow-[0_0_10px_#39FF14]" />
                  )}
                  <Icon
                    size={22}
                    className={`transition-transform duration-150 ${
                      isActive ? 'scale-110 stroke-[2.25]' : 'group-hover:scale-105 stroke-[1.75]'
                    }`}
                  />
                  <span className="text-[11px] tracking-wide mt-1 leading-none">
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
