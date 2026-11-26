"use client";

import React, { type ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import type { Session } from "next-auth";
import { PipelineProvider } from "@/context/PipelineContext";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

interface AppProvidersProps {
  children: ReactNode;
  session?: Session | null;
}

/**
 * Root composition provider for GitVideo Frontend Studio.
 * Unifies NextAuth session management, centralized pipeline state,
 * and global error boundary protection.
 */
export function AppProviders({ children, session }: AppProvidersProps) {
  return (
    <ErrorBoundary>
      <SessionProvider session={session}>
        <PipelineProvider>
          {children}
        </PipelineProvider>
      </SessionProvider>
    </ErrorBoundary>
  );
}

// Re-export AuthProvider for backwards compatibility
export { AppProviders as AuthProvider };
