import { AlertCircle, ShieldCheck } from 'lucide-react';

export function AuthNotice({ isSupabaseConfigured, isLocalMode, errorMsg, infoMsg }) {
  const showLocalNotice = !isSupabaseConfigured || isLocalMode;

  return (
    <div className="space-y-2">
      {showLocalNotice && (
        <div className="bg-cyan-950/40 border border-cyan-800/50 rounded-xl p-3 flex items-start gap-2.5 text-xs text-cyan-300">
          <ShieldCheck size={16} className="text-cyan-400 shrink-0 mt-0.5" />
          <p>Local Storage mode active. Accounts and workouts are saved on this device without cloud errors.</p>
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
