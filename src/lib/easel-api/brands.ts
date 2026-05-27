import { easelClient } from "./client";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type {
  EaselBrandRulebook,
  EaselBrandConfig,
  ApiResult,
  ApiListResult,
} from "./types";

const HTTP_ENABLED = easelApiConfig.isBrandsHttp;

export const BrandService = {
  // === Brand Rulebooks ===

  async getBrandRulebook(
    orgId: number
  ): Promise<ApiResult<EaselBrandRulebook>> {
    if (HTTP_ENABLED) {
      return getBrandRulebookHttp(orgId);
    }

    const { data } = await easelClient.list<EaselBrandRulebook>(
      "studio_brand_rulebooks",
      { eq: { organization_id: orgId }, limit: 1 }
    );
    return { data: data[0] || null, error: null };
  },

  async createBrandRulebook(
    rulebook: Partial<EaselBrandRulebook>
  ): Promise<ApiResult<EaselBrandRulebook>> {
    if (HTTP_ENABLED) {
      return createBrandRulebookHttp(rulebook);
    }

    return easelClient.create<EaselBrandRulebook>(
      "studio_brand_rulebooks",
      rulebook as Record<string, unknown>
    );
  },

  async updateBrandRulebook(
    orgId: number,
    data: Partial<EaselBrandRulebook>
  ): Promise<ApiResult<EaselBrandRulebook>> {
    if (HTTP_ENABLED) {
      return updateBrandRulebookHttp(orgId, data);
    }

    // Check if rulebook exists
    const { data: existing } = await easelClient.list<EaselBrandRulebook>(
      "studio_brand_rulebooks",
      { eq: { organization_id: orgId }, limit: 1 }
    );

    if (existing[0]) {
      return easelClient.update<EaselBrandRulebook>(
        "studio_brand_rulebooks",
        existing[0].id!,
        data as Record<string, unknown>
      );
    }
    return easelClient.create<EaselBrandRulebook>(
      "studio_brand_rulebooks",
      { ...data, organization_id: orgId } as Record<string, unknown>
    );
  },

  async saveBrandRulebook(
    orgId: number,
    data: Partial<EaselBrandRulebook>
  ): Promise<ApiResult<EaselBrandRulebook>> {
    return this.updateBrandRulebook(orgId, data);
  },

  // === Brand Configs ===

  async getBrandConfig(
    orgId: number
  ): Promise<ApiResult<EaselBrandConfig>> {
    if (HTTP_ENABLED) {
      return getBrandConfigHttp(orgId);
    }

    const { data } = await easelClient.list<EaselBrandConfig>(
      "studio_brand_configs",
      { eq: { organization_id: orgId }, limit: 1 }
    );
    return { data: data[0] || null, error: null };
  },

  async updateBrandConfig(
    orgId: number,
    data: Partial<EaselBrandConfig>
  ): Promise<ApiResult<EaselBrandConfig>> {
    if (HTTP_ENABLED) {
      return updateBrandConfigHttp(orgId, data);
    }

    const { data: existing } = await easelClient.list<EaselBrandConfig>(
      "studio_brand_configs",
      { eq: { organization_id: orgId }, limit: 1 }
    );

    if (existing[0]) {
      return easelClient.update<EaselBrandConfig>(
        "studio_brand_configs",
        existing[0].id,
        data as Record<string, unknown>
      );
    }
    return easelClient.create<EaselBrandConfig>(
      "studio_brand_configs",
      { ...data, organization_id: orgId } as Record<string, unknown>
    );
  },

  // === Brand Autopilot ===

  async getPerformanceInsights(
    orgId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    if (HTTP_ENABLED) {
      return getPerformanceInsightsHttp(orgId);
    }

    return easelClient.list("studio_performance_metrics", {
      eq: { organization_id: orgId },
      orderColumn: "created_at",
      orderAscending: false,
      limit: 100,
    });
  },
};

// ── HTTP implementations ──

async function getBrandRulebookHttp(
  orgId: number
): Promise<ApiResult<EaselBrandRulebook>> {
  try {
    const result = await apiFetch<ApiResult<EaselBrandRulebook>>(
      `/v1/brands/rulebook?organizationId=${orgId}`
    );
    return result;
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function createBrandRulebookHttp(
  rulebook: Partial<EaselBrandRulebook>
): Promise<ApiResult<EaselBrandRulebook>> {
  try {
    const result = await apiFetch<ApiResult<EaselBrandRulebook>>(
      "/v1/brands/rulebook",
      { method: "POST", body: rulebook }
    );
    return result;
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function updateBrandRulebookHttp(
  orgId: number,
  data: Partial<EaselBrandRulebook>
): Promise<ApiResult<EaselBrandRulebook>> {
  try {
    const result = await apiFetch<ApiResult<EaselBrandRulebook>>(
      `/v1/brands/rulebook?organizationId=${orgId}`,
      { method: "PATCH", body: data }
    );
    return result;
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function getBrandConfigHttp(
  orgId: number
): Promise<ApiResult<EaselBrandConfig>> {
  try {
    const result = await apiFetch<ApiResult<EaselBrandConfig>>(
      `/v1/brands/config?organizationId=${orgId}`
    );
    return result;
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function updateBrandConfigHttp(
  orgId: number,
  data: Partial<EaselBrandConfig>
): Promise<ApiResult<EaselBrandConfig>> {
  try {
    const result = await apiFetch<ApiResult<EaselBrandConfig>>(
      `/v1/brands/config?organizationId=${orgId}`,
      { method: "PATCH", body: data }
    );
    return result;
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function getPerformanceInsightsHttp(
  orgId: number
): Promise<ApiListResult<Record<string, unknown>>> {
  try {
    const result = await apiFetch<ApiListResult<Record<string, unknown>>>(
      `/v1/brands/performance-insights?organizationId=${orgId}`
    );
    return result;
  } catch (err) {
    return { data: [], error: err instanceof Error ? err.message : "Network request failed" };
  }
}