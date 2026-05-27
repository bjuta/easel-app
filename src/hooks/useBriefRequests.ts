import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { easelClient, AssetService } from "@/lib/easel-api";

export interface BriefRequest {
  id: number;
  organization_id: number;
  requester_name: string;
  requester_email: string;
  requester_team: string | null;
  title: string;
  description: string | null;
  format_requested: string;
  campaign_id: number | null;
  due_date: string | null;
  priority: string;
  status: string;
  asset_id: number | null;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_by: string | null;
  assigned_to: string | null;
  assigned_at: string | null;
  created_at: string;
  updated_at: string;
}

export type BriefStatus = "submitted" | "in_progress" | "approved" | "rejected" | "completed";
export type BriefPriority = "low" | "medium" | "high" | "urgent";

const STATUS_ORDER: Record<string, number> = {
  submitted: 1,
  in_progress: 2,
  approved: 3,
  rejected: 4,
  completed: 5,
};

export function useBriefRequests(organizationId: number | null) {
  const [briefs, setBriefs] = useState<BriefRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBriefs = useCallback(async () => {
    if (!organizationId) {
      setBriefs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    const { data, error: err } = await easelClient.list<BriefRequest>(
      "studio_brief_requests",
      {
        eq: { organization_id: organizationId },
        orderColumn: "created_at",
        orderAscending: false,
      }
    );

    if (err) {
      setError(err);
    } else {
      setBriefs(data || []);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchBriefs();
  }, [fetchBriefs]);

  // Realtime subscription (keeps supabase for realtime)
  useEffect(() => {
    if (!organizationId) return;
    const channel = supabase
      .channel(`briefs-${organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "studio_brief_requests",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => fetchBriefs()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, fetchBriefs]);

  async function createBrief(
    brief: Omit<BriefRequest, "id" | "created_at" | "updated_at" | "asset_id" | "approved_by" | "approved_at" | "rejection_reason" | "status">
  ) {
    if (!organizationId) throw new Error("No organization");
    const { data, error: err } = await easelClient.create<BriefRequest>(
      "studio_brief_requests",
      {
        ...brief,
        organization_id: organizationId,
        status: "submitted",
      } as Record<string, unknown>
    );

    if (err || !data) throw err ? new Error(err) : new Error("Creation failed");
    await fetchBriefs();
    return data;
  }

  async function updateBrief(id: number, updates: Partial<BriefRequest>) {
    const { error: err } = await easelClient.updateWhere<BriefRequest>(
      "studio_brief_requests",
      { id, organization_id: organizationId || 0 },
      { ...updates, updated_at: new Date().toISOString() }
    );

    if (err) throw new Error(err);
    await fetchBriefs();
  }

  async function deleteBrief(id: number) {
    const { error: err } = await easelClient.delete("studio_brief_requests", id);
    if (err) throw new Error(err);
    await fetchBriefs();
  }

  async function approveBrief(
    id: number,
    approverId: string,
    assetTemplate?: {
      format?: string;
      campaign_id?: number;
      template_family?: string;
    }
  ): Promise<{ brief: BriefRequest; assetId: number | null }> {
    if (!organizationId) throw new Error("No organization");

    // Get the brief
    const { data: brief } = await easelClient.get<BriefRequest>("studio_brief_requests", id);
    if (!brief) throw new Error("Brief not found");

    // Create a draft asset from the brief
    const { data: asset, error: assetErr } = await AssetService.createAsset({
      organization_id: organizationId,
      title: brief.title,
      format: assetTemplate?.format || brief.format_requested || "feed",
      campaign_id: assetTemplate?.campaign_id || brief.campaign_id || undefined,
      template_family: assetTemplate?.template_family || "feed",
      pipeline_stage: "draft",
    });

    if (assetErr || !asset) {
      // Still approve the brief but without creating asset
      await updateBrief(id, {
        status: "approved",
        approved_by: approverId,
        approved_at: new Date().toISOString(),
      });
      return { brief: { ...brief, status: "approved" } as BriefRequest, assetId: null };
    }

    // Link the asset to the brief
    await easelClient.updateWhere<BriefRequest>(
      "studio_brief_requests",
      { id },
      {
        status: "approved",
        asset_id: asset.id,
        approved_by: approverId,
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    );

    await fetchBriefs();

    // Fire workflow engine for brief approval
    try {
      const { runWorkflowEngine } = await import("@/lib/workflowEngine");
      await runWorkflowEngine(organizationId, {
        type: "brief_approved",
        briefId: String(id),
        assetId: String(asset.id),
        assetName: brief.title,
        actorId: approverId,
      });
    } catch {
      // Ignore workflow failures
    }

    return {
      brief: { ...brief, status: "approved", asset_id: asset.id } as BriefRequest,
      assetId: asset.id,
    };
  }

  async function rejectBrief(id: number, reason: string, approverId: string) {
    await updateBrief(id, {
      status: "rejected",
      rejection_reason: reason,
      approved_by: approverId,
      approved_at: new Date().toISOString(),
    });
  }

  function getBriefsByStatus(status: BriefStatus | "all") {
    if (status === "all") return briefs;
    return briefs.filter((b) => b.status === status);
  }

  const briefCounts = {
    submitted: briefs.filter((b) => b.status === "submitted").length,
    in_progress: briefs.filter((b) => b.status === "in_progress").length,
    approved: briefs.filter((b) => b.status === "approved").length,
    rejected: briefs.filter((b) => b.status === "rejected").length,
    completed: briefs.filter((b) => b.status === "completed").length,
    total: briefs.length,
  };

  return {
    briefs,
    loading,
    error,
    briefCounts,
    refresh: fetchBriefs,
    createBrief,
    updateBrief,
    deleteBrief,
    approveBrief,
    rejectBrief,
    getBriefsByStatus,
  };
}