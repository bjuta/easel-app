import { apiFetch } from "./http";
import type {
  EaselCampaign,
  EaselAsset,
  ApiResult,
  ApiListResult,
} from "./types";

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const CampaignService = {
  // === Campaigns ===

  async getCampaigns(
    orgId: number | string
  ): Promise<ApiListResult<EaselCampaign>> {
    try {
      return await apiFetch<ApiListResult<EaselCampaign>>(
        `/v1/campaigns?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getCampaign(
    campaignId: number | string
  ): Promise<ApiResult<EaselCampaign>> {
    try {
      return await apiFetch<ApiResult<EaselCampaign>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}`
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createCampaign(data: {
    organization_id: number | string;
    name: string;
    description?: string;
    status?: string;
  }): Promise<ApiResult<EaselCampaign>> {
    try {
      return await apiFetch<ApiResult<EaselCampaign>>("/v1/campaigns", {
        method: "POST",
        body: {
          ...data,
          status: data.status || "draft",
          brief_approval_status: "draft",
        },
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateCampaign(
    campaignId: number | string,
    data: Partial<EaselCampaign>
  ): Promise<ApiResult<EaselCampaign>> {
    try {
      return await apiFetch<ApiResult<EaselCampaign>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteCampaign(campaignId: number | string): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Brief ===

  async updateCampaignBrief(
    campaignId: number | string,
    briefData: {
      objective?: string;
      target_audience?: string;
      positioning?: string;
      proof_points?: string;
      tone?: string;
      campaign_cta?: string;
      offers?: string;
      required_formats?: string[];
      design_schools?: string[];
      brand_rules?: string;
      source_material?: string;
      output_families?: Record<string, unknown>[];
    }
  ): Promise<ApiResult<EaselCampaign>> {
    try {
      return await apiFetch<ApiResult<EaselCampaign>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}/brief`,
        { method: "PATCH", body: briefData }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async approveBrief(
    campaignId: number | string
  ): Promise<ApiResult<EaselCampaign>> {
    return this.updateCampaign(campaignId, { brief_approval_status: "approved" });
  },

  async requestBriefRevision(
    campaignId: number | string
  ): Promise<ApiResult<EaselCampaign>> {
    return this.updateCampaign(campaignId, { brief_approval_status: "needs_revision" });
  },

  // === Campaign Assets ===

  async getCampaignAssets(
    campaignId: number | string
  ): Promise<ApiListResult<EaselAsset>> {
    try {
      return await apiFetch<ApiListResult<EaselAsset>>(
        `/v1/assets?campaignId=${encodeURIComponent(String(campaignId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async addAssetToCampaign(
    assetId: number | string,
    campaignId: number | string
  ): Promise<ApiResult<EaselAsset>> {
    try {
      return await apiFetch<ApiResult<EaselAsset>>(
        `/v1/assets/${encodeURIComponent(String(assetId))}`,
        { method: "PATCH", body: { campaign_id: campaignId } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Belief Paths ===

  async getBeliefPaths(
    campaignId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}/belief-paths`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getCTAs(
    campaignId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}/ctas`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // === Strategy Graph ===

  async getStrategyNodes(
    campaignId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}/strategy-nodes`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getStrategyEdges(
    campaignId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}/strategy-edges`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // === Message Architecture ===

  async getMessagePillars(
    campaignId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}/message-pillars`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getMessageRules(
    campaignId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/campaigns/${encodeURIComponent(String(campaignId))}/message-rules`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },
};