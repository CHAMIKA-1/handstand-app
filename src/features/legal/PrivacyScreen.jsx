import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Lock } from 'lucide-react';

export function PrivacyScreen() {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col max-w-sm mx-auto w-full py-4 space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 min-h-[44px] -ml-1 px-1 self-start"
      >
        <ArrowLeft size={16} />
        <span>Back</span>
      </button>

      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-800/50 text-[11px] font-semibold text-cyan-400">
          <Shield size={12} /> Privacy Policy
        </div>
        <h2 className="text-xl font-bold text-zinc-100">Privacy Policy (Placeholder)</h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Your privacy and health data isolation are paramount. All health metrics and training logs are strictly protected.
        </p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3 text-xs text-zinc-300">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold">
          <Lock size={16} />
          <span>Data Isolation Principles</span>
        </div>
        <p className="text-zinc-400 leading-relaxed">
          Database access is guarded by PostgreSQL Row Level Security (RLS) bound to your unique auth identifier. Individual health screening responses are never stored; only an aggregate medical flag is retained for safety alerts.
        </p>
      </div>

      <div className="pt-2">
        <Link
          to="/login"
          className="text-xs text-neon hover:underline min-h-[44px] inline-flex items-center"
        >
          Return to Sign In &rarr;
        </Link>
      </div>
    </div>
  );
}
