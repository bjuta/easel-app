import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useBrandConfig } from "@/contexts/BrandConfigContext";

export interface PipelineAsset {
  id: number;
  title: string;
  image_url: string | null;
  format: string | null;
  pipeline_stage: string;
  approval_status: string | null;
  campaign_id: number | null;
  campaign_name: string | null;
  assigned_to: string | null;
  created_at: string;
  published_at: string | null;
  updated_at: string;
}

export type PipelineStage = "draft" | "in_review" | "approved" | "published" | "archived";

export const STAGE_CONFIG: Record<PipelineStage, { label: string; color: string; bg: string; border: string }> = {
  draft: { label: "Draft", color: "text-slate-700", bg: "bg-slate-50", border: "border-slate-200" },
  in_review: { label: "In Review", color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200" },
  approved: { label: "Approved", color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200" },
  published: { label: "Published", color: "text-sky-700", bg: "bg-sky-50", border: "border-sky-200" },
  archived: { label: "Archived", color: "text-stone-500", bg: "bg-stone-50", border: "border-stone-200" },
};

export const STAGE_ORDER: PipelineStage[] = ["draft", "in_review", "approved", "published", "archived"];

export function usePipelineAssets(organizationId: number | null) {
  const [assets, setAssets] = useState<PipelineAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<{ id: number; name: string }[]>([]);

  const fetchAssets = useCallback(async () => {
    if (!organizationId) {
      setAssets([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from("studio_assets")
      .select("id, title, image_url, format, pipeline_stage, approval_status, campaign_id, assigned_to, created_at, published_at, updated_at, studio_campaigns(name)")
      .eq("organization_id", organizationId)
      .order("updated_at", { ascending: false })
      .limit(500);

    if (err) {
      setError(err.message);
    } else {
      const mapped = (data || []).map((a: Record<string, unknown>) => ({
        id: a.id as number,
        title: (a.title as string) || "Untitled",
        image_url: (a.image_url as string) || null,
        format: (a.format as string) || null,
        pipeline_stage: (a.pipeline_stage as string) || "draft",
        approval_status: (a.approval_status as string) || null,
        campaign_id: (a.campaign_id as number) || null,
        campaign_name: (a as Record<string, unknown>).studio_campaigns?.name as string || null,
        assigned_to: (a.assigned_to as string) || null,
        created_at: a.created_at as string,
        published_at: (a.published_at as string) || null,
        updated_at: a.updated_at as string,
      })) as PipelineAsset[];
      setAssets(mapped);
    }
    setLoading(false);
  }, [organizationId]);

  const fetchCampaigns = useCallback(async () => {
    if (!organizationId) return;
    const { data } = await supabase
      .from("studio_campaigns")
      .select("id, name")
      .eq("organization_id", organizationId)
      .order("name");
    if (data) {
      setCampaigns(data as { id: number; name: string }[]);
    }
  }, [organizationId]);

  useEffect(() => {
    fetchAssets();
    fetchCampaigns();
  }, [fetchAssets, fetchCampaigns]);

  // Realtime subscription for asset updates
  useEffect(() => {
    if (!organizationId) return;
    const channel = supabase
      .channel(`pipeline-assets-${organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "studio_assets",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          fetchAssets();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "studio_assets",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          fetchAssets();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, fetchAssets]);

  async function moveAsset(assetId: number, newStage: PipelineStage) {
    const updates: Record<string, unknown> = { pipeline_stage: newStage };
    if (newStage === "published" && !assets.find((a) => a.id === assetId)?.published_at) {
      updates.published_at = new Date().toISOString();
    }
    if (newStage !== "published") {
      updates.published_at = null;
    }

    const { error: err } = await supabase
      .from("studio_assets")
      .update(updates)
      .eq("id", assetId)
      .eq("organization_id", organizationId || 0);

    if (!err) {
      setAssets((prev) =>
        prev.map((a) =>
          a.id === assetId
            ? { ...a, pipeline_stage: newStage, published_at: updates.published_at as string | null }
            : a
        )
      );
    }
    return !err;
  }

  return {
    assets,
    loading,
    error,
    campaigns,
    refresh: fetchAssets,
    moveAsset,
  };
}