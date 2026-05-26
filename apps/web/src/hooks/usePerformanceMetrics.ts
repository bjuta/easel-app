import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export interface PerformanceMetric {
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

export interface AssetPerformanceSummary {
  asset_id: number;
  asset_title: string;
  total_impressions: number;
  total_clicks: number;
  total_engagements: number;
  total_conversions: number;
  total_spend: number;
  total_revenue: number;
  avg_ctr: number;
  avg_roas: number;
  channel_count: number;
  days_tracked: number;
}

export interface ChannelPerformanceSummary {
  connector_id: number | null;
  channel_key: string | null;
  channel_label: string;
  total_impressions: number;
  total_clicks: number;
  total_engagements: number;
  total_revenue: number;
  avg_ctr: number;
  avg_cpc: number;
  avg_roas: number;
  asset_count: number;
}

export function usePerformanceMetrics(organizationId: number | null) {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [assetSummaries, setAssetSummaries] = useState<AssetPerformanceSummary[]>([]);
  const [channelSummaries, setChannelSummaries] = useState<ChannelPerformanceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = useCallback(async (filters?: {
    assetId?: number;
    connectorId?: number;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }) => {
    if (!organizationId) {
      setMetrics([]);
      setAssetSummaries([]);
      setChannelSummaries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    let query = supabase
      .from("studio_performance_metrics")
      .select("*")
      .eq("organization_id", organizationId);

    if (filters?.assetId) query = query.eq("asset_id", filters.assetId);
    if (filters?.connectorId) query = query.eq("connector_id", filters.connectorId);
    if (filters?.startDate) query = query.gte("metric_date", filters.startDate);
    if (filters?.endDate) query = query.lte("metric_date", filters.endDate);

    query = query.order("metric_date", { ascending: false });
    if (filters?.limit) query = query.limit(filters.limit);

    const { data, error: err } = await query;

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    const rows = (data || []) as PerformanceMetric[];
    setMetrics(rows);

    // Compute asset summaries
    const assetMap = new Map<number, AssetPerformanceSummary & { ctrSum: number; roasSum: number; dates: Set<string> }>();
    const channelMap = new Map<string, ChannelPerformanceSummary & { ctrSum: number; cpcSum: number; roasSum: number; assetIds: Set<number> }>();

    for (const row of rows) {
      // Asset summary
      if (!assetMap.has(row.asset_id)) {
        assetMap.set(row.asset_id, {
          asset_id: row.asset_id,
          asset_title: "", // filled later
          total_impressions: 0,
          total_clicks: 0,
          total_engagements: 0,
          total_conversions: 0,
          total_spend: 0,
          total_revenue: 0,
          avg_ctr: 0,
          avg_roas: 0,
          channel_count: 0,
          days_tracked: 0,
          ctrSum: 0,
          roasSum: 0,
          dates: new Set(),
        });
      }
      const a = assetMap.get(row.asset_id)!;
      a.total_impressions += row.impressions || 0;
      a.total_clicks += row.clicks || 0;
      a.total_engagements += row.engagements || 0;
      a.total_conversions += row.conversions || 0;
      a.total_spend += row.spend || 0;
      a.total_revenue += row.revenue || 0;
      a.ctrSum += row.ctr || 0;
      a.roasSum += row.roas || 0;
      a.dates.add(row.metric_date);

      // Channel summary
      const chKey = row.connector_id ? String(row.connector_id) : "organic";
      if (!channelMap.has(chKey)) {
        channelMap.set(chKey, {
          connector_id: row.connector_id,
          channel_key: null,
          channel_label: row.connector_id ? "Channel" : "Organic / Direct",
          total_impressions: 0,
          total_clicks: 0,
          total_engagements: 0,
          total_revenue: 0,
          avg_ctr: 0,
          avg_cpc: 0,
          avg_roas: 0,
          asset_count: 0,
          ctrSum: 0,
          cpcSum: 0,
          roasSum: 0,
          assetIds: new Set(),
        });
      }
      const c = channelMap.get(chKey)!;
      c.total_impressions += row.impressions || 0;
      c.total_clicks += row.clicks || 0;
      c.total_engagements += row.engagements || 0;
      c.total_revenue += row.revenue || 0;
      c.ctrSum += row.ctr || 0;
      c.cpcSum += row.cpc || 0;
      c.roasSum += row.roas || 0;
      c.assetIds.add(row.asset_id);
    }

    // Fetch asset titles
    const assetIds = Array.from(assetMap.keys());
    if (assetIds.length > 0) {
      const { data: assets } = await supabase
        .from("studio_assets")
        .select("id, title")
        .in("id", assetIds);
      for (const asset of assets || []) {
        const a = assetMap.get(asset.id);
        if (a) a.asset_title = asset.title || "Untitled Asset";
      }
    }

    // Fetch connector labels
    const connectorIds = Array.from(channelMap.values())
      .filter((c) => c.connector_id)
      .map((c) => c.connector_id!);
    if (connectorIds.length > 0) {
      const { data: connectors } = await supabase
        .from("studio_publish_connectors")
        .select("id, channel_key, display_name")
        .in("id", connectorIds);
      for (const conn of connectors || []) {
        const c = channelMap.get(String(conn.id));
        if (c) {
          c.channel_key = conn.channel_key;
          c.channel_label = conn.display_name || conn.channel_key || "Channel";
        }
      }
    }

    // Finalize averages
    const assetSums: AssetPerformanceSummary[] = [];
    for (const a of assetMap.values()) {
      const count = a.dates.size || 1;
      assetSums.push({
        ...a,
        avg_ctr: a.ctrSum / count,
        avg_roas: a.roasSum / count,
        channel_count: new Set(rows.filter((r) => r.asset_id === a.asset_id).map((r) => r.connector_id)).size,
        days_tracked: a.dates.size,
      });
    }

    const channelSums: ChannelPerformanceSummary[] = [];
    for (const c of channelMap.values()) {
      const count = c.assetIds.size || 1;
      channelSums.push({
        ...c,
        avg_ctr: c.ctrSum / count,
        avg_cpc: c.cpcSum / count,
        avg_roas: c.roasSum / count,
        asset_count: c.assetIds.size,
      });
    }

    setAssetSummaries(assetSums.sort((a, b) => b.total_revenue - a.total_revenue));
    setChannelSummaries(channelSums.sort((a, b) => b.total_revenue - a.total_revenue));
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  async function addMetric(metric: Omit<PerformanceMetric, "id" | "created_at" | "updated_at">) {
    if (!organizationId) throw new Error("No organization");
    const { error: err } = await supabase
      .from("studio_performance_metrics")
      .insert({ ...metric, organization_id: organizationId });

    if (err) throw err;
    await fetchMetrics();
  }

  async function simulateMetricsForAsset(assetId: number, days = 30) {
    if (!organizationId) throw new Error("No organization");

    // Get connectors for this org
    const { data: connectors } = await supabase
      .from("studio_publish_connectors")
      .select("id, channel_key")
      .eq("organization_id", organizationId)
      .eq("status", "connected");

    const connIds = (connectors || []).map((c) => c.id);
    if (connIds.length === 0) {
      // Simulate organic only
      connIds.push(-1);
    }

    const metrics: Omit<PerformanceMetric, "id" | "created_at" | "updated_at">[] = [];
    const now = new Date();

    for (let d = 0; d < days; d++) {
      const date = new Date(now);
      date.setDate(date.getDate() - d);
      const dateStr = date.toISOString().split("T")[0];

      for (const connId of connIds) {
        const baseImpressions = Math.floor(Math.random() * 5000) + 1000;
        const ctr = (Math.random() * 0.05) + 0.005;
        const clicks = Math.floor(baseImpressions * ctr);
        const engagements = Math.floor(clicks * (0.3 + Math.random() * 0.4));
        const conversions = Math.floor(engagements * (0.02 + Math.random() * 0.08));
        const spend = Math.floor(Math.random() * 100) + 20;
        const revenue = conversions * (Math.floor(Math.random() * 50) + 30);
        const roas = spend > 0 ? revenue / spend : 0;

        metrics.push({
          organization_id: organizationId,
          asset_id: assetId,
          connector_id: connId === -1 ? null : connId,
          metric_date: dateStr,
          impressions: baseImpressions,
          clicks,
          engagements,
          conversions,
          spend,
          revenue,
          reach: Math.floor(baseImpressions * 0.7),
          video_views: Math.floor(baseImpressions * 0.15),
          avg_watch_time_seconds: Math.floor(Math.random() * 30) + 5,
          ctr,
          cpc: clicks > 0 ? spend / clicks : 0,
          roas,
          source: "simulated",
        });
      }
    }

    const { error: err } = await supabase
      .from("studio_performance_metrics")
      .insert(metrics);

    if (err) throw err;
    await fetchMetrics();
  }

  return {
    metrics,
    assetSummaries,
    channelSummaries,
    loading,
    error,
    refresh: fetchMetrics,
    addMetric,
    simulateMetricsForAsset,
  };
}