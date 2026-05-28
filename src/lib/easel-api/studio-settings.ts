import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";

export interface NotificationSettings {
  id: string | number;
  user_id: string;
  organization_id: string | number;
  mute_sounds: boolean;
  email_digest: boolean;
  push_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrgPolicy {
  id: string | number;
  organization_id: string | number;
  policy_key: string;
  policy_value: Record<string, unknown> | string;
  created_at: string;
  updated_at: string;
}

export interface StudioPlugin {
  id: string | number;
  organization_id: string | number;
  plugin_key: string;
  display_name: string;
  enabled: boolean;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface FormatVariant {
  id: string | number;
  organization_id: string | number;
  name: string;
  format_type: string;
  dimensions: Record<string, unknown>;
  created_at: string;
}

export interface ScheduledJob {
  id: string | number;
  organization_id: string | number;
  job_type: string;
  status: string;
  config: Record<string, unknown>;
  next_run_at: string | null;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowRule {
  id: string | number;
  organization_id: string | number;
  name: string;
  trigger_event: string;
  conditions: Record<string, unknown>;
  actions: Record<string, unknown>;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkflowExecution {
  id: string | number;
  organization_id: string | number;
  rule_id: string | number;
  status: string;
  result: Record<string, unknown> | null;
  started_at: string;
  completed_at: string | null;
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const StudioSettingsService = {
  // === Notification Settings ===

  async getNotificationSettings(
    orgId: string | number,
    userId?: string
  ): Promise<ApiResult<NotificationSettings>> {
    try {
      const qs = new URLSearchParams();
      qs.append("organizationId", String(orgId));
      if (userId) qs.append("user_id", userId);
      const result = await apiFetch<ApiListResult<NotificationSettings>>(
        `/v1/notification-settings?${qs.toString()}`
      );
      return { data: result.data?.[0] || null, error: result.error };
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateNotificationSettings(
    orgId: string | number,
    data: Partial<NotificationSettings>
  ): Promise<ApiResult<NotificationSettings>> {
    try {
      const result = await apiFetch<ApiListResult<NotificationSettings>>(
        `/v1/notification-settings?organizationId=${encodeURIComponent(String(orgId))}`
      );
      const existing = result.data?.[0];
      if (existing) {
        return await apiFetch<ApiResult<NotificationSettings>>(
          `/v1/notification-settings/${encodeURIComponent(String(existing.id))}`,
          { method: "PATCH", body: data }
        );
      }
      return await apiFetch<ApiResult<NotificationSettings>>(
        "/v1/notification-settings",
        { method: "POST", body: { ...data, organization_id: orgId } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Org Policies ===

  async getOrgPolicies(
    orgId: string | number
  ): Promise<ApiListResult<OrgPolicy>> {
    try {
      return await apiFetch<ApiListResult<OrgPolicy>>(
        `/v1/org-policies?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async updateOrgPolicy(
    id: string | number,
    value: Record<string, unknown> | string
  ): Promise<ApiResult<OrgPolicy>> {
    try {
      return await apiFetch<ApiResult<OrgPolicy>>(
        `/v1/org-policies/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: { policy_value: value } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Plugins ===

  async getPlugins(
    orgId: string | number
  ): Promise<ApiListResult<StudioPlugin>> {
    try {
      return await apiFetch<ApiListResult<StudioPlugin>>(
        `/v1/plugins?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async togglePlugin(
    id: string | number,
    enabled: boolean
  ): Promise<ApiResult<StudioPlugin>> {
    try {
      return await apiFetch<ApiResult<StudioPlugin>>(
        `/v1/plugins/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: { enabled } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updatePluginConfig(
    id: string | number,
    config: Record<string, unknown>
  ): Promise<ApiResult<StudioPlugin>> {
    try {
      return await apiFetch<ApiResult<StudioPlugin>>(
        `/v1/plugins/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: { config } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Format Variants ===

  async getFormatVariants(
    orgId: string | number
  ): Promise<ApiListResult<FormatVariant>> {
    try {
      return await apiFetch<ApiListResult<FormatVariant>>(
        `/v1/format-variants?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createFormatVariant(data: {
    organization_id: string | number;
    name: string;
    format_type: string;
    dimensions: Record<string, unknown>;
  }): Promise<ApiResult<FormatVariant>> {
    try {
      return await apiFetch<ApiResult<FormatVariant>>(
        "/v1/format-variants",
        { method: "POST", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteFormatVariant(id: string | number): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(
        `/v1/format-variants/${encodeURIComponent(String(id))}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Scheduled Jobs ===

  async getScheduledJobs(
    orgId: string | number
  ): Promise<ApiListResult<ScheduledJob>> {
    try {
      return await apiFetch<ApiListResult<ScheduledJob>>(
        `/v1/scheduled-jobs?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createScheduledJob(data: {
    organization_id: string | number;
    job_type: string;
    config: Record<string, unknown>;
  }): Promise<ApiResult<ScheduledJob>> {
    try {
      return await apiFetch<ApiResult<ScheduledJob>>(
        "/v1/scheduled-jobs",
        { method: "POST", body: { ...data, status: "active" } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async cancelScheduledJob(id: string | number): Promise<ApiResult<ScheduledJob>> {
    try {
      return await apiFetch<ApiResult<ScheduledJob>>(
        `/v1/scheduled-jobs/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: { status: "cancelled" } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Workflow Rules ===

  async getWorkflowRules(
    orgId: string | number
  ): Promise<ApiListResult<WorkflowRule>> {
    try {
      return await apiFetch<ApiListResult<WorkflowRule>>(
        `/v1/workflow-rules?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createWorkflowRule(data: {
    organization_id: string | number;
    name: string;
    trigger_event: string;
    conditions: Record<string, unknown>;
    actions: Record<string, unknown>;
  }): Promise<ApiResult<WorkflowRule>> {
    try {
      return await apiFetch<ApiResult<WorkflowRule>>(
        "/v1/workflow-rules",
        { method: "POST", body: { ...data, enabled: true } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateWorkflowRule(
    id: string | number,
    data: Partial<WorkflowRule>
  ): Promise<ApiResult<WorkflowRule>> {
    try {
      return await apiFetch<ApiResult<WorkflowRule>>(
        `/v1/workflow-rules/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteWorkflowRule(id: string | number): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(
        `/v1/workflow-rules/${encodeURIComponent(String(id))}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Workflow Executions ===

  async getWorkflowExecutions(
    orgId: string | number,
    limit = 50
  ): Promise<ApiListResult<WorkflowExecution>> {
    try {
      return await apiFetch<ApiListResult<WorkflowExecution>>(
        `/v1/workflow-executions?organizationId=${encodeURIComponent(String(orgId))}&limit=${limit}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },
};