import { easelClient } from "./client";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type {
  EaselOrganization,
  EaselOrganizationMember,
  ApiResult,
  ApiListResult,
} from "./types";

const HTTP_ENABLED = easelApiConfig.isOrganizationsHttp;
const AUTH_REQUIRED_FRONTEND = easelApiConfig.authRequiredFrontend;

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const OrganizationService = {
  // ============================================================
  //  Organizations
  // ============================================================

  async getOrganizations(): Promise<ApiListResult<EaselOrganization>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiListResult<EaselOrganization>>(
          "/v1/organizations"
        );
      } catch (err) {
        return { data: [], error: safeError(err) };
      }
    }

    // --- Supabase path ---
    const userId = await easelClient.getCurrentUserId();
    if (!userId && AUTH_REQUIRED_FRONTEND) return { data: [], error: "Not authenticated" };
    if (!userId) return { data: [], error: null };

    const { data: memberships } = await easelClient.list<EaselOrganizationMember>(
      "studio_organization_members",
      { eq: { user_id: userId } }
    );

    if (!memberships.length) return { data: [], error: null };

    const orgIds = memberships.map((m) => m.organization_id);
    const orgs: EaselOrganization[] = [];
    for (const orgId of orgIds) {
      const { data } = await easelClient.get<EaselOrganization>(
        "studio_organizations",
        orgId
      );
      if (data) orgs.push(data);
    }
    return { data: orgs, error: null };
  },

  async getOrganization(
    orgId: number
  ): Promise<ApiResult<EaselOrganization>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<EaselOrganization>>(
          `/v1/organizations/${orgId}`
        );
      } catch (err) {
        return { data: null, error: safeError(err) };
      }
    }

    // --- Supabase path ---
    return easelClient.get<EaselOrganization>("studio_organizations", orgId);
  },

  async createOrganization(data: {
    name: string;
    slug: string;
    plan?: string;
    status?: string;
    metadata?: Record<string, unknown>;
  }): Promise<ApiResult<EaselOrganization>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<EaselOrganization>>(
          "/v1/organizations",
          { method: "POST", body: data }
        );
      } catch (err) {
        return { data: null, error: safeError(err) };
      }
    }

    // --- Supabase path ---
    const userId = await easelClient.getCurrentUserId();
    if (!userId && AUTH_REQUIRED_FRONTEND) return { data: null, error: "Not authenticated" };

    const result = await easelClient.create<EaselOrganization>(
      "studio_organizations",
      { ...data, plan: data.plan || "starter" }
    );

    if (result.data && userId) {
      await easelClient.create("studio_organization_members", {
        organization_id: result.data.id,
        user_id: userId,
        role: "owner",
      });
    }

    return result;
  },

  async updateOrganization(
    orgId: number,
    data: Partial<EaselOrganization>
  ): Promise<ApiResult<EaselOrganization>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<EaselOrganization>>(
          `/v1/organizations/${orgId}`,
          { method: "PATCH", body: data }
        );
      } catch (err) {
        return { data: null, error: safeError(err) };
      }
    }

    // --- Supabase path ---
    return easelClient.update<EaselOrganization>(
      "studio_organizations",
      orgId,
      data as Record<string, unknown>
    );
  },
  async deleteOrganization(orgId: number): Promise<ApiResult<{ success: boolean } | null>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<{ success: boolean } | null>>(
          `/v1/organizations/${orgId}`,
          { method: "DELETE" }
        );
      } catch (err) {
        return { data: null, error: safeError(err) };
      }
    }

    const result = await easelClient.update<EaselOrganization>(
      "studio_organizations",
      orgId,
      { status: "deleted" }
    );
    return { data: result.error ? null : { success: true }, error: result.error };
  },

  // ============================================================
  //  Members
  // ============================================================

  async getMembers(
    orgId: number
  ): Promise<ApiListResult<EaselOrganizationMember>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiListResult<EaselOrganizationMember>>(
          `/v1/organizations/${orgId}/members`
        );
      } catch (err) {
        return { data: [], error: safeError(err) };
      }
    }

    // --- Supabase path ---
    return easelClient.list<EaselOrganizationMember>(
      "studio_organization_members",
      { eq: { organization_id: orgId } }
    );
  },

  async inviteMember(
    orgId: number,
    email: string,
    role: string
  ): Promise<ApiResult<unknown>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<unknown>>(
          `/v1/organizations/${orgId}/invites`,
          { method: "POST", body: { email, role } }
        );
      } catch (err) {
        return { data: null, error: safeError(err) };
      }
    }

    // --- Supabase path ---
    return easelClient.create("studio_organization_invites", {
      organization_id: orgId,
      email,
      role,
      status: "pending",
    });
  },

  async getMemberRole(
    userId: string,
    orgId: number
  ): Promise<string | null> {
    // No HTTP endpoint defined for member-role lookup — keep Supabase-only.
    const { data } = await easelClient.list<EaselOrganizationMember>(
      "studio_organization_members",
      {
        eq: { user_id: userId, organization_id: orgId },
        limit: 1,
      }
    );
    return data[0]?.role ?? null;
  },
};
