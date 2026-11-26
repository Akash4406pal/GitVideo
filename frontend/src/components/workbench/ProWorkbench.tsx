"use client";

import React, { useState } from "react";
import { WorkbenchTopBar } from "./WorkbenchTopBar";
import { WorkbenchLeftDock } from "./WorkbenchLeftDock";
import { WorkbenchCenterStage } from "./WorkbenchCenterStage";
import { WorkbenchRightInspector } from "./WorkbenchRightInspector";
import { DiffModal } from "@/components/modals/DiffModal";
import { AuthModal } from "@/components/modals/AuthModal";
import { AccountProfileModal } from "@/components/modals/AccountProfileModal";
import { CachePromptModal } from "@/components/modals/CachePromptModal";
import type { EditableStoryboard } from "@/components/modals/StoryboardEditor";
import type { ActiveJob, PipelineStep, AstMetrics, TelemetryLogLine, SkeletonData, CacheCheckResult } from "@/domain/pipeline";

interface ProWorkbenchProps {
  job: ActiveJob;
  storyboard: EditableStoryboard;
  setStoryboard: React.Dispatch<React.SetStateAction<EditableStoryboard>>;
  steps: PipelineStep[];
  astMetrics: AstMetrics;
  logs: TelemetryLogLine[];
  skeleton: SkeletonData | null;
  formattedTimer: string;
  isRunning: boolean;
  isDiffOpen: boolean;
  openDiff: () => void;
  closeDiff: () => void;
  isCancelling: boolean;
  cancelJob: () => void;
  copied: boolean;
  copyLogs: () => void;
  apiError: string | null;
  clearError: () => void;
  onAnalyzeRepo: (
    url: string,
    skipRender?: boolean,
    isShorts?: boolean,
    files?: string[],
    directive?: string
  ) => void;
  onPlayDemoVideo: () => void;
  onToggleView?: () => void;
  cacheResult: CacheCheckResult | null;
  isCacheModalOpen: boolean;
  onAcceptCached: (videoUrl: string) => void;
  onForceFresh: () => void;
  onCloseCacheModal: () => void;
}

export function ProWorkbench({
  job,
  storyboard,
  setStoryboard,
  steps,
  astMetrics,
  logs,
  skeleton,
  formattedTimer,
  isRunning,
  isDiffOpen,
  openDiff,
  closeDiff,
  isCancelling,
  cancelJob,
  copied,
  copyLogs,
  apiError,
  clearError,
  onAnalyzeRepo,
  onPlayDemoVideo,
  onToggleView,
  cacheResult,
  isCacheModalOpen,
  onAcceptCached,
  onForceFresh,
  onCloseCacheModal,
}: ProWorkbenchProps) {
  const [currentRepoUrl, setCurrentRepoUrl] = useState<string>(job.repoName);
  const [isShorts, setIsShorts] = useState<boolean>(job.isShorts || false);
  const [activeSceneIdx, setActiveSceneIdx] = useState<number>(0);
  const [focusedFiles, setFocusedFiles] = useState<string[]>([]);

  // Mobile viewport tab switcher: "explorer" | "stage" | "inspector"
  const [mobileTab, setMobileTab] = useState<"explorer" | "stage" | "inspector">("stage");

  // Auth & Profile Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>();

  const handleOpenAuth = (reason?: string) => {
    setAuthReason(reason || "Sign in to run repository workflows and generate video walkthroughs.");
    setIsAuthModalOpen(true);
  };

  const handleGenerate = (url: string, shortsMode: boolean) => {
    setCurrentRepoUrl(url);
    setIsShorts(shortsMode);
    onAnalyzeRepo(url, false, shortsMode, focusedFiles);
    setMobileTab("stage");
  };

  const handleApplyFocus = (selectedPaths: string[], directive?: string) => {
    setFocusedFiles(selectedPaths);
    onAnalyzeRepo(currentRepoUrl || job.repoName, false, isShorts, selectedPaths, directive);
    setMobileTab("stage");
  };

  return (
    <div className="h-screen max-h-screen w-full flex flex-col bg-[#080b11] text-[#e1e2eb] overflow-hidden select-none relative font-sans">
      {/* 1. TOP BAR */}
      <WorkbenchTopBar
        repoName={currentRepoUrl || job.repoName}
        onRepoChange={(url) => setCurrentRepoUrl(url)}
        onGenerate={handleGenerate}
        isRunning={isRunning}
        isShorts={isShorts}
        setIsShorts={setIsShorts}
        formattedTimer={formattedTimer}
        statusLabel={
          isRunning
            ? `STEP ${job.currentStageIndex}/${job.totalStages}`
            : job.videoUrl
            ? "READY (720P)"
            : "IDLE"
        }
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenAuth={() => handleOpenAuth()}
        onOpenDiff={openDiff}
        isDiffAvailable={true}
        onToggleView={onToggleView}
      />

      {/* Floating API / Quota Alert Toast */}
      {apiError && (
        <aside
          role="alert"
          aria-live="assertive"
          className="fixed top-18 right-4 sm:right-6 z-50 max-w-md p-3.5 rounded-2xl bg-[#1c0f12]/95 border border-red-500/40 text-red-200 backdrop-blur-xl shadow-2xl flex items-start justify-between gap-3 animate-fade-in"
        >
          <div className="flex items-start gap-2.5">
            <span className="material-symbols-outlined text-red-400 text-lg mt-0.5">error</span>
            <div>
              <p className="font-semibold text-xs text-white">Execution Alert</p>
              <p className="text-[11px] text-red-200/90 mt-0.5 leading-relaxed">{apiError}</p>
            </div>
          </div>
          <button
            onClick={clearError}
            className="p-1 rounded-lg hover:bg-white/10 text-red-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Dismiss alert"
          >
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        </aside>
      )}

      {/* 2. MAIN 3-PANE WORKBENCH WORKSPACE (DESKTOP) & ADAPTIVE MOBILE PANE */}
      <div className="flex-1 min-h-0 w-full flex flex-row overflow-hidden relative">
        {/* LEFT DOCK: 25% (Files & Storyboard Scenes) */}
        <div
          className={`h-full ${
            mobileTab === "explorer" ? "flex flex-1" : "hidden"
          } lg:flex lg:w-[320px] xl:w-[360px] lg:flex-none`}
        >
          <WorkbenchLeftDock
            files={skeleton?.files}
            repoName={currentRepoUrl || job.repoName}
            focusedFiles={focusedFiles}
            setFocusedFiles={setFocusedFiles}
            onApplyFocus={handleApplyFocus}
            storyboard={storyboard}
            setStoryboard={setStoryboard}
            activeSceneIdx={activeSceneIdx}
            setActiveSceneIdx={setActiveSceneIdx}
            isRunning={isRunning}
          />
        </div>

        {/* CENTER STAGE: 50% (Video Viewport & Timeline/Snippet Scrubber) */}
        <div
          className={`h-full flex-1 min-w-0 ${
            mobileTab === "stage" ? "flex" : "hidden"
          } lg:flex`}
        >
          <WorkbenchCenterStage
            videoUrl={job.videoUrl}
            repoName={currentRepoUrl || job.repoName}
            durationSec={job.videoDurationSec}
            sizeMb={job.videoSizeMb}
            isShorts={isShorts}
            isRunning={isRunning}
            steps={steps}
            formattedTimer={formattedTimer}
            onCancel={cancelJob}
            isCancelling={isCancelling}
            onOpenDiff={openDiff}
            storyboard={storyboard}
            activeSceneIdx={activeSceneIdx}
            setActiveSceneIdx={setActiveSceneIdx}
            skeleton={skeleton}
            onPlayDemoVideo={onPlayDemoVideo}
          />
        </div>

        {/* RIGHT INSPECTOR: 25% (Telemetry Logs, AST Graph, Q&A Chatbot, Blueprint) */}
        <div
          className={`h-full ${
            mobileTab === "inspector" ? "flex flex-1" : "hidden"
          } lg:flex lg:w-[340px] xl:w-[380px] lg:flex-none`}
        >
          <WorkbenchRightInspector
            logs={logs}
            onCopyLogs={copyLogs}
            copiedLogs={copied}
            astMetrics={astMetrics}
            repoName={currentRepoUrl || job.repoName}
            onSelectFocusFiles={(files) => {
              setFocusedFiles(files);
              setMobileTab("explorer");
            }}
          />
        </div>
      </div>

      {/* 3. MOBILE RESPONSIVE DOCK SWITCHER (Only visible on screens < 1024px) */}
      <nav
        aria-label="Mobile workspace switch"
        className="h-12 border-t border-white/10 bg-[#0a0d14] flex lg:hidden items-center justify-around px-2 shrink-0 z-40"
      >
        <button
          type="button"
          onClick={() => setMobileTab("explorer")}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-lg text-[10px] font-mono transition-colors ${
            mobileTab === "explorer" ? "text-purple-400 font-bold" : "text-gray-400"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">folder_copy</span>
          <span>Explorer</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab("stage")}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-lg text-[10px] font-mono transition-colors ${
            mobileTab === "stage" ? "text-purple-400 font-bold" : "text-gray-400"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">movie</span>
          <span>Studio Stage</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab("inspector")}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-lg text-[10px] font-mono transition-colors ${
            mobileTab === "inspector" ? "text-purple-400 font-bold" : "text-gray-400"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">terminal</span>
          <span>Inspector</span>
        </button>
      </nav>

      {/* 4. DYNAMIC MODALS (Loaded conditionally with zero impact on main canvas) */}
      {isDiffOpen && <DiffModal isOpen={isDiffOpen} onClose={closeDiff} />}

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          reason={authReason}
          initialMode="signup"
        />
      )}

      {isProfileModalOpen && (
        <AccountProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
        />
      )}

      {isCacheModalOpen && (
        <CachePromptModal
          isOpen={isCacheModalOpen}
          onClose={onCloseCacheModal}
          cacheResult={cacheResult}
          onAcceptCached={onAcceptCached}
          onForceFresh={onForceFresh}
        />
      )}
    </div>
  );
}
