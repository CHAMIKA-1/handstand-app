import React from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error) {
    // Keep console telemetry for debugging without crashing the entire UI
    console.error('App ErrorBoundary caught error:', error);
  }

  handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080C14] text-zinc-100 flex items-center justify-center p-5">
          <div className="w-full max-w-sm pro-card rounded-3xl p-6 border border-rose-500/35 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <TriangleAlert size={26} strokeWidth={1.9} />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-black text-zinc-50">Something Went Wrong</h1>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Your workout progress is safely saved. Reload the app cleanly to resume where you left off.
              </p>
              {this.state.errorMessage && (
                <p className="text-[10px] font-mono text-rose-300/80 bg-rose-950/40 border border-rose-500/25 rounded-lg px-2.5 py-1.5 break-words mt-2">
                  {this.state.errorMessage}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950 font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 transition-all"
            >
              <RefreshCw size={16} strokeWidth={2.2} />
              <span>Reload Safely</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
