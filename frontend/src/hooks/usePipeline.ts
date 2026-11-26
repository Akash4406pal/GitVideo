"use client";

import { usePipelineContext, type PipelineContextValue } from "@/context/PipelineContext";

/**
 * Hook providing access to the centralized GitVideo pipeline state and controls.
 * Delegates directly to the React Context state provider.
 */
export function usePipeline(): PipelineContextValue {
  return usePipelineContext();
}
