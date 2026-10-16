import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Mail, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from './AuthContext';
import { supabase } from '../../lib/supabaseClient';

export function ResetPasswordScreen() {
  const navigate = useNavigate();
  const { resetPassword, updatePassword, isSupabaseConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isRecoverySession, setIsRecoverySession] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Check if user came from a password recovery link
    const hash = window.location.hash;
    if (hash && hash.includes('type=recovery')) {
      setIsRecoverySession(true);
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoverySession(true);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleSendResetEmail = async (e) => {
    e.preventDefault();
    if (!email) {
      setStatusMessage({ type: 'error', text: 'Please enter your email address.' });
      return;
    }
    setSubmitting(true);
    setStatusMessage({ type: '', text: '' });

    try {
      await resetPassword(email.trim());
      setStatusMessage({
        type: 'success',
        text: 'A password recovery link has been sent to your email. Please check your inbox and spam folder.',
      });
      setEmail('');
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to send reset link.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setStatusMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setSubmitting(true);
    setStatusMessage({ type: '', text: '' });

    try {
      await updatePassword(newPassword);
      setStatusMessage({
        type: 'success',
        text: 'Your password has been updated! Redirecting to home...',
      });
      setTimeout(() => navigate('/'), 2000);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to update password.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between max-w-sm mx-auto w-full py-4">
      <div className="space-y-6">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 min-h-[44px] -ml-1 px-1"
        >
          <ArrowLeft size={16} />
          <span>Back to Sign In</span>
        </Link>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-800/50 text-[11px] font-semibold text-cyan-400">
            <KeyRound size={12} /> Account Recovery
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
            {isRecoverySession ? 'Set New Password' : 'Reset Password'}
          </h2>
          <p className="text-xs text-zinc-400">
            {isRecoverySession
              ? 'Enter your new secure password below to regain access to your account.'
              : 'Enter your account email and we will send you a secure recovery link.'}
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="bg-amber-950/40 border border-amber-800/50 rounded-xl p-3 text-xs text-amber-300 flex items-start gap-2">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-400" />
            <p>Supabase credentials not configured in .env yet. Password reset emails require active Supabase keys.</p>
          </div>
        )}

        {statusMessage.text && (
          <div
            className={`rounded-xl p-3 text-xs flex items-start gap-2 border ${
              statusMessage.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-400" />
            ) : (
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
            )}
            <p className="leading-relaxed">{statusMessage.text}</p>
          </div>
        )}

        {isRecoverySession ? (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-xl bg-neon text-zinc-950 font-bold text-sm hover:bg-neon/90 transition-all flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <span>Update Password</span>}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSendResetEmail} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="athlete@example.com"
                  className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-xl bg-neon text-zinc-950 font-bold text-sm hover:bg-neon/90 transition-all flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <span>Send Reset Link</span>}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
