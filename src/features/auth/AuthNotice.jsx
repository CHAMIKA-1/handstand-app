import { AlertCircle, ShieldCheck } from 'lucide-react';

export function AuthNotice({ isSupabaseConfigured, errorMsg, infoMsg }) {
  return (
    <div className="space-y-2">
      {!isSupabaseConfigured && (
        <div className="bg-amber-950/40 border border-amber-800/50 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-300">
          <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <p>Supabase credentials missing in .env. Configure them to enable cloud auth, or use Guest Mode below.</p>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-950/50 border border-rose-800/60 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-300">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div className="bg-cyan-950/50 border border-cyan-800/60 rounded-xl p-3 flex items-start gap-2 text-xs text-cyan-300">
          <ShieldCheck size={16} className="shrink-0 mt-0.5 text-cyan-400" />
          <span>{infoMsg}</span>
        </div>
      )}
    </div>
  );
}
