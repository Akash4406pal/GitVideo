/**
 * Domain Models and Types for GitVideo Compilation Pipeline
 */

export type StepStatus = "completed" | "active" | "queued" | "failed";

export type BadgeStyle = "completed" | "resolved" | "processing" | "queued";

export interface PipelineStep {
  id: number;
  title: string;
  badgeText?: string;
  badgeStyle?: BadgeStyle;
  description: string;
  metric1?: string;
  metric2?: string;
  durationBadge?: string;
  subNote?: string;
  progressPercent?: number;
  hasWaveform?: boolean;
}

export interface TelemetryLogLine {
  id: string;
  timestamp: string;
  tag: string;
  tagStyle: string;
  message: string;
  isHeartbeat?: boolean;
}

export interface AstMetrics {
  activeNode: string;
  symbolCount: string;
  astDepth: string;
}

export interface ActiveJob {
  jobId: string;
  repoName: string;
  branch: string;
  commitSha?: string;
  currentStageIndex: number;
  totalStages: number;
  progressPercent?: number;
  streamType?: string;
  activeModelNode?: string;
  videoUrl?: string | null;
  videoDurationSec?: number;
  videoSizeMb?: string;
  isShorts?: boolean;
}

export interface FileNodeItem {
  id: string;
  path: string;
  extension: string;
  loc: number;
  sizeBytes: number;
  isEntryPoint: boolean;
  role: "entry" | "core" | "utility" | "route" | "config" | "docs" | "other";
  snippetIds?: string[];
}

export interface SkeletonSnippet {
  id: string;
  fileId: string;
  filePath: string;
  title: string;
  startLine: number;
  endLine: number;
  code: string;
}

export interface DependencyEdge {
  sourceFileId: string;
  sourcePath: string;
  importedTarget: string;
}

export interface SkeletonRepoMetadata {
  name: string;
  url: string;
  commitSha: string;
  branch: string;
  detectedLanguages: string[];
  detectedFrameworks: string[];
  totalFiles: number;
  totalLinesOfCode: number;
  readmeExcerpt?: string;
}

export interface SkeletonData {
  repo: SkeletonRepoMetadata;
  entryPoints: string[];
  files: FileNodeItem[];
  snippets: SkeletonSnippet[];
  dependencyEdges: DependencyEdge[];
  summary?: string;
}

export interface CacheCheckResult {
  isCacheHit: boolean;
  matchType?: "exact" | "similarity" | "showcase";
  similarityScore?: number;
  cachedSha?: string;
  latestSha?: string;
  videoUrl?: string;
  videoDurationSec?: number;
  videoSizeMb?: string;
  repoName?: string;
}

export interface StoryboardSegment {
  id: string;
  text: string;
  focus?: {
    snippetId?: string;
    highlightLines?: number[];
  };
}

export interface StoryboardScene {
  id: string;
  sceneNumber: number;
  type: "title" | "file_tree" | "code_focus" | "graph" | "outro";
  title: string;
  durationEstimateSec: number;
  segments: StoryboardSegment[];
}

export interface StoryboardData {
  repoName: string;
  targetDurationSec: number;
  estimatedDurationSec: number;
  totalWordCount: number;
  tone: "engaging" | "technical" | "concise";
  scenes: StoryboardScene[];
}
