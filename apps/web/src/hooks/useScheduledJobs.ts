import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { executeAction, WorkflowRuleRecord, WorkflowTriggerEvent } from "@/lib/workflowEngine";

export interface ScheduledJob {
  id: number;
  rule_id: number;
  organization_id: number;
  asset_id: number | null;
  trigger_event: string;
  scheduled_at: string;
  status: "pending" | "running" | "completed" | "failed" | "cancelled";
  action_result: Record<string, unknown>;
  error_message: string | null;
  created_at: string;
  executed_at: string | null;
}

const POLL_INTERVAL_MS = 30000; // 30 seconds

export function useScheduledJobs(organizationId: number | null) {
  const [jobs, setJobs] = useState<ScheduledJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingCount, setProcessingCount] = useState(0);
  const isRunning = useRef(false);

  const fetchJobs = useCallback(async () => {
    if (!organizationId) {
      setJobs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("studio_scheduled_jobs")
      .select("*")
      .eq("organization_id", organizationId)
      .order("scheduled_at", { ascending: true })
      .limit(100);

    if (!error) {
      setJobs((data || []) as ScheduledJob[]);
    }
    setLoading(false);
  }, [organizationId]);

  const pollAndExecute = useCallback(async () => {
    if (!organizationId || isRunning.current) return;
    isRunning.current = true;

    try {
      // Fetch due pending jobs
      const now = new Date().toISOString();
      const { data: dueJobs, error } = await supabase
        .from("studio_scheduled_jobs")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("status", "pending")
        .lte("scheduled_at", now)
        .order("scheduled_at", { ascending: true })
        .limit(20);

      if (error || !dueJobs || dueJobs.length === 0) {
        isRunning.current = false;
        return;
      }

      setProcessingCount(dueJobs.length);

      for (const job of dueJobs as ScheduledJob[]) {
        // Mark as running
        await supabase
          .from("studio_scheduled_jobs")
          .update({ status: "running" })
          .eq("id", job.id);

        // Fetch the rule
        const { data: ruleData } = await supabase
          .from("studio_workflow_rules")
          .select("*")
          .eq("id", job.rule_id)
          .single();

        if (!ruleData) {
          await supabase
            .from("studio_scheduled_jobs")
            .update({ status: "failed", error_message: "Rule not found", executed_at: new Date().toISOString() })
            .eq("id", job.id);
          continue;
        }

        const rule = ruleData as WorkflowRuleRecord;

        if (!rule.enabled) {
          await supabase
            .from("studio_scheduled_jobs")
            .update({ status: "cancelled", executed_at: new Date().toISOString() })
            .eq("id", job.id);
          continue;
        }

        // Reconstruct trigger event
        let event: WorkflowTriggerEvent;
        const assetId = job.asset_id ? String(job.asset_id) : undefined;

        if (job.trigger_event === "asset_approved") {
          event = { type: "asset_approved", assetId: assetId || "", assetName: "" };
        } else if (job.trigger_event === "asset_created") {
          event = { type: "asset_created", assetId: assetId || "", assetName: "" };
        } else if (job.trigger_event === "asset_exported") {
          event = { type: "asset_exported", assetId: assetId || "", assetName: "", format: "" };
        } else if (job.trigger_event === "approval_requested") {
          event = { type: "approval_requested", requestId: "", assetId: assetId || "", assetName: "", reviewerEmail: "" };
        } else if (job.trigger_event === "comment_added") {
          event = { type: "comment_added", commentId: "", assetId: assetId || "" };
        } else {
          event = { type: "asset_approved", assetId: assetId || "", assetName: "" };
        }

        // Try to get asset name for better logging
        if (job.asset_id) {
          try {
            const { data: asset } = await supabase
              .from("studio_assets")
              .select("title")
              .eq("id", job.asset_id)
              .maybeSingle();
            if (asset && asset.title) {
              (event as Record<string, unknown>).assetName = asset.title;
            }
          } catch {
            // ignore
          }
        }

        const result = await executeAction(rule, event);

        await supabase
          .from("studio_scheduled_jobs")
          .update({
            status: result.success ? "completed" : "failed",
            action_result: result.result || {},
            error_message: result.error || null,
            executed_at: new Date().toISOString(),
          })
          .eq("id", job.id);
      }

      // Refresh the jobs list
      await fetchJobs();
    } finally {
      setProcessingCount(0);
      isRunning.current = false;
    }
  }, [organizationId, fetchJobs]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Periodic polling
  useEffect(() => {
    if (!organizationId) return;
    const interval = setInterval(() => {
      pollAndExecute();
    }, POLL_INTERVAL_MS);
    // Also run immediately on mount
    pollAndExecute();
    return () => clearInterval(interval);
  }, [organizationId, pollAndExecute]);

  // Realtime subscription for new jobs
  useEffect(() => {
    if (!organizationId) return;
    const channel = supabase
      .channel(`scheduled-jobs-${organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "studio_scheduled_jobs",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          fetchJobs();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, fetchJobs]);

  return { jobs, loading, processingCount, refresh: fetchJobs };
}