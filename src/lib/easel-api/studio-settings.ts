import { easelClient } from "./client";
import type { ApiResult, ApiListResult } from "./types";

export interface NotificationSettings {
  id: number;
  user_id: string;
  organization_id: number;
  mute_sounds: boolean;
  email_digest: boolean;
  push_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrgPolicy {
  id: number;
  organization_id: number;
  policy_key: string;
  policy_value: Record<string, unknown> | string;
  created_at: string;
  updated_at: string;
}

export interface StudioPlugin {
  id: number;
  organization_id: number;
  plugin_key: string;
  display_name: string;
  enabled: boolean;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface FormatVariant {
  id: number;
  organization_id: number;
  name: string;
  format_type: string;
  dimensions: Record<string, unknown>;
  created_at: string;
}

export interface ScheduledJob {
  id: number;
  organization_id: number;
  job_type: string;
  status: string;
  config: Record<string, unknown>;
  next_run_at: string | null;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowRule {
  id: number;
  organization_id: number;
  name: string;
  trigger_event: string;
  conditions: Record<string, unknown>;
  actions: Record<string, unknown>;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkflowExecution {
  id: number;
  organization_id: number;
  rule_id: number;
  status: string;
  result: Record<string, unknown> | null;
  started_at: string;
  completed_at: string | null;
}

export const StudioSettingsService = {
  // === Notification Settings ===

  async getNotificationSettings(
    orgId: number,
    userId?: string
  ): Promise<ApiResult<NotificationSettings>> {
    const uid = userId || (await easelClient.getCurrentUserId());
    if (!uid) return { data: null, error: "Not authenticated" };

    const { data } = await easelClient.list<NotificationSettings>(
      "studio_notification_settings",
      {
        eq: { user_id: uid, organization_id: orgId },
        limit: 1,
      }
    );
    return { data: data[0] || null, error: null };
  },

  async updateNotificationSettings(
    orgId: number,
    data: Partial<NotificationSettings>
  ): Promise<ApiResult<NotificationSettings>> {
    const uid = await easelClient.getCurrentUserId();
    if (!uid) return { data: null, error: "Not authenticated" };

    const { data: existing } = await easelClient.list<NotificationSettings>(
      "studio_notification_settings",
      {
        eq: { user_id: uid, organization_id: orgId },
        limit: 1,
      }
    );

    if (existing[0]) {
      return easelClient.update<NotificationSettings>(
        "studio_notification_settings",
        existing[0].id,
        data as Record<string, unknown>
      );
    }

    return easelClient.create<NotificationSettings>(
      "studio_notification_settings",
      {
        user_id: uid,
        organization_id: orgId,
        mute_sounds: data.mute_sounds ?? false,
        email_digest: data.email_digest ?? true,
        push_enabled: data.push_enabled ?? true,
      }
    );
  },

  // === Org Policies ===

  async getOrgPolicies(
    orgId: number
  ): Promise<ApiListResult<OrgPolicy>> {
    return easelClient.list<OrgPolicy>("studio_org_policies", {
      eq: { organization_id: orgId },
    });
  },

  async updateOrgPolicy(
    id: number,
    value: Record<string, unknown> | string
  ): Promise<ApiResult<OrgPolicy>> {
    return easelClient.update<OrgPolicy>("studio_org_policies", id, {
      policy_value: typeof value === "string" ? value : value,
    });
  },

  // === Plugins ===

  async getPlugins(
    orgId: number
  ): Promise<ApiListResult<StudioPlugin>> {
    return easelClient.list<StudioPlugin>("studio_plugins", {
      eq: { organization_id: orgId },
    });
  },

  async togglePlugin(
    id: number,
    enabled: boolean
  ): Promise<ApiResult<StudioPlugin>> {
    return easelClient.update<StudioPlugin>("studio_plugins", id, {
      enabled,
    });
  },

  async updatePluginConfig(
    id: number,
    config: Record<string, unknown>
  ): Promise<ApiResult<StudioPlugin>> {
    return easelClient.update<StudioPlugin>("studio_plugins", id, {
      config,
    });
  },

  // === Format Variants ===

  async getFormatVariants(
    orgId: number
  ): Promise<ApiListResult<FormatVariant>> {
    return easelClient.list<FormatVariant>("studio_format_variants", {
      eq: { organization_id: orgId },
      orderColumn: "name",
      orderAscending: true,
    });
  },

  async createFormatVariant(data: {
    organization_id: number;
    name: string;
    format_type: string;
    dimensions: Record<string, unknown>;
  }): Promise<ApiResult<FormatVariant>> {
    return easelClient.create<FormatVariant>(
      "studio_format_variants",
      data as Record<string, unknown>
    );
  },

  async deleteFormatVariant(id: number): Promise<ApiResult<null>> {
    return easelClient.delete("studio_format_variants", id);
  },

  // === Scheduled Jobs ===

  async getScheduledJobs(
    orgId: number
  ): Promise<ApiListResult<ScheduledJob>> {
    return easelClient.list<ScheduledJob>("studio_scheduled_jobs", {
      eq: { organization_id: orgId },
      orderColumn: "next_run_at",
      orderAscending: true,
    });
  },

  async createScheduledJob(data: {
    organization_id: number;
    job_type: string;
    config: Record<string, unknown>;
  }): Promise<ApiResult<ScheduledJob>> {
    return easelClient.create<ScheduledJob>("studio_scheduled_jobs", {
      ...data,
      status: "active",
    });
  },

  async cancelScheduledJob(id: number): Promise<ApiResult<ScheduledJob>> {
    return easelClient.update<ScheduledJob>("studio_scheduled_jobs", id, {
      status: "cancelled",
    });
  },

  // === Workflow Rules ===

  async getWorkflowRules(
    orgId: number
  ): Promise<ApiListResult<WorkflowRule>> {
    return easelClient.list<WorkflowRule>("studio_workflow_rules", {
      eq: { organization_id: orgId },
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async createWorkflowRule(data: {
    organization_id: number;
    name: string;
    trigger_event: string;
    conditions: Record<string, unknown>;
    actions: Record<string, unknown>;
  }): Promise<ApiResult<WorkflowRule>> {
    return easelClient.create<WorkflowRule>("studio_workflow_rules", {
      ...data,
      enabled: true,
    });
  },

  async updateWorkflowRule(
    id: number,
    data: Partial<WorkflowRule>
  ): Promise<ApiResult<WorkflowRule>> {
    return easelClient.update<WorkflowRule>(
      "studio_workflow_rules",
      id,
      data as Record<string, unknown>
    );
  },

  async deleteWorkflowRule(id: number): Promise<ApiResult<null>> {
    return easelClient.delete("studio_workflow_rules", id);
  },

  // === Workflow Executions ===

  async getWorkflowExecutions(
    orgId: number,
    limit = 50
  ): Promise<ApiListResult<WorkflowExecution>> {
    return easelClient.list<WorkflowExecution>(
      "studio_workflow_executions",
      {
        eq: { organization_id: orgId },
        orderColumn: "started_at",
        orderAscending: false,
        limit,
      }
    );
  },
};