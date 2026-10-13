import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, Mail, ShieldCheck } from 'lucide-react';

export function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
  };

  return (
    <div className="flex-1 flex flex-col justify-between max-w-sm mx-auto w-full py-4">
      <div className="space-y-6">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 min-h-[44px] -ml-1 px-1"
        >
          <ArrowLeft size={16} />
          <span>Back to Training</span>
        </Link>

        {/* Header */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-800/50 text-[11px] font-semibold text-cyan-400">
            <Lock size={12} /> Supabase Auth Placeholder
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-100">Welcome Back</h2>
          <p className="text-xs text-zinc-400">
            Sign in to sync your calisthenics progression, roadmap milestones, and hold timers across devices.
          </p>
        </div>

        {/* Placeholder Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="athlete@example.com"
                className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-neon text-zinc-950 font-bold text-sm hover:bg-neon/90 active:scale-98 transition-all shadow-[0_0_15px_rgba(57,255,20,0.25)] flex items-center justify-center gap-2"
          >
            <span>Sign In (Placeholder)</span>
          </button>
        </form>

        {/* Notice */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 flex items-start gap-2.5 text-xs text-zinc-400">
          <ShieldCheck size={16} className="text-cyan-400 shrink-0 mt-0.5" />
          <p>
            No Supabase connection in this task. Authentication, session persistence, and Row Level Security will be wired in upcoming modules.
          </p>
        </div>
      </div>

      <div className="text-center pt-6">
        <Link
          to="/"
          className="text-xs text-zinc-400 hover:text-neon transition-colors min-h-[44px] inline-flex items-center"
        >
          Continue as Guest (Offline Mode) &rarr;
        </Link>
      </div>
    </div>
  );
}
