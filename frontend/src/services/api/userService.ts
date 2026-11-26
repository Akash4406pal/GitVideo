import { apiRequest } from "./apiClient";

export interface UserQuotaDetails {
  authenticated: boolean;
  freshRemaining: number;
  freshTotal: number;
  cachedRemaining: number;
  cachedTotal: number;
  resetDate: string;
  remaining?: number;
  total?: number;
}

export interface UserSyncPayload {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  provider?: string;
}

export interface UserSyncResponse {
  status: "ok";
  userId: string;
  quota: UserQuotaDetails;
}

/**
 * Service managing user quotas and profile synchronization.
 */
export class UserService {
  /**
   * Retrieve current dual quota limits and remaining generations
   */
  static async getQuota(userId?: string): Promise<UserQuotaDetails> {
    const headers: Record<string, string> = {};
    if (userId) {
      headers["x-user-id"] = userId;
    }
    return apiRequest<UserQuotaDetails>("/api/user/quota", { headers });
  }

  /**
   * Synchronize authenticated user profile to the backend database
   */
  static async syncUser(payload: UserSyncPayload): Promise<UserSyncResponse> {
    return apiRequest<UserSyncResponse>("/api/user/sync", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
}
