import { apiFetch } from "./http";
import type {
  EaselOrganization,
  EaselOrganizationMember,
  ApiResult,
  ApiListResult,
} from "./types";

// ═══════════════════════════════════════════════════════════════
//  HARD GUARD — Organizations are HTTP-only. Supabase is banned.
// ═══════════════════════════════════════════════════════════════
const SUPABASE_BANNED_MESSAGE =
  "Invalid organization transport: expected HTTP API, got Supabase. " +
  "Organizations must use api.easelmode.com — direct Supabase access is forbidden.";

function rejectSupabase(): never {
  console.error("[OrganizationService]", SUPABASE_BANNED_MESSAGE);
  throw new Error(SUPABASE_BANNED_MESSAGE);
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

let organizationsRequest: Promise<ApiListResult<EaselOrganization>> | null = null;
let createOrganizationRequest: Promise<ApiResult<EaselOrganization>> | null = null;

export const OrganizationService = {
  // ═══════════════════════════════════════════════════════════
  //  Organizations — HTTP-only
  // ═══════════════════════════════════════════════════════════

  async getOrganizations(): Promise<ApiListResult<EaselOrganization>> {
    if (organizationsRequest) return organizationsRequest;

    organizationsRequest = apiFetch<ApiListResult<EaselOrganization>>(
      "/v1/organizations"
    )
      .catch((err) => ({ data: [], error: safeError(err) }))
      .finally(() => {
        organizationsRequest = null;
      });

    return organizationsRequest;
  },

  async getOrganization(
    orgId: number
  ): Promise<ApiResult<EaselOrganization>> {
    try {
      return await apiFetch<ApiResult<EaselOrganization>>(
        `/v1/organizations/${orgId}`
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createOrganization(data: {
    name: string;
    slug: string;
    plan?: string;
    status?: string;
    metadata?: Record<string, unknown>;
  }): Promise<ApiResult<EaselOrganization>> {
    if (createOrganizationRequest) return createOrganizationRequest;

    createOrganizationRequest = apiFetch<ApiResult<EaselOrganization>>(
      "/v1/organizations",
      { method: "POST", body: data }
    )
      .catch((err) => ({ data: null, error: safeError(err) }))
      .finally(() => {
        createOrganizationRequest = null;
      });

    return createOrganizationRequest;
  },

  async updateOrganization(
    orgId: number,
    data: Partial<EaselOrganization>
  ): Promise<ApiResult<EaselOrganization>> {
    try {
      return await apiFetch<ApiResult<EaselOrganization>>(
        `/v1/organizations/${orgId}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteOrganization(
    orgId: number
  ): Promise<ApiResult<{ success: boolean } | null>> {
    try {
      return await apiFetch<ApiResult<{ success: boolean } | null>>(
        `/v1/organizations/${orgId}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ═══════════════════════════════════════════════════════════
  //  Members — HTTP-only
  // ═══════════════════════════════════════════════════════════

  async getMembers(
    orgId: number
  ): Promise<ApiListResult<EaselOrganizationMember>> {
    try {
      return await apiFetch<ApiListResult<EaselOrganizationMember>>(
        `/v1/organizations/${orgId}/members`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async inviteMember(
    orgId: number,
    email: string,
    role: string
  ): Promise<ApiResult<unknown>> {
    try {
      return await apiFetch<ApiResult<unknown>>(
        `/v1/organizations/${orgId}/invites`,
        { method: "POST", body: { email, role } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getMemberRole(
    userId: string,
    orgId: number
  ): Promise<string | null> {
    // Member-role lookup via HTTP: fetch members and filter client-side
    // until a dedicated /v1/organizations/:id/members/:userId/role endpoint exists.
    try {
      const result = await apiFetch<ApiListResult<EaselOrganizationMember>>(
        `/v1/organizations/${orgId}/members`
      );
      if (result.error) return null;
      const member = result.data?.find((m) => m.user_id === userId);
      return member?.role ?? null;
    } catch {
      return null;
    }
  },

  // ═══════════════════════════════════════════════════════════
  //  Supabase ban — public API for any code that tries old paths
  // ═══════════════════════════════════════════════════════════

  /** @deprecated Organizations are HTTP-only. Calling this throws. */
  supabaseBanned: rejectSupabase,
};