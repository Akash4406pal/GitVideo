import { apiRequest } from "./apiClient";

export interface BlueprintResponse {
  exists: boolean;
  content: string | null;
  updatedAt?: string;
}

export interface CitationItem {
  filePath: string;
  startLine: number;
  endLine: number;
  title: string;
}

export interface RepoChatResponse {
  answer: string;
  citations: CitationItem[];
  repoName: string;
  source: string;
}

/**
 * Service for repository architectural blueprint and AST chatbot queries.
 */
export class RepoService {
  /**
   * Fetches the generated or fallback ARCHITECTURE.md blueprint
   */
  static async getBlueprint(): Promise<BlueprintResponse> {
    return apiRequest<BlueprintResponse>("/api/repo/blueprint");
  }

  /**
   * Queries the AST-grounded codebase assistant with natural language questions
   */
  static async chat(question: string, repoName?: string): Promise<RepoChatResponse> {
    return apiRequest<RepoChatResponse>("/api/repo/chat", {
      method: "POST",
      body: JSON.stringify({ question, repoName }),
    });
  }
}
