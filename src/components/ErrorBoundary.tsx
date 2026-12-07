import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#071B3B] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white/5 border border-white/15 rounded-2xl p-8">
            <div className="flex items-center gap-3 text-[#DCEEFF] mb-4">
              <AlertTriangle className="w-6 h-6 text-[#168BFF]" />
              <h1 className="text-xl font-semibold">Something went wrong</h1>
            </div>
            <p className="text-sm text-[#E8EDF4]/80 leading-relaxed mb-6">
              We encountered an unexpected error while rendering this view. You can
              reload the page or return to the homepage.
            </p>
            <pre className="text-xs font-mono bg-black/30 border border-white/10 rounded-lg p-3 text-[#DCEEFF] overflow-x-auto mb-6">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#1274D9] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
