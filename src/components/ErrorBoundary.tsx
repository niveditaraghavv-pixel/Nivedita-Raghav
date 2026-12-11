import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#0B0E23] text-slate-100">
          <div className="max-w-md w-full lavender-card border rounded-3xl p-8 text-center text-slate-900 shadow-2xl">
            <AlertTriangle className="w-10 h-10 text-violet-600 mx-auto" />
            <h1 className="mt-4 font-editorial text-2xl font-semibold text-indigo-950">
              Something interrupted the session
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              RetenSight encountered an unexpected state. Reloading restores your analytics
              workspace.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload RetenSight</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
