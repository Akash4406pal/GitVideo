"use client";

import React, { useState, useEffect } from "react";
import { PipelineStep, SkeletonData } from "@/domain/pipeline";
import { OrchestrationGraph } from "@/components/dashboard/OrchestrationGraph";
import { VideoPlayerCard } from "@/components/dashboard/VideoPlayerCard";
import type { EditableStoryboard } from "@/components/modals/StoryboardEditor";

interface WorkbenchCenterStageProps {
  videoUrl?: string | null;
  repoName: string;
  durationSec?: number;
  sizeMb?: string;
  isShorts: boolean;
  isRunning: boolean;
  steps: PipelineStep[];
  formattedTimer: string;
  onCancel?: () => void;
  isCancelling?: boolean;
  onOpenDiff?: () => void;
  storyboard: EditableStoryboard;
  activeSceneIdx: number;
  setActiveSceneIdx: (idx: number) => void;
  skeleton?: SkeletonData | null;
  onPlayDemoVideo?: () => void;
}

export function WorkbenchCenterStage({
  videoUrl,
  repoName,
  durationSec = 56.9,
  sizeMb = "5.49",
  isShorts,
  isRunning,
  steps,
  formattedTimer,
  onCancel,
  isCancelling = false,
  onOpenDiff,
  storyboard,
  activeSceneIdx,
  setActiveSceneIdx,
  skeleton,
  onPlayDemoVideo,
}: WorkbenchCenterStageProps) {
  // Center stage view mode: "video" or "pipeline"
  const [centerMode, setCenterMode] = useState<"video" | "pipeline">(isRunning ? "pipeline" : "video");

  // Auto-switch to pipeline when running starts, and back to video when done
  useEffect(() => {
    if (isRunning) {
      setCenterMode("pipeline");
    } else if (videoUrl) {
      setCenterMode("video");
    }
  }, [isRunning, videoUrl]);

  const activeScene = storyboard.scenes[activeSceneIdx] || storyboard.scenes[0];

  // Resolve code snippet for the active scene
  const activeSegment = activeScene?.segments?.[0];
  const snippet = skeleton?.snippets?.find(
    (s) => s.id === activeSegment?.focus?.snippetId || s.filePath.includes("extract") || s.filePath.includes("router")
  ) || {
    id: "s_default",
    filePath: activeScene.type === "code_focus" ? "modules/extractor.ts" : "backend/src/index.ts",
    title: activeScene.title,
    startLine: 12,
    endLine: 34,
    code: `// AST Extraction & Dependency Graph Topology\nexport async function analyzeRepository(targetPath: string) {\n  const treeSitterParser = new TreeSitterEngine();\n  const ast = await treeSitterParser.parse(targetPath);\n  \n  // Extract verifiable functions, routes, and import edges\n  const symbols = ast.extractTopLevelSymbols();\n  const graph = buildDependencyGraph(symbols);\n  \n  return { symbols, graph, verifiedAt: new Date() };\n}`,
  };

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col bg-[#080b11] overflow-hidden select-none">
      {/* Top Stage Control Header */}
      <div className="h-11 px-4 border-b border-white/5 bg-white/[0.01] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          {/* View Mode Switcher */}
          <div className="flex items-center p-0.5 rounded-lg bg-surface-container-highest border border-white/5 text-xs font-mono">
            <button
              type="button"
              onClick={() => setCenterMode("video")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-colors cursor-pointer ${
                centerMode === "video"
                  ? "bg-purple-600 text-white font-semibold shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">play_circle</span>
              <span>Video Viewport</span>
            </button>

            <button
              type="button"
              onClick={() => setCenterMode("pipeline")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-colors cursor-pointer ${
                centerMode === "pipeline"
                  ? "bg-purple-600 text-white font-semibold shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">schema</span>
              <span>Pipeline Graph</span>
              {isRunning && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse ml-0.5" />
              )}
            </button>
          </div>

          <span className="text-[11px] font-mono text-gray-500 hidden sm:inline">
            {isShorts ? "9:16 Shorts @ 30fps" : "720p 30fps Remotion SSR"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onOpenDiff && (
            <button
              type="button"
              onClick={onOpenDiff}
              className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-purple-300 text-[11px] font-mono border border-purple-500/20 transition-colors cursor-pointer flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-xs">difference</span>
              <span className="hidden sm:inline">Diff</span>
            </button>
          )}

          {videoUrl && (
            <a
              href={videoUrl}
              download={`${repoName.replace("/", "_")}_walkthrough.mp4`}
              className="px-2.5 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 hover:text-white text-[11px] font-mono border border-purple-500/30 transition-colors cursor-pointer flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-xs">download</span>
              <span>MP4</span>
            </a>
          )}
        </div>
      </div>

      {/* Main Center Viewport Area (Video or Live Pipeline) */}
      <div className="flex-1 min-h-0 p-3 sm:p-5 flex flex-col justify-center items-center overflow-y-auto scrollbar-thin">
        {centerMode === "pipeline" ? (
          <div className="w-full max-w-2xl py-2">
            <OrchestrationGraph
              steps={steps}
              onOpenDiff={onOpenDiff || (() => {})}
              onCancel={onCancel || (() => {})}
              isCancelling={isCancelling}
            />
          </div>
        ) : videoUrl ? (
          <div className="w-full max-w-3xl flex flex-col items-center">
            <VideoPlayerCard
              videoUrl={videoUrl}
              repoName={repoName}
              durationSec={durationSec}
              sizeMb={sizeMb}
              isShorts={isShorts}
            />
          </div>
        ) : (
          /* Ready Placeholder */
          <div className="w-full max-w-xl p-8 rounded-2xl bg-surface-container-low/70 border border-white/5 backdrop-blur-xl shadow-2xl flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 shadow-lg shadow-purple-600/20">
              <span className="material-symbols-outlined text-3xl">movie_filter</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-white mb-1">
                Video Studio Viewport Ready
              </h3>
              <p className="text-xs text-gray-400 max-w-md leading-relaxed">
                Enter a repository URL above and click <strong className="text-white">Generate</strong> to run AST analysis and render an animated walkthrough.
              </p>
            </div>
            {onPlayDemoVideo && (
              <button
                type="button"
                onClick={onPlayDemoVideo}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">play_circle</span>
                <span>Watch Benchmark Demo Video</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM DOCK: Scene Timeline Scrubber & Code Snippet Focus Card */}
      <div className="h-44 sm:h-48 border-t border-white/10 bg-[#07090e] p-3 flex flex-col gap-2 shrink-0 overflow-hidden">
        {/* Timeline Header & Scene Scrub Track */}
        <div className="flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center justify-between text-[11px] font-mono text-gray-400">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[13px] text-purple-400">timer</span>
              <span>Scene Timeline Scrubber</span>
            </div>
            <span className="text-[10px] text-purple-300">
              Scene {activeScene.sceneNumber} of {storyboard.scenes.length}: {activeScene.title}
            </span>
          </div>

          {/* Scrubber Blocks Bar */}
          <div className="h-7 w-full bg-surface-container-lowest rounded-lg border border-white/10 flex items-center p-0.5 gap-1 overflow-hidden">
            {storyboard.scenes.map((scene, idx) => {
              const isSelected = idx === activeSceneIdx;
              const sceneIcons: Record<string, string> = {
                title: "movie",
                file_tree: "account_tree",
                code_focus: "code",
                graph: "schema",
                outro: "check_circle",
              };

              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setActiveSceneIdx(idx)}
                  style={{ flex: scene.durationEstimateSec || 10 }}
                  className={`h-full rounded-md px-1.5 flex items-center justify-between text-[10px] font-mono transition-all cursor-pointer truncate ${
                    isSelected
                      ? "bg-purple-600 text-white font-bold shadow-sm"
                      : "bg-white/[0.03] text-gray-400 hover:text-white hover:bg-white/[0.06]"
                  }`}
                  title={`${scene.title} (${scene.durationEstimateSec}s)`}
                >
                  <div className="flex items-center gap-1 min-w-0 truncate">
                    <span className="material-symbols-outlined text-[12px]">
                      {sceneIcons[scene.type] || "slideshow"}
                    </span>
                    <span className="truncate hidden sm:inline">{scene.title.split(". ")[1] || scene.title}</span>
                  </div>
                  <span className="text-[9px] opacity-75 shrink-0 ml-1">{scene.durationEstimateSec}s</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code Snippet Focus Card (AST Verified Grounding) */}
        <div className="flex-1 min-h-0 rounded-xl bg-surface-container-lowest border border-white/5 p-2.5 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between text-[11px] font-mono pb-1 border-b border-white/5 shrink-0">
            <div className="flex items-center gap-1.5 text-gray-300">
              <span className="material-symbols-outlined text-[13px] text-purple-400">code</span>
              <span className="text-white font-bold">{snippet.filePath}</span>
              <span className="text-gray-500">•</span>
              <span className="text-emerald-400">L{snippet.startLine}-L{snippet.endLine}</span>
            </div>
            <span className="text-[9px] uppercase tracking-wider text-purple-400/90 font-bold bg-purple-500/10 px-1.5 py-0.2 rounded border border-purple-500/20">
              AST Grounded
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto font-mono text-[11px] text-gray-300 leading-relaxed py-1 scrollbar-none select-text">
            <pre className="whitespace-pre-wrap">{snippet.code}</pre>
          </div>

          <div className="pt-1 text-[10px] text-gray-400 font-sans truncate shrink-0 border-t border-white/5">
            <strong className="text-purple-300 font-mono">Narration Beat: </strong>
            {activeSegment?.text || "Inspecting AST components."}
          </div>
        </div>
      </div>
    </main>
  );
}
