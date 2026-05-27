import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { AssetService, CampaignService } from "@/lib/easel-api";
import type { EaselCampaign } from "@/lib/easel-api";
import type { PipelineStage as EaselPipelineStage } from "@/lib/easel-api/types";

export interface PipelineAsset {
  id: number;
  title: string;
  image_url: string | null;
  format: string | null;
  pipeline_stage: PipelineStage;
  approval_status: string | null;
  campaign_id: number | null;
  campaign_name: string | null;
  assigned_to: string | null;
  created_at: string;
  published_at: string | null;
  updated_at: string;
}

export type PipelineStage = "draft" | "in_review" | "approved" | "published" | "archived";
const toApiStage = (stage: PipelineStage): EaselPipelineStage => {
  if (stage === "in_review") return "review";
  if (stage === "published") return "exported";
  return stage;
};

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

    const { data, error: err } = await AssetService.getAssets(organizationId, { limit: 500 });

    if (err) {
      setError(err);
    } else {
      // Fetch campaign names separately
      const { data: campaignsData } = await CampaignService.getCampaigns(organizationId);
      const campaignMap = new Map<number, string>();
      (campaignsData || []).forEach((c: EaselCampaign) => campaignMap.set(c.id, c.name));

      const mapped = (data || []).map((a) => {
        const raw = a as unknown as Record<string, unknown>;
        return {
        id: a.id,
        title: a.title || "Untitled",
        image_url: (typeof raw.image_url === "string" ? raw.image_url : null),
        format: typeof raw.format === "string" ? raw.format : null,
        pipeline_stage: a.pipeline_stage || "draft",
        approval_status: a.approval_status || null,
        campaign_id: a.campaign_id || null,
        campaign_name: a.campaign_id ? campaignMap.get(a.campaign_id) || null : null,
        assigned_to: a.assigned_to || null,
        created_at: a.created_at || "",
        published_at: typeof raw.published_at === "string" ? raw.published_at : null,
        updated_at: a.updated_at || "",
      }}) as PipelineAsset[];
      setAssets(mapped);
    }
    setLoading(false);
  }, [organizationId]);

  const fetchCampaigns = useCallback(async () => {
    if (!organizationId) return;
    const { data } = await CampaignService.getCampaigns(organizationId);
    if (data) {
      setCampaigns(data.map((c: EaselCampaign) => ({ id: c.id, name: c.name })));
    }
  }, [organizationId]);

  useEffect(() => {
    fetchAssets();
    fetchCampaigns();
  }, [fetchAssets, fetchCampaigns]);

  // Realtime subscription for asset updates (keeps supabase for realtime)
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
    const { error: err } = await AssetService.moveToPipelineStage(assetId, toApiStage(newStage));

    if (!err) {
      setAssets((prev) =>
        prev.map((a) =>
          a.id === assetId
            ? { ...a, pipeline_stage: newStage }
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
