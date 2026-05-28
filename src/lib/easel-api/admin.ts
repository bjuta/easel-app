import { apiFetch } from "./http";
import { OrganizationService } from "./organizations";
import type { ApiResult, ApiListResult } from "./types";

export interface AdminSettings {
  id: string | number;
  key: string;
  value: Record<string, unknown> | string;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface AdminRolloutPhase {
  id: string | number;
  name: string;
  description: string | null;
  status: string;
  target_percentage: number;
  feature_flags: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AdminLearningLoop {
  id: string | number;
  title: string;
  insight: string;
  source: string;
  priority: string;
  status: string;
  created_at: string;
}

export interface AdminLibraryVersion {
  id: string | number;
  name: string;
  status: string;
  notes: string | null;
  created_at: string;
}

export interface AdminGoldenSetRun {
  id: string | number;
  status: string;
  results: Record<string, unknown> | null;
  created_at: string;
}

export interface AdminTestHarness {
  id: string | number;
  test_type: string;
  status: string;
  results: Record<string, unknown> | null;
  created_at: string;
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const AdminService = {
  // === Settings ===

  async getSettings(
    category?: string
  ): Promise<ApiListResult<AdminSettings>> {
    try {
      const qs = category ? `?category=${encodeURIComponent(category)}` : "";
      return await apiFetch<ApiListResult<AdminSettings>>(`/v1/admin/settings${qs}`);
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getSetting(
    key: string
  ): Promise<ApiResult<AdminSettings>> {
    try {
      const result = await apiFetch<ApiListResult<AdminSettings>>(
        `/v1/admin/settings?key=${encodeURIComponent(key)}`
      );
      return { data: result.data?.[0] || null, error: result.error };
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateSetting(
    id: string | number,
    value: Record<string, unknown> | string
  ): Promise<ApiResult<AdminSettings>> {
    try {
      return await apiFetch<ApiResult<AdminSettings>>(
        `/v1/admin/settings/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: { value: typeof value === "string" ? value : JSON.stringify(value) } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getAuditLog(
    limit = 100
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/admin/settings-audit?limit=${limit}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // === Rollout Phases ===

  async getRolloutPhases(): Promise<ApiListResult<AdminRolloutPhase>> {
    try {
      return await apiFetch<ApiListResult<AdminRolloutPhase>>("/v1/admin/rollout-phases");
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async updateRolloutPhase(
    id: string | number,
    data: Partial<AdminRolloutPhase>
  ): Promise<ApiResult<AdminRolloutPhase>> {
    try {
      return await apiFetch<ApiResult<AdminRolloutPhase>>(
        `/v1/admin/rollout-phases/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Learning Loop ===

  async getLearningLoops(): Promise<ApiListResult<AdminLearningLoop>> {
    try {
      return await apiFetch<ApiListResult<AdminLearningLoop>>("/v1/admin/learning-loop");
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createLearningLoop(data: {
    title: string;
    insight: string;
    source: string;
    priority?: string;
  }): Promise<ApiResult<AdminLearningLoop>> {
    try {
      return await apiFetch<ApiResult<AdminLearningLoop>>(
        "/v1/admin/learning-loop",
        { method: "POST", body: { ...data, priority: data.priority || "medium", status: "open" } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateLearningLoop(
    id: string | number,
    data: Partial<AdminLearningLoop>
  ): Promise<ApiResult<AdminLearningLoop>> {
    try {
      return await apiFetch<ApiResult<AdminLearningLoop>>(
        `/v1/admin/learning-loop/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Library Versions ===

  async getLibraryVersions(): Promise<ApiListResult<AdminLibraryVersion>> {
    try {
      return await apiFetch<ApiListResult<AdminLibraryVersion>>("/v1/admin/library-versions");
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createLibraryVersion(data: {
    name: string;
    notes?: string;
  }): Promise<ApiResult<AdminLibraryVersion>> {
    try {
      return await apiFetch<ApiResult<AdminLibraryVersion>>(
        "/v1/admin/library-versions",
        { method: "POST", body: { ...data, status: "draft" } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Golden Set ===

  async getGoldenSetRuns(): Promise<ApiListResult<AdminGoldenSetRun>> {
    try {
      return await apiFetch<ApiListResult<AdminGoldenSetRun>>("/v1/admin/golden-set-runs");
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async triggerGoldenSetRun(): Promise<ApiResult<AdminGoldenSetRun>> {
    try {
      return await apiFetch<ApiResult<AdminGoldenSetRun>>(
        "/v1/admin/golden-set-runs",
        { method: "POST", body: { status: "running" } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Test Harness ===

  async getTestHarnessRecords(): Promise<ApiListResult<AdminTestHarness>> {
    try {
      return await apiFetch<ApiListResult<AdminTestHarness>>("/v1/admin/test-harness");
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getTestReviews(): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>("/v1/admin/test-reviews");
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // === Admin Notifications ===

  async getAdminNotifications(): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>("/v1/admin/notifications");
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // === System Readiness ===

  async getReadinessDimensions(): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        "/v1/brand-sources/readiness-dimensions"
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // === Dashboard Stats ===

  async getDashboardStats(): Promise<ApiResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiResult<Record<string, unknown>>>("/v1/admin/dashboard-stats");
    } catch (err) {
      return {
        data: {
          total_orgs: 0,
          total_assets: 0,
          total_campaigns: 0,
          approved_specimens: 0,
          pending_specimens: 0,
        },
        error: safeError(err),
      };
    }
  },
};