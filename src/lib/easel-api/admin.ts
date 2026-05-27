import { easelClient } from "./client";
import { OrganizationService } from "./organizations";
import type { ApiResult, ApiListResult } from "./types";

export interface AdminSettings {
  id: number;
  key: string;
  value: Record<string, unknown> | string;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface AdminRolloutPhase {
  id: number;
  name: string;
  description: string | null;
  status: string;
  target_percentage: number;
  feature_flags: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AdminLearningLoop {
  id: number;
  title: string;
  insight: string;
  source: string;
  priority: string;
  status: string;
  created_at: string;
}

export interface AdminLibraryVersion {
  id: number;
  name: string;
  status: string;
  notes: string | null;
  created_at: string;
}

export interface AdminGoldenSetRun {
  id: number;
  status: string;
  results: Record<string, unknown> | null;
  created_at: string;
}

export interface AdminTestHarness {
  id: number;
  test_type: string;
  status: string;
  results: Record<string, unknown> | null;
  created_at: string;
}

export const AdminService = {
  // === Settings ===

  async getSettings(
    category?: string
  ): Promise<ApiListResult<AdminSettings>> {
    const eq: Record<string, string | number | boolean | null> = {};
    if (category) eq.category = category;
    return easelClient.list<AdminSettings>("admin_settings", { eq });
  },

  async getSetting(
    key: string
  ): Promise<ApiResult<AdminSettings>> {
    const { data } = await easelClient.list<AdminSettings>("admin_settings", {
      eq: { key },
      limit: 1,
    });
    return { data: data[0] || null, error: null };
  },

  async updateSetting(
    id: number,
    value: Record<string, unknown> | string
  ): Promise<ApiResult<AdminSettings>> {
    return easelClient.update<AdminSettings>("admin_settings", id, {
      value: typeof value === "string" ? value : JSON.stringify(value),
    });
  },

  async getAuditLog(
    limit = 100
  ): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("admin_settings_audit", {
      orderColumn: "created_at",
      orderAscending: false,
      limit,
    });
  },

  // === Rollout Phases ===

  async getRolloutPhases(): Promise<ApiListResult<AdminRolloutPhase>> {
    return easelClient.list<AdminRolloutPhase>("admin_rollout_phases", {
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async updateRolloutPhase(
    id: number,
    data: Partial<AdminRolloutPhase>
  ): Promise<ApiResult<AdminRolloutPhase>> {
    return easelClient.update<AdminRolloutPhase>(
      "admin_rollout_phases",
      id,
      data as Record<string, unknown>
    );
  },

  // === Learning Loop ===

  async getLearningLoops(): Promise<ApiListResult<AdminLearningLoop>> {
    return easelClient.list<AdminLearningLoop>("admin_learning_loop", {
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async createLearningLoop(data: {
    title: string;
    insight: string;
    source: string;
    priority?: string;
  }): Promise<ApiResult<AdminLearningLoop>> {
    return easelClient.create<AdminLearningLoop>("admin_learning_loop", {
      ...data,
      priority: data.priority || "medium",
      status: "open",
    });
  },

  async updateLearningLoop(
    id: number,
    data: Partial<AdminLearningLoop>
  ): Promise<ApiResult<AdminLearningLoop>> {
    return easelClient.update<AdminLearningLoop>(
      "admin_learning_loop",
      id,
      data as Record<string, unknown>
    );
  },

  // === Library Versions ===

  async getLibraryVersions(): Promise<ApiListResult<AdminLibraryVersion>> {
    return easelClient.list<AdminLibraryVersion>("admin_library_versions", {
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async createLibraryVersion(data: {
    name: string;
    notes?: string;
  }): Promise<ApiResult<AdminLibraryVersion>> {
    return easelClient.create<AdminLibraryVersion>("admin_library_versions", {
      ...data,
      status: "draft",
    });
  },

  // === Golden Set ===

  async getGoldenSetRuns(): Promise<ApiListResult<AdminGoldenSetRun>> {
    return easelClient.list<AdminGoldenSetRun>("admin_golden_set_runs", {
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async triggerGoldenSetRun(): Promise<ApiResult<AdminGoldenSetRun>> {
    return easelClient.invokeFunction("run-golden-set", {});
  },

  // === Test Harness ===

  async getTestHarnessRecords(): Promise<ApiListResult<AdminTestHarness>> {
    return easelClient.list<AdminTestHarness>("admin_test_harness", {
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async getTestReviews(): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("admin_test_reviews", {
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  // === Admin Notifications ===

  async getAdminNotifications(): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("admin_notifications", {
      orderColumn: "created_at",
      orderAscending: false,
      limit: 50,
    });
  },

  // === System Readiness ===

  async getReadinessDimensions(): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("studio_readiness_dimensions", {});
  },

  // === Dashboard Stats ===

  async getDashboardStats(): Promise<ApiResult<Record<string, unknown>>> {
    const [
      orgsResult,
      { count: assetCount },
      { count: campaignCount },
      { data: specs },
    ] = await Promise.all([
      OrganizationService.getOrganizations(),
      easelClient.list("studio_assets", { columns: "id", limit: 1 }),
      easelClient.list("studio_campaigns", { columns: "id", limit: 1 }),
      easelClient.list("admin_specimens", {
        columns: "status",
        limit: 1000,
      }),
    ]);

    const orgCount = orgsResult?.data?.length || 0;

    return {
      data: {
        total_orgs: orgCount || 0,
        total_assets: assetCount || 0,
        total_campaigns: campaignCount || 0,
        approved_specimens: (specs || []).filter(
          (s) => (s as Record<string, unknown>).status === "approved"
        ).length,
        pending_specimens: (specs || []).filter(
          (s) => (s as Record<string, unknown>).status === "needs_review"
        ).length,
      },
      error: null,
    };
  },
};