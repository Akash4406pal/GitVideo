"use client";

import React, { useState, useMemo } from "react";
import { FileNodeItem } from "@/domain/pipeline";
import type { EditableStoryboard } from "@/components/modals/StoryboardEditor";

interface WorkbenchLeftDockProps {
  files?: FileNodeItem[];
  repoName: string;
  focusedFiles: string[];
  setFocusedFiles: (files: string[]) => void;
  onApplyFocus: (files: string[], directive?: string) => void;
  storyboard: EditableStoryboard;
  setStoryboard: React.Dispatch<React.SetStateAction<EditableStoryboard>>;
  activeSceneIdx: number;
  setActiveSceneIdx: (idx: number) => void;
  isRunning: boolean;
}

interface TreeNode {
  name: string;
  path: string;
  type: "file" | "directory";
  fileData?: FileNodeItem;
  children: { [key: string]: TreeNode };
}

const DEFAULT_FILES: FileNodeItem[] = [
  { id: "f_1", path: "extract.py", extension: ".py", loc: 80, sizeBytes: 2331, isEntryPoint: true, role: "entry" },
  { id: "f_2", path: "modules/router.py", extension: ".py", loc: 72, sizeBytes: 2190, isEntryPoint: false, role: "core" },
  { id: "f_3", path: "modules/ocr_parser.py", extension: ".py", loc: 145, sizeBytes: 4820, isEntryPoint: false, role: "core" },
  { id: "f_4", path: "modules/layout_a_parser.py", extension: ".py", loc: 384, sizeBytes: 15977, isEntryPoint: false, role: "core" },
  { id: "f_5", path: "modules/layout_b_parser.py", extension: ".py", loc: 310, sizeBytes: 12104, isEntryPoint: false, role: "core" },
  { id: "f_6", path: "modules/helpers.py", extension: ".py", loc: 119, sizeBytes: 3512, isEntryPoint: false, role: "utility" },
  { id: "f_7", path: "requirements.txt", extension: ".txt", loc: 12, sizeBytes: 240, isEntryPoint: false, role: "config" },
  { id: "f_8", path: "output_schema.json", extension: ".json", loc: 95, sizeBytes: 3100, isEntryPoint: false, role: "config" },
];

const DIRECTIVE_PRESETS = [
  { label: "Core Architecture", text: "Focus on the main entrypoint and how requests are dispatched between layout parsers." },
  { label: "Error & Validation", text: "Explain schema validation rules, failure logging, and edge case guards." },
  { label: "Data Pipeline", text: "Detail how extracted data is normalized into the final JSON output." },
];

export function WorkbenchLeftDock({
  files = DEFAULT_FILES,
  repoName,
  focusedFiles,
  setFocusedFiles,
  onApplyFocus,
  storyboard,
  setStoryboard,
  activeSceneIdx,
  setActiveSceneIdx,
  isRunning,
}: WorkbenchLeftDockProps) {
  const [activeDockTab, setActiveDockTab] = useState<"files" | "storyboard">("files");
  const effectiveFiles = files && files.length > 0 ? files : DEFAULT_FILES;

  // Search & Tree Collapse State
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());
  const [userDirective, setUserDirective] = useState("");
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  // Selected file paths
  const selectedPaths = useMemo(() => new Set(focusedFiles), [focusedFiles]);

  const toggleFile = (path: string) => {
    const next = new Set(selectedPaths);
    if (next.has(path)) {
      next.delete(path);
    } else {
      if (next.size >= 6) {
        alert("For the best 60-second video walkthrough pacing, we recommend selecting between 2 and 5 key files.");
        return;
      }
      next.add(path);
    }
    setFocusedFiles(Array.from(next));
  };

  const toggleFolder = (folderPath: string) => {
    const next = new Set(collapsedFolders);
    if (next.has(folderPath)) {
      next.delete(folderPath);
    } else {
      next.add(folderPath);
    }
    setCollapsedFolders(next);
  };

  const handleSelectCore = () => {
    const core = effectiveFiles
      .filter((f) => f.isEntryPoint || f.role === "entry" || f.role === "core")
      .slice(0, 4);
    setFocusedFiles(core.map((f) => f.path));
  };

  const handleClearAll = () => {
    setFocusedFiles([]);
  };

  const handleConfirmFocus = () => {
    if (selectedPaths.size === 0) {
      alert("Please select at least 1 file to focus on for the walkthrough narrative.");
      return;
    }
    onApplyFocus(Array.from(selectedPaths), userDirective);
  };

  // Build hierarchical folder tree
  const treeRoot = useMemo(() => {
    const root: TreeNode = { name: "root", path: "", type: "directory", children: {} };

    for (const file of effectiveFiles) {
      if (searchQuery.trim() && !file.path.toLowerCase().includes(searchQuery.toLowerCase())) {
        continue;
      }

      const parts = file.path.split("/");
      let current = root;

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const isLast = i === parts.length - 1;
        const currentPath = parts.slice(0, i + 1).join("/");

        if (isLast) {
          current.children[part] = {
            name: part,
            path: currentPath,
            type: "file",
            fileData: file,
            children: {},
          };
        } else {
          if (!current.children[part]) {
            current.children[part] = {
              name: part,
              path: currentPath,
              type: "directory",
              children: {},
            };
          }
          current = current.children[part];
        }
      }
    }

    return root;
  }, [effectiveFiles, searchQuery]);

  const handlePlayAudio = (clipName: string) => {
    if (playingAudio === clipName && audioRef.current) {
      audioRef.current.pause();
      setPlayingAudio(null);
      return;
    }
    if (audioRef.current) audioRef.current.pause();

    const audio = new Audio(`/api/video/audio/${clipName}`);
    audioRef.current = audio;
    setPlayingAudio(clipName);
    audio.play().catch(() => setPlayingAudio(null));
    audio.onended = () => setPlayingAudio(null);
    audio.onerror = () => setPlayingAudio(null);
  };

  const handleSceneTextChange = (sceneIdx: number, segIdx: number, newText: string) => {
    setStoryboard((prev) => {
      const updatedScenes = [...prev.scenes];
      const updatedSegments = [...updatedScenes[sceneIdx].segments];
      updatedSegments[segIdx] = {
        ...updatedSegments[segIdx],
        text: newText,
      };
      updatedScenes[sceneIdx] = {
        ...updatedScenes[sceneIdx],
        segments: updatedSegments,
      };

      let words = 0;
      for (const sc of updatedScenes) {
        for (const seg of sc.segments) {
          words += seg.text.trim().split(/\s+/).filter(Boolean).length;
        }
      }
      return {
        ...prev,
        scenes: updatedScenes,
        totalWordCount: words,
        estimatedDurationSec: Math.max(30, Math.round(words / 2.3)),
      };
    });
  };

  // Recursive Tree Node Renderer
  const renderTree = (node: TreeNode, depth = 0) => {
    const entries = Object.values(node.children);

    return (
      <div className="flex flex-col space-y-0.5">
        {entries.map((item) => {
          if (item.type === "directory") {
            const isCollapsed = collapsedFolders.has(item.path);
            return (
              <div key={item.path} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => toggleFolder(item.path)}
                  style={{ paddingLeft: `${depth * 12 + 6}px` }}
                  className="flex items-center gap-1.5 py-1 px-2 rounded-md hover:bg-white/5 text-gray-400 hover:text-white text-xs font-mono transition-colors text-left w-full cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px] text-gray-500">
                    {isCollapsed ? "folder" : "folder_open"}
                  </span>
                  <span className="font-medium text-gray-300 truncate">{item.name}</span>
                </button>
                {!isCollapsed && renderTree(item, depth + 1)}
              </div>
            );
          }

          const file = item.fileData;
          if (!file) return null;
          const isSelected = selectedPaths.has(file.path);

          return (
            <div
              key={file.path}
              style={{ paddingLeft: `${depth * 12 + 6}px` }}
              onClick={() => toggleFile(file.path)}
              className={`flex items-center justify-between py-1 px-2 rounded-md text-xs font-mono transition-colors cursor-pointer group select-none ${
                isSelected
                  ? "bg-purple-600/15 text-purple-200 border border-purple-500/30"
                  : "hover:bg-white/5 text-gray-400 hover:text-gray-200"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}} // handled by parent onClick
                  className="w-3.5 h-3.5 rounded border-white/20 bg-surface-container-high text-purple-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
                <span className="material-symbols-outlined text-[14px] text-purple-400/80 shrink-0">
                  {file.extension === ".json"
                    ? "data_object"
                    : file.extension === ".md"
                    ? "description"
                    : "code"}
                </span>
                <span className="truncate">{item.name}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {file.isEntryPoint && (
                  <span className="px-1 py-0.2 rounded bg-emerald-500/15 text-emerald-300 text-[9px] uppercase font-bold border border-emerald-500/30">
                    ENTRY
                  </span>
                )}
                <span className="text-[10px] text-gray-600 group-hover:text-gray-400">
                  {file.loc}L
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <aside className="w-full lg:w-[320px] xl:w-[360px] h-full flex flex-col bg-[#0b0e14] border-r border-white/5 shrink-0 overflow-hidden select-none">
      {/* Dock Top Tabs Switcher */}
      <div className="h-11 px-3 border-b border-white/5 bg-white/[0.01] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-container-highest border border-white/5 text-xs font-mono w-full">
          <button
            type="button"
            onClick={() => setActiveDockTab("files")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-md transition-colors cursor-pointer ${
              activeDockTab === "files"
                ? "bg-purple-600 text-white font-semibold shadow-sm"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">folder_copy</span>
            <span>Explorer</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveDockTab("storyboard")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-md transition-colors cursor-pointer ${
              activeDockTab === "storyboard"
                ? "bg-purple-600 text-white font-semibold shadow-sm"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">movie</span>
            <span>Scenes ({storyboard.scenes.length})</span>
          </button>
        </div>
      </div>

      {/* TAB A: Files & Codebase Focus */}
      {activeDockTab === "files" ? (
        <div className="flex-1 min-h-0 flex flex-col p-3 overflow-hidden">
          {/* Quick Filter and Selection Summary */}
          <div className="flex items-center gap-2 mb-2 shrink-0">
            <div className="relative flex-1">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-gray-500 text-xs pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter files..."
                className="w-full pl-7 pr-2 py-1 rounded-lg bg-surface-container-lowest border border-white/10 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50"
              />
            </div>

            <button
              type="button"
              onClick={handleSelectCore}
              className="px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-purple-300 text-[10px] font-mono border border-purple-500/20 transition-colors cursor-pointer shrink-0"
              title="Auto-select entry points & core modules"
            >
              Core
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-gray-400 hover:text-white text-[10px] font-mono border border-white/5 transition-colors cursor-pointer shrink-0"
              title="Clear selection"
            >
              Clear
            </button>
          </div>

          {/* Tree Scroll Container */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin">
            {renderTree(treeRoot)}
          </div>

          {/* Bottom Directive & Apply Bar */}
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2 shrink-0">
            <div className="flex items-center justify-between text-[11px] font-mono text-gray-400">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[13px] text-purple-400">check_circle</span>
                <span>{selectedPaths.size} focus files</span>
              </span>
              <span className="text-[10px] text-gray-500">2-5 recommended</span>
            </div>

            {/* Directive Presets */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              {DIRECTIVE_PRESETS.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setUserDirective(p.text)}
                  className="px-2 py-0.5 rounded bg-white/[0.03] hover:bg-purple-600/20 text-gray-400 hover:text-purple-300 border border-white/5 text-[9px] font-mono whitespace-nowrap cursor-pointer transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={userDirective}
              onChange={(e) => setUserDirective(e.target.value)}
              placeholder="Script directive (e.g. Focus on auth flow)..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-white/10 text-xs font-mono text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50"
            />

            <button
              type="button"
              onClick={handleConfirmFocus}
              disabled={isRunning || selectedPaths.size === 0}
              className="w-full py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 hover:text-white border border-purple-500/30 text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
              <span>Re-analyze with Selected Focus</span>
            </button>
          </div>
        </div>
      ) : (
        /* TAB B: Storyboard Scenes List */
        <div className="flex-1 min-h-0 flex flex-col p-3 overflow-hidden">
          <div className="flex items-center justify-between text-[11px] font-mono text-gray-400 mb-2 shrink-0">
            <span>5 Narrative Beats</span>
            <span className="text-purple-300">~{storyboard.estimatedDurationSec}s total</span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
            {storyboard.scenes.map((scene, idx) => {
              const isActive = idx === activeSceneIdx;
              const sceneIcons: Record<string, string> = {
                title: "movie",
                file_tree: "account_tree",
                code_focus: "code",
                graph: "schema",
                outro: "check_circle",
              };

              return (
                <div
                  key={scene.id}
                  onClick={() => setActiveSceneIdx(idx)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                    isActive
                      ? "bg-purple-600/15 border-purple-500/40 text-white shadow-md shadow-purple-950/20"
                      : "bg-white/[0.02] border-white/5 text-gray-400 hover:text-gray-200 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-white/5 flex items-center justify-center text-[10px] font-mono text-purple-300 shrink-0">
                        {scene.sceneNumber}
                      </span>
                      <span className="material-symbols-outlined text-[15px] text-purple-400">
                        {sceneIcons[scene.type] || "slideshow"}
                      </span>
                      <span className="text-xs font-semibold truncate text-white">
                        {scene.title}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-container-high text-gray-400 border border-white/5 shrink-0">
                      {scene.durationEstimateSec}s
                    </span>
                  </div>

                  {/* Narration segment preview */}
                  {scene.segments.map((seg, sIdx) => (
                    <div key={seg.id} className="flex flex-col gap-1">
                      <p className="text-[11px] text-gray-300 line-clamp-2 leading-relaxed font-sans">
                        {seg.text}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePlayAudio(`scene_${scene.sceneNumber}.mp3`);
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-purple-400 hover:text-purple-300 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {playingAudio === `scene_${scene.sceneNumber}.mp3` ? "stop" : "volume_up"}
                          </span>
                          <span>Voiceover clip</span>
                        </button>
                        <span className="text-[9px] font-mono text-gray-500 uppercase">
                          {scene.type}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
