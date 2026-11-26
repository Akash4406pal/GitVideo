"use client";

import React, { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Enterprise React Error Boundary.
 * Catches render errors anywhere in the child component tree,
 * logs them safely, and renders a fallback UI instead of crashing the app.
 */
export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("[ErrorBoundary] Unhandled UI component crash:", error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[280px] w-full flex flex-col items-center justify-center p-6 rounded-2xl bg-[#0d1117] border border-red-500/30 text-white text-center shadow-xl">
          <div className="w-12 h-12 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center justify-center text-red-400 mb-3">
            <span className="material-symbols-outlined text-2xl">report_problem</span>
          </div>
          <h3 className="text-base font-bold text-red-200">Component Render Interrupted</h3>
          <p className="text-xs text-gray-400 max-w-md mt-1 mb-4 leading-relaxed font-mono">
            {this.state.error?.message || "An unexpected rendering fault occurred in this section."}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-semibold text-white transition-all cursor-pointer flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-sm">refresh</span>
            <span>Reload Component</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
