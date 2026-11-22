"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";

interface WorkbenchTopBarProps {
  repoName: string;
  onRepoChange: (url: string) => void;
  onGenerate: (url: string, isShorts: boolean) => void;
  isRunning: boolean;
  isShorts: boolean;
  setIsShorts: (val: boolean) => void;
  formattedTimer: string;
  statusLabel?: string;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
  onOpenDiff?: () => void;
  isDiffAvailable?: boolean;
  onToggleView?: () => void;
}

const PRESET_REPOS = [
  { name: "Akash4406pal/GitVideo", url: "https://github.com/Akash4406pal/GitVideo" },
  { name: "expressjs/express", url: "https://github.com/expressjs/express" },
  { name: "pallets/flask", url: "https://github.com/pallets/flask" },
  { name: "fastify/fastify", url: "https://github.com/fastify/fastify" },
];

export function WorkbenchTopBar({
  repoName,
  onRepoChange,
  onGenerate,
  isRunning,
  isShorts,
  setIsShorts,
  formattedTimer,
  statusLabel,
  onOpenProfile,
  onOpenAuth,
  onOpenDiff,
  isDiffAvailable = false,
  onToggleView,
}: WorkbenchTopBarProps) {
  const { data: session } = useSession();
  const [inputUrl, setInputUrl] = useState(
    repoName.startsWith("http") ? repoName : `https://github.com/${repoName}`
  );
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputUrl.trim() || isRunning) return;
    onGenerate(inputUrl.trim(), isShorts);
  };

  const handleSelectPreset = (url: string) => {
    setInputUrl(url);
    onRepoChange(url);
    setIsPresetsOpen(false);
  };

  return (
    <header className="h-14 sm:h-16 w-full bg-[#0a0d14] border-b border-white/10 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-40 select-none backdrop-blur-xl">
      {/* Brand & Stars */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-[0_0_20px_-2px_rgba(147,51,234,0.5)]">
            <span className="material-symbols-outlined text-white text-[18px]">terminal</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">
                GitVideo
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase">
                PRO WORKBENCH
              </span>
            </div>
          </div>
        </div>

        <a
          href="https://github.com/Akash4406pal/GitVideo"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.03] text-gray-400 hover:text-white hover:bg-white/[0.06] text-[11px] font-mono border border-white/5 transition-colors"
          title="Star on GitHub"
        >
          <span className="material-symbols-outlined text-[13px] text-amber-400">star</span>
          <span>GitHub</span>
        </a>
      </div>

      {/* Center Target Controller (Repo Input + Branch + Aspect Ratio + Generate Button) */}
      <div className="flex-1 max-w-3xl flex items-center gap-2 min-w-0">
        <form onSubmit={handleSubmit} className="flex-1 relative flex items-center min-w-0">
          <div className="relative w-full flex items-center min-w-0">
            <span className="absolute left-3 material-symbols-outlined text-gray-500 text-sm pointer-events-none">
              link
            </span>
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => {
                setInputUrl(e.target.value);
                onRepoChange(e.target.value);
              }}
              disabled={isRunning}
              placeholder="https://github.com/owner/repository"
              className="w-full pl-8 pr-20 py-1.5 sm:py-2 rounded-xl bg-surface-container-lowest border border-white/10 hover:border-purple-500/30 focus:border-purple-500/70 text-xs sm:text-sm font-mono text-white placeholder-gray-500 focus:outline-none transition-all shadow-inner"
            />
            {/* Preset Selector Dropdown Button */}
            <div className="absolute right-1 flex items-center">
              <button
                type="button"
                onClick={() => setIsPresetsOpen(!isPresetsOpen)}
                className="px-2 py-1 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white text-[11px] font-mono flex items-center gap-1 transition-colors cursor-pointer"
                title="Select popular repository preset"
              >
                <span>Presets</span>
                <span className="material-symbols-outlined text-[14px]">arrow_drop_down</span>
              </button>
            </div>
          </div>

          {/* Presets Popup */}
          {isPresetsOpen && (
            <div className="absolute top-full left-0 mt-1 w-72 rounded-xl bg-[#0f1420] border border-white/10 shadow-2xl p-1.5 z-50 animate-fade-in">
              <div className="px-2 py-1 text-[10px] font-mono uppercase text-gray-400 border-b border-white/5 mb-1">
                Verified Presets
              </div>
              {PRESET_REPOS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleSelectPreset(preset.url)}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-purple-600/20 text-xs font-mono text-gray-300 hover:text-white transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span className="truncate">{preset.name}</span>
                  <span className="text-[10px] text-purple-400">load</span>
                </button>
              ))}
            </div>
          )}
        </form>

        {/* Branch Chip */}
        <div className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface-container-high border border-white/5 text-xs font-mono text-gray-300 shrink-0">
          <span className="material-symbols-outlined text-[14px] text-purple-400">commit</span>
          <span>main</span>
        </div>

        {/* Aspect Ratio Switcher */}
        <div className="hidden sm:flex items-center p-0.5 rounded-xl bg-surface-container-lowest border border-white/5 text-[11px] font-mono shrink-0">
          <button
            type="button"
            onClick={() => setIsShorts(false)}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
              !isShorts ? "bg-purple-600 text-white font-semibold shadow-sm" : "text-gray-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[13px]">desktop_windows</span>
            <span>16:9</span>
          </button>
          <button
            type="button"
            onClick={() => setIsShorts(true)}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
              isShorts ? "bg-purple-600 text-white font-semibold shadow-sm" : "text-gray-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[13px]">phone_iphone</span>
            <span>9:16</span>
          </button>
        </div>

        {/* Primary Generate Button */}
        <button
          type="button"
          onClick={() => handleSubmit()}
          disabled={isRunning || !inputUrl.trim()}
          className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs sm:text-sm shadow-lg shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
        >
          {isRunning ? (
            <>
              <span className="material-symbols-outlined text-[16px] animate-spin">refresh</span>
              <span className="hidden sm:inline">Rendering... ({formattedTimer})</span>
              <span className="sm:hidden">{formattedTimer}</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-[16px]">play_circle</span>
              <span>Generate</span>
            </>
          )}
        </button>
      </div>

      {/* Right Controls (Status Chip, Diff, User Profile, Landing Link) */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Status Indicator */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/5 text-[11px] font-mono">
          <span
            className={`w-2 h-2 rounded-full ${
              isRunning ? "bg-amber-400 animate-pulse" : "bg-emerald-400"
            }`}
          />
          <span className="text-gray-300">{statusLabel || (isRunning ? "RUNNING" : "READY")}</span>
        </div>

        {isDiffAvailable && onOpenDiff && (
          <button
            type="button"
            onClick={onOpenDiff}
            className="p-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-purple-300 hover:text-white border border-purple-500/20 text-xs font-mono transition-colors cursor-pointer"
            title="Inspect Storyboard Line Diff"
          >
            <span className="material-symbols-outlined text-sm">difference</span>
          </button>
        )}

        {/* User Account / Auth */}
        {session?.user ? (
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-1.5 p-1 sm:px-2 sm:py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-gray-200 transition-colors cursor-pointer"
            title="Account & Quota"
          >
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-bold text-[11px] flex items-center justify-center">
              {(session.user.name || "D").charAt(0).toUpperCase()}
            </div>
            <span className="hidden md:inline font-mono text-[11px] truncate max-w-[100px]">
              {session.user.name || "Developer"}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-3 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-200 hover:text-white text-xs font-mono transition-colors cursor-pointer"
          >
            Sign In
          </button>
        )}

        {onToggleView && (
          <button
            type="button"
            onClick={onToggleView}
            className="hidden sm:inline-flex items-center p-1.5 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-colors cursor-pointer"
            title="Switch to Landing & Showcase"
          >
            <span className="material-symbols-outlined text-lg">public</span>
          </button>
        )}
      </div>
    </header>
  );
}
