import { apiRequest } from "./apiClient";
import type { CacheCheckResult, SkeletonData, StoryboardData } from "@/domain/pipeline";

export interface PipelineStatusResponse {
  status: "idle" | "analyzed" | "completed";
  hasVideo: boolean;
  videoUrl: string | null;
  videoStats?: {
    sizeMb: string;
    durationSec: number;
    isShorts: boolean;
  };
  skeleton?: SkeletonData;
  storyboard?: StoryboardData;
}

export interface RunPipelineParams {
  repoUrl: string;
  skipRender?: boolean;
  isShorts?: boolean;
  aspectRatio?: "16:9" | "9:16";
  userId?: string;
  focusedFiles?: string[];
  directive?: string;
}

export interface PipelineStreamCallbacks {
  onEvent: (event: string, data: any) => void;
  onError: (error: Error) => void;
  onComplete: () => void;
}

/**
 * Service handling pipeline compilation, cache lookups, and SSE streaming.
 */
export class PipelineService {
  /**
   * Check status of the latest compilation run
   */
  static async getStatus(): Promise<PipelineStatusResponse> {
    return apiRequest<PipelineStatusResponse>("/api/pipeline/status");
  }

  /**
   * Fast sub-300ms content-addressed repository cache check
   */
  static async checkCache(repoUrl: string): Promise<CacheCheckResult> {
    return apiRequest<CacheCheckResult>("/api/pipeline/check-cache", {
      method: "POST",
      body: JSON.stringify({ repoUrl }),
    });
  }

  /**
   * Initiates Server-Sent Events (SSE) streaming for pipeline compilation.
   * Isolates raw fetch stream reading from UI component code.
   */
  static streamRun(
    params: RunPipelineParams,
    callbacks: PipelineStreamCallbacks,
    signal?: AbortSignal
  ): void {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (params.userId) {
      headers["x-user-id"] = params.userId;
    }

    fetch("/api/pipeline/run", {
      method: "POST",
      headers,
      body: JSON.stringify({
        repoUrl: params.repoUrl,
        skipRender: params.skipRender,
        isShorts: params.isShorts,
        aspectRatio: params.aspectRatio,
        focusedFiles: params.focusedFiles,
        directive: params.directive,
      }),
      signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          let errorMsg = `Server returned status ${response.status}`;
          try {
            const errJson = await response.json();
            errorMsg = errJson.message || errJson.error || errorMsg;
          } catch {}
          throw new Error(errorMsg);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("No readable stream response from pipeline server");
        }

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || "";

          for (const block of lines) {
            const trimmed = block.trim();
            if (!trimmed) continue;

            let eventName = "message";
            let rawData = "";

            const eventMatch = trimmed.match(/^event:\s*(.+)$/m);
            if (eventMatch) {
              eventName = eventMatch[1].trim();
            }

            const dataMatch = trimmed.match(/^data:\s*(.+)$/m);
            if (dataMatch) {
              rawData = dataMatch[1].trim();
            }

            if (rawData) {
              try {
                const parsed = JSON.parse(rawData);
                callbacks.onEvent(eventName, parsed);
              } catch {
                callbacks.onEvent(eventName, rawData);
              }
            }
          }
        }

        callbacks.onComplete();
      })
      .catch((err) => {
        if (err.name === "AbortError") {
          return; // user cancelled intentionally
        }
        callbacks.onError(err);
      });
  }
}
