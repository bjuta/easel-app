import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";

export interface EaselProfileExtended {
  id: string;
  email: string;
  full_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  plan: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const ProfileService = {
  async getProfile(userId?: string): Promise<ApiResult<EaselProfileExtended>> {
    try {
      const uid = userId || "me";
      return await apiFetch<ApiResult<EaselProfileExtended>>(`/v1/profiles/${uid}`);
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateProfile(
    data: Partial<EaselProfileExtended>
  ): Promise<ApiResult<EaselProfileExtended>> {
    try {
      const result = await apiFetch<ApiResult<EaselProfileExtended>>(
        "/v1/me",
        { method: "PATCH", body: data }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async completeOnboarding(): Promise<ApiResult<EaselProfileExtended>> {
    return this.updateProfile({ onboarding_completed: true });
  },

  async getMembersForOrg(
    orgId: string | number
  ): Promise<ApiListResult<{ user_id: string; email: string; full_name: string | null; avatar_url: string | null }>> {
    try {
      return await apiFetch<ApiListResult<{ user_id: string; email: string; full_name: string | null; avatar_url: string | null }>>(
        `/v1/organizations/${encodeURIComponent(String(orgId))}/members`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },
};