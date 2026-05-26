import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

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
    const { data, error: err } = await supabase
      .from("studio_brief_requests")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    if (err) {
      setError(err.message);
    } else {
      setBriefs((data || []) as BriefRequest[]);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchBriefs();
  }, [fetchBriefs]);

  // Realtime subscription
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
    const { data, error: err } = await supabase
      .from("studio_brief_requests")
      .insert({
        ...brief,
        organization_id: organizationId,
        status: "submitted",
      })
      .select()
      .single();

    if (err) throw err;
    await fetchBriefs();
    return data as BriefRequest;
  }

  async function updateBrief(id: number, updates: Partial<BriefRequest>) {
    const { error: err } = await supabase
      .from("studio_brief_requests")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("organization_id", organizationId || 0);

    if (err) throw err;
    await fetchBriefs();
  }

  async function deleteBrief(id: number) {
    const { error: err } = await supabase
      .from("studio_brief_requests")
      .delete()
      .eq("id", id)
      .eq("organization_id", organizationId || 0);

    if (err) throw err;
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

    // Get the brief first
    const { data: brief } = await supabase
      .from("studio_brief_requests")
      .select("*")
      .eq("id", id)
      .single();

    if (!brief) throw new Error("Brief not found");

    // Create a draft asset from the brief
    const { data: asset, error: assetErr } = await supabase
      .from("studio_assets")
      .insert({
        organization_id: organizationId,
        title: brief.title,
        format: assetTemplate?.format || brief.format_requested || "feed",
        campaign_id: assetTemplate?.campaign_id || brief.campaign_id || null,
        template_family: assetTemplate?.template_family || "feed",
        copy_headline: brief.title,
        copy_subline: brief.description || "",
        pipeline_stage: "draft",
        approval_status: "pending",
        quality_status: "draft",
        version_number: 1,
        locked_fields: [],
        item_images: [],
      })
      .select("id")
      .single();

    if (assetErr) {
      // Still approve the brief but without creating asset
      await updateBrief(id, {
        status: "approved",
        approved_by: approverId,
        approved_at: new Date().toISOString(),
      });
      return { brief: { ...brief, status: "approved" } as BriefRequest, assetId: null };
    }

    // Link the asset to the brief
    await supabase
      .from("studio_brief_requests")
      .update({
        status: "approved",
        asset_id: asset.id,
        approved_by: approverId,
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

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