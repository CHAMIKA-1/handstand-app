import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldAlert } from 'lucide-react';

export function TermsScreen() {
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
          <FileText size={12} /> Terms of Service
        </div>
        <h2 className="text-xl font-bold text-zinc-100">Terms of Service (Placeholder)</h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Welcome to the 6 Month in Handstand and Health training platform. By using this service, you agree to follow our training guidelines responsibly.
        </p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3 text-xs text-zinc-300">
        <div className="flex items-center gap-2 text-amber-400 font-semibold">
          <ShieldAlert size={16} />
          <span>Placeholder Legal Notice</span>
        </div>
        <p className="text-zinc-400 leading-relaxed">
          Full legal terms and conditions will be provided in a future update. This application offers fitness instruction for educational purposes. Users assume full responsibility for physical risks inherent in calisthenics training.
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
