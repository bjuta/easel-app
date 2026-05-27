import { easelClient } from "./client";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type {
  EaselCampaign,
  EaselAsset,
  ApiResult,
  ApiListResult,
} from "./types";

export const CampaignService = {
  // === Campaigns ===

  async getCampaigns(
    orgId: number
  ): Promise<ApiListResult<EaselCampaign>> {
    if (easelApiConfig.isCampaignsHttp) {
      try {
        return await apiFetch<ApiListResult<EaselCampaign>>(
          `/v1/campaigns?organizationId=${orgId}`
        );
      } catch {
        return { data: [], error: "Could not load campaigns.", count: 0 };
      }
    }

    return easelClient.list<EaselCampaign>("studio_campaigns", {
      eq: { organization_id: orgId },
      orderColumn: "updated_at",
      orderAscending: false,
    });
  },

  async getCampaign(
    campaignId: number
  ): Promise<ApiResult<EaselCampaign>> {
    if (easelApiConfig.isCampaignsHttp) {
      try {
        return await apiFetch<ApiResult<EaselCampaign>>(`/v1/campaigns/${campaignId}`);
      } catch {
        return { data: null, error: "Could not load campaign." };
      }
    }

    return easelClient.get<EaselCampaign>("studio_campaigns", campaignId);
  },

  async createCampaign(data: {
    organization_id: number;
    name: string;
    description?: string;
    status?: string;
  }): Promise<ApiResult<EaselCampaign>> {
    if (easelApiConfig.isCampaignsHttp) {
      try {
        return await apiFetch<ApiResult<EaselCampaign>>("/v1/campaigns", {
          method: "POST",
          body: {
            ...data,
            status: data.status || "draft",
            brief_approval_status: "draft",
          },
        });
      } catch {
        return { data: null, error: "Could not save campaign." };
      }
    }

    return easelClient.create<EaselCampaign>("studio_campaigns", {
      ...data,
      status: data.status || "draft",
      brief_approval_status: "draft",
    });
  },

  async updateCampaign(
    campaignId: number,
    data: Partial<EaselCampaign>
  ): Promise<ApiResult<EaselCampaign>> {
    if (easelApiConfig.isCampaignsHttp) {
      try {
        return await apiFetch<ApiResult<EaselCampaign>>(`/v1/campaigns/${campaignId}`, {
          method: "PATCH",
          body: data,
        });
      } catch {
        return { data: null, error: "Could not save campaign." };
      }
    }

    return easelClient.update<EaselCampaign>(
      "studio_campaigns",
      campaignId,
      data as Record<string, unknown>
    );
  },

  async deleteCampaign(campaignId: number): Promise<ApiResult<null>> {
    if (easelApiConfig.isCampaignsHttp) {
      try {
        const result = await apiFetch<ApiResult<{ success: boolean }>>(
          `/v1/campaigns/${campaignId}`,
          { method: "DELETE" }
        );
        return { data: result.data ? null : null, error: result.error };
      } catch {
        return { data: null, error: "Could not delete campaign." };
      }
    }

    return easelClient.delete("studio_campaigns", campaignId);
  },

  // === Brief ===

  async updateCampaignBrief(
    campaignId: number,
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
    if (easelApiConfig.isCampaignsHttp) {
      try {
        return await apiFetch<ApiResult<EaselCampaign>>(`/v1/campaigns/${campaignId}/brief`, {
          method: "PATCH",
          body: briefData,
        });
      } catch {
        return { data: null, error: "Could not update campaign brief." };
      }
    }

    return easelClient.update<EaselCampaign>(
      "studio_campaigns",
      campaignId,
      briefData as Record<string, unknown>
    );
  },

  async approveBrief(
    campaignId: number
  ): Promise<ApiResult<EaselCampaign>> {
    return easelClient.update<EaselCampaign>(
      "studio_campaigns",
      campaignId,
      { brief_approval_status: "approved" }
    );
  },

  async requestBriefRevision(
    campaignId: number
  ): Promise<ApiResult<EaselCampaign>> {
    return easelClient.update<EaselCampaign>(
      "studio_campaigns",
      campaignId,
      { brief_approval_status: "needs_revision" }
    );
  },

  // === Campaign Assets ===

  async getCampaignAssets(
    campaignId: number
  ): Promise<ApiListResult<EaselAsset>> {
    return easelClient.list<EaselAsset>("studio_assets", {
      eq: { campaign_id: campaignId },
      orderColumn: "updated_at",
      orderAscending: false,
    });
  },

  async addAssetToCampaign(
    assetId: number,
    campaignId: number
  ): Promise<ApiResult<EaselAsset>> {
    return easelClient.update<EaselAsset>("studio_assets", assetId, {
      campaign_id: campaignId,
    });
  },

  // === Belief Paths ===

  async getBeliefPaths(
    campaignId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("studio_campaign_belief_paths", {
      eq: { campaign_id: campaignId },
      orderColumn: "sort_order",
      orderAscending: true,
    });
  },

  async getCTAs(
    campaignId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("studio_campaign_ctas", {
      eq: { campaign_id: campaignId },
    });
  },

  // === Strategy Graph ===

  async getStrategyNodes(
    campaignId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("studio_campaign_strategy_nodes", {
      eq: { campaign_id: campaignId },
      orderColumn: "sort_order",
      orderAscending: true,
    });
  },

  async getStrategyEdges(
    campaignId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("studio_campaign_strategy_edges", {
      eq: { campaign_id: campaignId },
    });
  },

  // === Message Architecture ===

  async getMessagePillars(
    campaignId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("studio_campaign_message_pillars", {
      eq: { campaign_id: campaignId },
      orderColumn: "sort_order",
      orderAscending: true,
    });
  },

  async getMessageRules(
    campaignId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("studio_campaign_message_rules", {
      eq: { campaign_id: campaignId },
    });
  },
};
