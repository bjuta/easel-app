import { apiFetch } from "./http";
import type {
  EaselBrandRulebook,
  EaselBrandConfig,
  ApiResult,
  ApiListResult,
} from "./types";

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const BrandService = {
  // === Brand Rulebooks ===

  async getBrandRulebook(
    orgId: number | string
  ): Promise<ApiResult<EaselBrandRulebook>> {
    try {
      const result = await apiFetch<ApiResult<EaselBrandRulebook>>(
        `/v1/brands/rulebook?organizationId=${encodeURIComponent(String(orgId))}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createBrandRulebook(
    rulebook: Partial<EaselBrandRulebook>
  ): Promise<ApiResult<EaselBrandRulebook>> {
    try {
      const result = await apiFetch<ApiResult<EaselBrandRulebook>>(
        "/v1/brands/rulebook",
        { method: "POST", body: rulebook }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateBrandRulebook(
    orgId: number | string,
    data: Partial<EaselBrandRulebook>
  ): Promise<ApiResult<EaselBrandRulebook>> {
    try {
      const result = await apiFetch<ApiResult<EaselBrandRulebook>>(
        `/v1/brands/rulebook?organizationId=${encodeURIComponent(String(orgId))}`,
        { method: "PATCH", body: data }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async saveBrandRulebook(
    orgId: number | string,
    data: Partial<EaselBrandRulebook>
  ): Promise<ApiResult<EaselBrandRulebook>> {
    return this.updateBrandRulebook(orgId, data);
  },

  // === Brand Configs ===

  async getBrandConfig(
    orgId: number | string
  ): Promise<ApiResult<EaselBrandConfig>> {
    try {
      const result = await apiFetch<ApiResult<EaselBrandConfig>>(
        `/v1/brands/config?organizationId=${encodeURIComponent(String(orgId))}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateBrandConfig(
    orgId: number | string,
    data: Partial<EaselBrandConfig>
  ): Promise<ApiResult<EaselBrandConfig>> {
    try {
      const result = await apiFetch<ApiResult<EaselBrandConfig>>(
        `/v1/brands/config?organizationId=${encodeURIComponent(String(orgId))}`,
        { method: "PATCH", body: data }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Brand Autopilot ===

  async getPerformanceInsights(
    orgId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      const result = await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/brands/performance-insights?organizationId=${encodeURIComponent(String(orgId))}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },
};