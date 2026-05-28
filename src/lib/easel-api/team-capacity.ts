import { AssetService } from "./assets";
import { ContentService } from "./content";
import { apiFetch } from "./http";
import type { ApiListResult, ApiResult } from "./types";

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const TeamCapacityService = {
  async getMembers(orgId: string | number): Promise<ApiListResult<{ id: string; full_name: string | null; avatar_url: string | null; role: string | null; email: string | null }>> {
    try {
      const me = await apiFetch<{ data?: { memberships?: Array<{ organizationId: string; role: string }> } }>("/v1/me");
      const data = (me.data?.memberships || [])
        .filter((m) => Number(m.organizationId) === Number(orgId))
        .map((m, idx) => ({ id: `${m.organizationId}-${idx}`, full_name: "Team member", avatar_url: null, role: m.role, email: null }));
      return { data, count: data.length, error: null };
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getAssignedAssets(orgId: string | number) {
    const result = await AssetService.getAssets(orgId);
    return { ...result, data: (result.data || []).filter((asset) => Boolean(asset.assigned_to)) };
  },

  async getAssignedBriefs(orgId: string | number) {
    try {
      const result = await ContentService.getBriefRequests(orgId);
      return { ...result, data: (result.data || []).filter((brief) => Boolean((brief as unknown as Record<string, unknown>).assigned_to)) };
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getAssignedCalendarEvents(orgId: string | number) {
    try {
      const result = await ContentService.getCalendarEvents(orgId);
      return { ...result, data: (result.data || []).filter((event) => Boolean((event as unknown as Record<string, unknown>).assigned_to)) };
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async assignAsset(assetId: string | number, userId: string | null): Promise<ApiResult<unknown>> {
    return AssetService.updateAsset(assetId, { assigned_to: userId, assigned_at: userId ? new Date().toISOString() : null } as Record<string, unknown>);
  },

  async assignBrief(briefId: string | number, userId: string | null, dueDate?: string): Promise<ApiResult<unknown>> {
    try {
      return await apiFetch<ApiResult<unknown>>(`/v1/brief-requests/${encodeURIComponent(String(briefId))}`, {
        method: "PATCH",
        body: { assigned_to: userId, assigned_at: userId ? new Date().toISOString() : null, ...(dueDate ? { due_date: dueDate } : {}) },
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async assignCalendarEvent(eventId: string | number, userId: string | null, scheduledAt?: string): Promise<ApiResult<unknown>> {
    try {
      return await apiFetch<ApiResult<unknown>>(`/v1/content-calendar-events/${encodeURIComponent(String(eventId))}`, {
        method: "PATCH",
        body: { assigned_to: userId, assigned_at: userId ? new Date().toISOString() : null, ...(scheduledAt ? { scheduled_at: scheduledAt } : {}) },
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};
