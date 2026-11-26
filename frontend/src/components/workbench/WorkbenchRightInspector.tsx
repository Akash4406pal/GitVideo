"use client";

import React, { useState } from "react";
import { TelemetryLogLine, AstMetrics } from "@/domain/pipeline";
import { TelemetryTerminal } from "@/components/dashboard/TelemetryTerminal";
import { AstGraphPreview } from "@/components/dashboard/AstGraphPreview";
import { ArchitectureChatbot } from "@/components/modals/ArchitectureChatbot";
import { ArchitectureBlueprintModal } from "@/components/modals/ArchitectureBlueprintModal";

interface WorkbenchRightInspectorProps {
  logs: TelemetryLogLine[];
  onCopyLogs: () => void;
  copiedLogs: boolean;
  astMetrics: AstMetrics;
  repoName: string;
  onSelectFocusFiles?: (files: string[]) => void;
}

export function WorkbenchRightInspector({
  logs,
  onCopyLogs,
  copiedLogs,
  astMetrics,
  repoName,
  onSelectFocusFiles,
}: WorkbenchRightInspectorProps) {
  const [inspectorTab, setInspectorTab] = useState<"telemetry" | "chatbot" | "blueprint">("telemetry");

  return (
    <aside className="w-full lg:w-[340px] xl:w-[380px] h-full flex flex-col bg-[#0b0e14] border-l border-white/5 shrink-0 overflow-hidden select-none">
      {/* Inspector Top Tab Strip */}
      <div className="h-11 px-3 border-b border-white/5 bg-white/[0.01] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-container-highest border border-white/5 text-xs font-mono w-full">
          <button
            type="button"
            onClick={() => setInspectorTab("telemetry")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-md transition-colors cursor-pointer ${
              inspectorTab === "telemetry"
                ? "bg-purple-600 text-white font-semibold shadow-sm"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">terminal</span>
            <span>Telemetry</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorTab("chatbot")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-md transition-colors cursor-pointer ${
              inspectorTab === "chatbot"
                ? "bg-purple-600 text-white font-semibold shadow-sm"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">smart_toy</span>
            <span>Chatbot</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorTab("blueprint")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-md transition-colors cursor-pointer ${
              inspectorTab === "blueprint"
                ? "bg-purple-600 text-white font-semibold shadow-sm"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">description</span>
            <span>Blueprint</span>
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {inspectorTab === "telemetry" ? (
          <div className="flex-1 min-h-0 flex flex-col p-3 gap-3 overflow-y-auto scrollbar-thin">
            {/* Live Terminal Stream */}
            <div className="flex-1 min-h-[280px] flex flex-col">
              <TelemetryTerminal
                logs={logs}
                onCopy={onCopyLogs}
                copied={copiedLogs}
              />
            </div>

            {/* AST Graph Metrics Card */}
            <div className="shrink-0">
              <AstGraphPreview metrics={astMetrics} />
            </div>
          </div>
        ) : inspectorTab === "chatbot" ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <ArchitectureChatbot
              isOpen={true}
              onClose={() => {}}
              repoName={repoName}
              onSelectFocusFiles={onSelectFocusFiles}
              embedded={true}
            />
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <ArchitectureBlueprintModal
              isOpen={true}
              onClose={() => {}}
              repoName={repoName}
              embedded={true}
            />
          </div>
        )}
      </div>
    </aside>
  );
}
