import { apiFetch } from "./http";
import { StudioSettingsService } from "./studio-settings";
import type { ApiListResult, ApiResult } from "./types";

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const ScheduledJobsService = {
  async getJobs(orgId: string | number, limit = 100): Promise<ApiListResult<Record<string, unknown>>> {
    const result = await StudioSettingsService.getScheduledJobs(orgId);
    return { ...result, data: (result.data || []).sort((a, b) => String((a as unknown as Record<string, unknown>).scheduled_at || a.next_run_at || "").localeCompare(String((b as unknown as Record<string, unknown>).scheduled_at || b.next_run_at || ""))).slice(0, limit) as unknown as Record<string, unknown>[] };
  },

  async getDueJobs(orgId: string | number, now = new Date().toISOString(), limit = 20): Promise<ApiListResult<Record<string, unknown>>> {
    const result = await this.getJobs(orgId, 1000);
    return { ...result, data: (result.data || []).filter((job) => job.status === "pending" && String(job.scheduled_at || job.next_run_at || "") <= now).slice(0, limit) };
  },

  async updateJob(id: string | number, data: Record<string, unknown>): Promise<ApiResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiResult<Record<string, unknown>>>(`/v1/scheduled-jobs/${encodeURIComponent(String(id))}`, { method: "PATCH", body: data });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};
