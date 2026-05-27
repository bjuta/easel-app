import { easelClient } from "./client";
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

export const ProfileService = {
  async getProfile(userId?: string): Promise<ApiResult<EaselProfileExtended>> {
    const uid = userId || (await easelClient.getCurrentUserId());
    if (!uid) return { data: null, error: "Not authenticated" };

    return easelClient.get<EaselProfileExtended>("profiles", uid);
  },

  async updateProfile(
    data: Partial<EaselProfileExtended>
  ): Promise<ApiResult<EaselProfileExtended>> {
    const uid = await easelClient.getCurrentUserId();
    if (!uid) return { data: null, error: "Not authenticated" };

    return easelClient.update<EaselProfileExtended>(
      "profiles",
      uid,
      data as Record<string, unknown>
    );
  },

  async completeOnboarding(): Promise<ApiResult<EaselProfileExtended>> {
    const uid = await easelClient.getCurrentUserId();
    if (!uid) return { data: null, error: "Not authenticated" };

    return easelClient.update<EaselProfileExtended>("profiles", uid, {
      onboarding_completed: true,
    });
  },

  async getMembersForOrg(
    orgId: number
  ): Promise<ApiListResult<{ user_id: string; email: string; full_name: string | null; avatar_url: string | null }>> {
    const { data, error } = await easelClient.list<{
      user_id: string;
      email: string;
      profiles: { full_name: string | null; avatar_url: string | null } | null;
    }>("studio_organization_members", {
      eq: { organization_id: orgId },
    });

    if (error) return { data: [], error };

    return {
      data: (data || []).map((m) => ({
        user_id: m.user_id,
        email: m.email,
        full_name: m.profiles?.full_name || null,
        avatar_url: m.profiles?.avatar_url || null,
      })),
      error: null,
    };
  },
};
