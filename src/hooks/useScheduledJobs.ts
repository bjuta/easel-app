import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { executeAction, WorkflowRuleRecord, WorkflowTriggerEvent } from "@/lib/workflowEngine";
import { AssetService, ScheduledJobsService, WorkflowService } from "@/lib/easel-api";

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
    const { data, error } = await ScheduledJobsService.getJobs(organizationId, 100);

    if (!error) {
      setJobs((data || []) as unknown as ScheduledJob[]);
    }
    setLoading(false);
  }, [organizationId]);

  const pollAndExecute = useCallback(async () => {
    if (!organizationId || isRunning.current) return;
    isRunning.current = true;

    try {
      // Fetch due pending jobs
      const now = new Date().toISOString();
      const { data: dueJobs, error } = await ScheduledJobsService.getDueJobs(organizationId, now, 20);

      if (error || !dueJobs || dueJobs.length === 0) {
        isRunning.current = false;
        return;
      }

      setProcessingCount(dueJobs.length);

      for (const job of dueJobs as unknown as ScheduledJob[]) {
        // Mark as running
        await ScheduledJobsService.updateJob(job.id, { status: "running" });

        // Fetch the rule
        const { data: ruleData } = await WorkflowService.getRule(job.rule_id, organizationId);

        if (!ruleData) {
          await ScheduledJobsService.updateJob(job.id, { status: "failed", error_message: "Rule not found", executed_at: new Date().toISOString() });
          continue;
        }

        const rule = ruleData as unknown as WorkflowRuleRecord;

        if (!rule.enabled) {
          await ScheduledJobsService.updateJob(job.id, { status: "cancelled", executed_at: new Date().toISOString() });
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
            const { data: asset } = await AssetService.getAsset(job.asset_id);
            if (asset && asset.title) {
              (event as Record<string, unknown>).assetName = asset.title;
            }
          } catch {
            // ignore
          }
        }

        const result = await executeAction(rule, event);

        await ScheduledJobsService.updateJob(job.id, {
          status: result.success ? "completed" : "failed",
          action_result: result.result || {},
          error_message: result.error || null,
          executed_at: new Date().toISOString(),
        });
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