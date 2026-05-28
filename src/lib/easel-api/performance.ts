import { apiFetch } from "./http";
import type { ApiListResult, ApiResult } from "./types";

export interface PerformanceMetricRecord {
  id: number;
  organization_id: number;
  asset_id: number;
  connector_id: number | null;
  metric_date: string;
  impressions: number;
  clicks: number;
  engagements: number;
  conversions: number;
  spend: number;
  revenue: number;
  reach: number;
  video_views: number;
  avg_watch_time_seconds: number;
  ctr: number;
  cpc: number;
  roas: number;
  source: string;
  created_at: string;
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const PerformanceService = {
  async getMetrics(orgId: string | number, filters: { assetId?: number; connectorId?: number; startDate?: string; endDate?: string; limit?: number } = {}): Promise<ApiListResult<PerformanceMetricRecord>> {
    try {
      const qs = new URLSearchParams({ organizationId: String(orgId) });
      if (filters.assetId) qs.set("asset_id", String(filters.assetId));
      if (filters.connectorId) qs.set("connector_id", String(filters.connectorId));
      if (filters.startDate) qs.set("startDate", filters.startDate);
      if (filters.endDate) qs.set("endDate", filters.endDate);
      if (filters.limit) qs.set("limit", String(filters.limit));
      const result = await apiFetch<ApiListResult<PerformanceMetricRecord>>(`/v1/performance-metrics?${qs.toString()}`);
      let data = result.data || [];
      if (filters.assetId) data = data.filter((row) => row.asset_id === filters.assetId);
      if (filters.connectorId) data = data.filter((row) => row.connector_id === filters.connectorId);
      if (filters.startDate) data = data.filter((row) => row.metric_date >= filters.startDate!);
      if (filters.endDate) data = data.filter((row) => row.metric_date <= filters.endDate!);
      data = data.sort((a, b) => String(b.metric_date).localeCompare(String(a.metric_date)));
      if (filters.limit) data = data.slice(0, filters.limit);
      return { ...result, data };
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async addMetric(metric: Omit<PerformanceMetricRecord, "id" | "created_at">): Promise<ApiResult<PerformanceMetricRecord>> {
    try {
      return await apiFetch<ApiResult<PerformanceMetricRecord>>("/v1/performance-metrics", { method: "POST", body: metric });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async addMetrics(metrics: Array<Omit<PerformanceMetricRecord, "id" | "created_at">>): Promise<ApiListResult<PerformanceMetricRecord>> {
    const created: PerformanceMetricRecord[] = [];
    for (const metric of metrics) {
      const result = await this.addMetric(metric);
      if (result.error) return { data: created, error: result.error };
      if (result.data) created.push(result.data);
    }
    return { data: created, count: created.length, error: null };
  },
};
