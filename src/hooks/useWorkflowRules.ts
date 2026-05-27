import { useState, useEffect, useCallback } from "react";
import { StudioSettingsService } from "@/lib/easel-api";
import { supabase } from "@/lib/supabase";

export interface WorkflowRule {
  id: number;
  organization_id: number;
  name: string;
  description: string | null;
  enabled: boolean;
  trigger_type: string;
  trigger_config: Record<string, unknown>;
  action_type: string;
  action_config: Record<string, unknown>;
  schedule_config: Record<string, unknown> | null;
  scheduled_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowExecution {
  id: number;
  rule_id: number;
  organization_id: number;
  trigger_event: string;
  trigger_resource_type: string | null;
  trigger_resource_id: string | null;
  status: "pending" | "running" | "completed" | "failed";
  action_result: Record<string, unknown>;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
  rule?: { name: string } | null;
}

export type TriggerType =
  | "asset_approved"
  | "asset_created"
  | "asset_exported"
  | "approval_requested"
  | "comment_added"
  | "time_elapsed";

export type ActionType =
  | "auto_export_variants"
  | "notify_team"
  | "move_to_folder"
  | "create_audit_log"
  | "webhook"
  | "publish_to_channel";

const TRIGGER_LABELS: Record<string, string> = {
  asset_approved: "Asset is approved",
  asset_created: "Asset is created",
  asset_exported: "Asset is exported",
  approval_requested: "Approval is requested",
  comment_added: "Comment is added",
  time_elapsed: "Time elapsed after event",
};

const ACTION_LABELS: Record<string, string> = {
  auto_export_variants: "Auto-export format variants",
  notify_team: "Notify team members",
  move_to_folder: "Move to folder",
  create_audit_log: "Create audit log entry",
  webhook: "Send webhook",
};

export function getTriggerLabel(t: string) {
  return TRIGGER_LABELS[t] || t;
}

export function getActionLabel(a: string) {
  return ACTION_LABELS[a] || a;
}

export function useWorkflowRules(organizationId: number | null) {
  const [rules, setRules] = useState<WorkflowRule[]>([]);
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [executionsLoading, setExecutionsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRules = useCallback(async () => {
    if (!organizationId) {
      setRules([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: err } = await StudioSettingsService.getWorkflowRules(organizationId);

    if (err) {
      setError(err);
    } else {
      setRules((data || []).map(normalizeRule));
    }
    setLoading(false);
  }, [organizationId]);

  const fetchExecutions = useCallback(async (limit = 50) => {
    if (!organizationId) {
      setExecutions([]);
      setExecutionsLoading(false);
      return;
    }
    setExecutionsLoading(true);
    const { data, error: err } = await StudioSettingsService.getWorkflowExecutions(organizationId, limit);

    if (!err) {
      setExecutions((data || []).map((row) => {
        const r = asRecord(row);
        return {
          id: asNumber(r.id),
          rule_id: asNumber(r.rule_id),
          organization_id: asNumber(r.organization_id, 0),
          trigger_event: "",
          trigger_resource_type: null,
          trigger_resource_id: null,
          status: (asString(r.status) as WorkflowExecution["status"]) || "pending",
          action_result: asRecord(r.result),
          error_message: null,
          created_at: asString(r.started_at),
          completed_at: asString(r.completed_at, "") || null,
          rule: null,
        };
      }));
    }
    setExecutionsLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchRules();
    fetchExecutions();
  }, [fetchRules, fetchExecutions]);

  // Realtime subscription for executions
  useEffect(() => {
    if (!organizationId) return;
    const channel = supabase
      .channel(`workflow-execs-${organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "studio_workflow_executions",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          fetchExecutions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, fetchExecutions]);

  async function createRule(rule: Omit<WorkflowRule, "id" | "created_at" | "updated_at">) {
    if (!organizationId) throw new Error("No organization");
    const { data, error: err } = await StudioSettingsService.createWorkflowRule({
      organization_id: organizationId,
      name: rule.name,
      trigger_event: rule.trigger_type,
      conditions: rule.trigger_config || {},
      actions: rule.action_config || {},
    });

    if (err || !data) throw new Error(err || "Creation failed");
    await fetchRules();
    return data as unknown as WorkflowRule;
  }

  async function updateRule(id: number, updates: Partial<WorkflowRule>) {
    const payload: Record<string, unknown> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.enabled !== undefined) payload.enabled = updates.enabled;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.trigger_config !== undefined) payload.conditions = updates.trigger_config;
    if (updates.action_config !== undefined) payload.actions = updates.action_config;

    const { error: err } = await StudioSettingsService.updateWorkflowRule(id, payload);

    if (err) throw new Error(err);
    await fetchRules();
  }

  async function deleteRule(id: number) {
    const { error: err } = await StudioSettingsService.deleteWorkflowRule(id);

    if (err) throw new Error(err);
    await fetchRules();
  }

  async function toggleRuleEnabled(id: number, enabled: boolean) {
    await updateRule(id, { enabled });
  }

  return {
    rules,
    executions,
    loading,
    executionsLoading,
    error,
    refresh: fetchRules,
    refreshExecutions: fetchExecutions,
    createRule,
    updateRule,
    deleteRule,
    toggleRuleEnabled,
  };
}
  const asRecord = (value: unknown): Record<string, unknown> =>
    value && typeof value === "object" ? value as Record<string, unknown> : {};
  const asString = (value: unknown, fallback = ""): string =>
    typeof value === "string" ? value : fallback;
  const asNumber = (value: unknown, fallback = 0): number =>
    typeof value === "number" ? value : Number(value) || fallback;

  const normalizeRule = (row: unknown): WorkflowRule => {
    const r = asRecord(row);
    return {
      id: asNumber(r.id),
      organization_id: asNumber(r.organization_id, 0),
      name: asString(r.name),
      description: asString(r.description, "") || null,
      enabled: Boolean(r.enabled),
      trigger_type: asString(r.trigger_event),
      trigger_config: asRecord(r.conditions),
      action_type: "notify_team",
      action_config: asRecord(r.actions),
      schedule_config: null,
      scheduled_at: null,
      created_by: null,
      created_at: asString(r.created_at),
      updated_at: asString(r.updated_at),
    };
  };
