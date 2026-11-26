"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { useSession } from "next-auth/react";
import type {
  ActiveJob,
  PipelineStep,
  AstMetrics,
  TelemetryLogLine,
  SkeletonData,
  StoryboardData,
} from "@/domain/pipeline";
import { INITIAL_BUFFER_LOGS, TelemetryService } from "@/services/telemetryService";
import { PipelineService } from "@/services/api/pipelineService";

const DEFAULT_JOB: ActiveJob = {
  jobId: "#gv-2026",
  repoName: "GitVideo",
  branch: "main",
  commitSha: "6bb0c7a2",
  currentStageIndex: 5,
  totalStages: 5,
  progressPercent: 100,
  videoUrl: "/api/video",
  videoDurationSec: 56.9,
  videoSizeMb: "5.49",
  isShorts: false,
};

const INITIAL_STEPS: PipelineStep[] = [
  {
    id: 1,
    title: "1. Cloning Sandbox & Ingestion",
    badgeText: "COMPLETED",
    badgeStyle: "completed",
    description: "Shallow clone depth=1 on ephemeral ramdisk. Git tree indexed into memory.",
    metric1: "130ms",
    metric2: "64 files indexed",
  },
  {
    id: 2,
    title: "2. Analyzing AST & Dependency Graph",
    badgeText: "RESOLVED",
    badgeStyle: "resolved",
    description: "Manifest scanner & AST extractor indexed imports, frameworks, and snippet boundaries.",
    metric1: "6735 LOC",
    metric2: "TS/JS Stack",
  },
  {
    id: 3,
    title: "3. Drafting Storyboard Narrative",
    badgeText: "RESOLVED",
    badgeStyle: "resolved",
    description: "BharatCode AI Engine: Generating 5-scene architectural script using qwen-3.8-27b.",
    metric1: "qwen-3.8-27b",
    metric2: "5 Scenes",
  },
  {
    id: 4,
    title: "4. Synthesizing Audio Narration",
    badgeText: "RESOLVED",
    badgeStyle: "resolved",
    description: "Neural Edge TTS voice synthesis with audio sync alignment & exact durations.",
    metric1: "Neural TTS",
    metric2: "5 MP3 Clips",
  },
  {
    id: 5,
    title: "5. Rendering Remotion Video",
    badgeText: "COMPLETED",
    badgeStyle: "completed",
    description: "Remotion React compositions rendered headlessly via Chromium @ 720p 30fps.",
    metric1: "720p30 H.264",
    metric2: "56.9s MP4",
  },
];

const DEFAULT_AST: AstMetrics = {
  activeNode: "backend/src/index.ts",
  symbolCount: "64 Files / 12 Snippets",
  astDepth: "4 Levels",
};

export interface PipelineContextValue {
  job: ActiveJob;
  setJob: React.Dispatch<React.SetStateAction<ActiveJob>>;
  steps: PipelineStep[];
  astMetrics: AstMetrics;
  logs: TelemetryLogLine[];
  skeleton: SkeletonData | null;
  storyboard: StoryboardData | null;
  setStoryboard: React.Dispatch<React.SetStateAction<StoryboardData | null>>;
  seconds: number;
  formattedTimer: string;
  isRunning: boolean;
  isDiffOpen: boolean;
  openDiff: () => void;
  closeDiff: () => void;
  isCancelling: boolean;
  cancelJob: () => void;
  analyzeRepo: (
    url: string,
    skipRender?: boolean,
    isShorts?: boolean,
    focusedFiles?: string[],
    directive?: string
  ) => void;
  copied: boolean;
  copyLogs: () => Promise<void>;
  apiError: string | null;
  clearError: () => void;
  refreshStatus: () => Promise<void>;
}

const PipelineContext = createContext<PipelineContextValue | null>(null);

export function PipelineProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const [job, setJob] = useState<ActiveJob>(DEFAULT_JOB);
  const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_STEPS);
  const [astMetrics, setAstMetrics] = useState<AstMetrics>(DEFAULT_AST);
  const [logs, setLogs] = useState<TelemetryLogLine[]>(INITIAL_BUFFER_LOGS);
  const [skeleton, setSkeleton] = useState<SkeletonData | null>(null);
  const [storyboard, setStoryboard] = useState<StoryboardData | null>(null);

  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isDiffOpen, setIsDiffOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Status check on mount
  const refreshStatus = useCallback(async () => {
    try {
      const data = await PipelineService.getStatus();
      if (data.storyboard) {
        setStoryboard(data.storyboard);
      }
      if (data.skeleton) {
        setSkeleton(data.skeleton);
        const repo = data.skeleton.repo;
        setJob((prev) => ({
          ...prev,
          repoName: repo.name || prev.repoName,
          commitSha: repo.commitSha?.substring(0, 8) || prev.commitSha,
          videoUrl: data.hasVideo ? "/api/video" : null,
          videoDurationSec: data.videoStats?.durationSec || 56.9,
          videoSizeMb: data.videoStats?.sizeMb || "5.49",
          isShorts: Boolean(data.videoStats?.isShorts),
          progressPercent: data.hasVideo ? 100 : 80,
        }));

        setAstMetrics({
          activeNode: data.skeleton.entryPoints?.[0] || "index.ts",
          symbolCount: `${repo.totalFiles} Files / ${data.skeleton.snippets?.length || 0} Snippets`,
          astDepth: "4 Levels",
        });
      }
    } catch (err: any) {
      console.warn("[PipelineContext] Initial status query:", err.message);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Elapsed Timer while running
  useEffect(() => {
    let interval: any = null;
    if (isRunning) {
      interval = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const formattedTimer = `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  const openDiff = useCallback(() => setIsDiffOpen(true), []);
  const closeDiff = useCallback(() => setIsDiffOpen(false), []);
  const clearError = useCallback(() => setApiError(null), []);

  const copyLogs = useCallback(async () => {
    const ok = await TelemetryService.copyBuffer(logs);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [logs]);

  const cancelJob = useCallback(() => {
    if (abortControllerRef.current) {
      setIsCancelling(true);
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setTimeout(() => {
        setIsRunning(false);
        setIsCancelling(false);
        setJob((prev) => ({
          ...prev,
          progressPercent: 0,
        }));
        setLogs((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            timestamp: formattedTimer,
            tag: "pipeline",
            tagStyle: "bg-red-950/40 text-red-400 border border-red-500/30",
            message: "Pipeline cancelled by developer.",
          },
        ]);
      }, 400);
    }
  }, [formattedTimer]);

  const analyzeRepo = useCallback(
    (
      url: string,
      skipRender = false,
      isShorts = false,
      focusedFiles?: string[],
      directive?: string
    ) => {
      const cleanUrl = url.trim();
      if (!cleanUrl || isRunning) return;

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setApiError(null);
      setIsRunning(true);
      setSeconds(0);

      // Clean repo display name
      const parsedRepoName = cleanUrl
        .replace(/^https?:\/\/github\.com\//i, "")
        .replace(/\.git$/i, "")
        .replace(/\/+$/, "") || cleanUrl;

      setJob((prev) => ({
        ...prev,
        repoName: parsedRepoName,
        currentStageIndex: 1,
        totalStages: 5,
        progressPercent: 5,
        videoUrl: null,
        isShorts,
      }));

      // Reset steps
      setSteps(
        INITIAL_STEPS.map((s, idx) => ({
          ...s,
          badgeText: idx === 0 ? "PROCESSING" : "QUEUED",
          badgeStyle: (idx === 0 ? "processing" : "queued") as any,
          progressPercent: idx === 0 ? 10 : 0,
        }))
      );

      setLogs([
        {
          id: `init_${Date.now()}`,
          timestamp: "00:00.000",
          tag: "pipeline",
          tagStyle: "bg-purple-950/40 text-purple-300 border border-purple-500/30",
          message: `Pipeline dispatched: repository="${cleanUrl}" mode=${skipRender ? "fast-ast" : "full-render"} format=${isShorts ? "9:16 shorts" : "16:9 landscape"}`,
        },
      ]);

      const userId = (session?.user as any)?.id || "dev_user";

      PipelineService.streamRun(
        {
          repoUrl: cleanUrl,
          skipRender,
          isShorts,
          userId,
          focusedFiles,
          directive,
        },
        {
          onEvent: (event, data) => {
            if (event === "stage") {
              const stageIndex = data.stage;
              const stageName = data.name;

              setJob((prev) => ({
                ...prev,
                currentStageIndex: stageIndex,
                progressPercent: Math.min(100, Math.max(prev.progressPercent || 0, stageIndex * 20)),
              }));

              setSteps((prevSteps) =>
                prevSteps.map((step) => {
                  if (step.id < stageIndex) {
                    return {
                      ...step,
                      badgeText: "COMPLETED",
                      badgeStyle: "completed",
                      progressPercent: 100,
                    };
                  }
                  if (step.id === stageIndex) {
                    return {
                      ...step,
                      badgeText: "PROCESSING",
                      badgeStyle: "processing",
                      progressPercent: 50,
                      description: `Active: ${stageName}`,
                    };
                  }
                  return {
                    ...step,
                    badgeText: "QUEUED",
                    badgeStyle: "queued",
                    progressPercent: 0,
                  };
                })
              );
            } else if (event === "log") {
              const line = data.line;
              const tag = data.tag || "engine";
              const timestamp = data.timestamp || "00:00.000";

              let tagStyle = "bg-purple-950/40 text-purple-300";
              if (tag === "git") tagStyle = "bg-secondary-container/30 text-secondary";
              else if (tag === "analyzer") tagStyle = "bg-tertiary-container/30 text-tertiary";
              else if (tag === "graph") tagStyle = "bg-primary-container/30 text-primary";
              else if (tag === "bharatcode") tagStyle = "bg-secondary-container/40 text-secondary";
              else if (tag === "tts") tagStyle = "bg-emerald-950/40 text-emerald-300";
              else if (tag === "remotion") tagStyle = "bg-purple-900/40 text-purple-200";

              setLogs((prev) => [
                ...prev,
                {
                  id: `log_${Date.now()}_${Math.random()}`,
                  timestamp,
                  tag,
                  tagStyle,
                  message: line,
                },
              ]);
            } else if (event === "skeleton") {
              if (data.skeleton) {
                setSkeleton(data.skeleton);
                const repo = data.skeleton.repo;
                setJob((prev) => ({
                  ...prev,
                  commitSha: repo?.commitSha?.substring(0, 8) || prev.commitSha,
                }));
                setAstMetrics({
                  activeNode: data.skeleton.entryPoints?.[0] || "index.ts",
                  symbolCount: `${repo?.totalFiles || 0} Files / ${data.skeleton.snippets?.length || 0} Snippets`,
                  astDepth: "4 Levels",
                });
              }
            } else if (event === "storyboard") {
              if (data.storyboard) {
                setStoryboard(data.storyboard);
              }
            } else if (event === "complete") {
              setIsRunning(false);
              abortControllerRef.current = null;

              setJob((prev) => ({
                ...prev,
                currentStageIndex: 5,
                progressPercent: 100,
                videoUrl: data.videoUrl || "/api/video",
                videoDurationSec: data.stats?.durationSec || 56.9,
                videoSizeMb: data.stats?.sizeMb || "5.49",
                isShorts: Boolean(data.stats?.isShorts),
              }));

              setSteps((prevSteps) =>
                prevSteps.map((s) => ({
                  ...s,
                  badgeText: "COMPLETED",
                  badgeStyle: "completed",
                  progressPercent: 100,
                }))
              );
            } else if (event === "error") {
              setIsRunning(false);
              abortControllerRef.current = null;
              setApiError(data.message || "Pipeline execution failed");

              setLogs((prev) => [
                ...prev,
                {
                  id: `err_${Date.now()}`,
                  timestamp: "ERROR",
                  tag: "error",
                  tagStyle: "bg-red-950/40 text-red-400 border border-red-500/30",
                  message: data.message || "An error occurred during pipeline execution",
                },
              ]);
            }
          },
          onError: (err) => {
            setIsRunning(false);
            abortControllerRef.current = null;
            setApiError(err.message || "Network error connecting to pipeline stream");
            setLogs((prev) => [
              ...prev,
              {
                id: `err_${Date.now()}`,
                timestamp: "ERROR",
                tag: "stream",
                tagStyle: "bg-red-950/40 text-red-400 border border-red-500/30",
                message: err.message || "Pipeline stream disconnected",
              },
            ]);
          },
          onComplete: () => {
            setIsRunning(false);
            abortControllerRef.current = null;
          },
        },
        controller.signal
      );
    },
    [isRunning, session]
  );

  const value: PipelineContextValue = {
    job,
    setJob,
    steps,
    astMetrics,
    logs,
    skeleton,
    storyboard,
    setStoryboard,
    seconds,
    formattedTimer,
    isRunning,
    isDiffOpen,
    openDiff,
    closeDiff,
    isCancelling,
    cancelJob,
    analyzeRepo,
    copied,
    copyLogs,
    apiError,
    clearError,
    refreshStatus,
  };

  return <PipelineContext.Provider value={value}>{children}</PipelineContext.Provider>;
}

export function usePipelineContext(): PipelineContextValue {
  const context = useContext(PipelineContext);
  if (!context) {
    throw new Error("usePipelineContext must be used within a PipelineProvider");
  }
  return context;
}
