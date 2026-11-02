import { Outlet, useLocation } from 'react-router-dom';
import { BottomTabBar } from './BottomTabBar';
import { Zap } from 'lucide-react';

export function AppShell() {
  const location = useLocation();
  const isMinimalLayout = [
    '/login',
    '/reset-password',
    '/onboarding',
    '/placement',
    '/terms',
    '/privacy',
  ].includes(location.pathname);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center">
      {/* Mobile container constraint: 390px-480px width mobile viewport */}
      <div className="w-full max-w-md min-h-screen bg-zinc-950 flex flex-col relative border-x border-zinc-900/60 shadow-2xl">
        {/* Mobile Header (hidden on auth & onboarding flows) */}
        {!isMinimalLayout && (
          <header className="sticky top-0 z-40 bg-zinc-950/85 backdrop-blur-md border-b border-zinc-800/80 px-4 pt-safe py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow-inner">
                <Zap size={16} className="text-neon" />
              </div>
              <div>
                <h1 className="text-sm font-bold tracking-tight text-zinc-100 flex items-center gap-1.5">
                  6 Month Handstand
                  <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-800/50">
                    Phase 1
                  </span>
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-neon animate-pulse" />
              <span className="text-xs font-mono text-zinc-400">Day 1</span>
            </div>
          </header>
        )}

        {/* Screen Content */}
        <main className={`flex-1 flex flex-col px-4 py-4 ${!isMinimalLayout ? 'pb-24' : ''}`}>
          <Outlet />
        </main>

        {/* Bottom Tab Bar (hidden on auth & onboarding flows) */}
        {!isMinimalLayout && <BottomTabBar />}
      </div>
    </div>
  );
}
