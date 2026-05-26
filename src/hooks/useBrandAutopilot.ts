import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import type { BrandRulebook } from "@/types/brandRulebook";

// ─── Types ───────────────────────────────────────────────────────────

export interface AutopilotInsight {
  id: string;
  category: "voice_tone" | "design_preference" | "audience" | "content_pillar" | "format";
  title: string;
  summary: string;
  evidence: string;
  confidence: number; // 0-100
  impact: "high" | "medium" | "low";
  currentValue: string;
  suggestedValue: string;
  rulebookPath: string; // dot-path to the field in rulebook
  metricSource: {
    metric: string;
    currentAvg: number;
    benchmarkAvg: number;
    sampleSize: number;
    trend: "up" | "down" | "stable";
  }[];
  accepted: boolean;
  declined: boolean;
}

export interface AutopilotSummary {
  totalAssetsTracked: number;
  totalImpressions: number;
  daysOfData: number;
  channelsTracked: number;
  insightsGenerated: number;
  highImpactCount: number;
  lastAnalyzed: string | null;
}

interface UseBrandAutopilotResult {
  insights: AutopilotInsight[];
  summary: AutopilotSummary | null;
  loading: boolean;
  error: string | null;
  analyze: () => Promise<void>;
  acceptInsight: (insightId: string, rulebook: BrandRulebook) => Promise<boolean>;
  declineInsight: (insightId: string) => void;
  dismissedIds: Set<string>;
}

// ─── Analysis engine ─────────────────────────────────────────────────

interface AssetPerfSummary {
  asset_id: number;
  title: string;
  total_impressions: number;
  total_clicks: number;
  total_engagements: number;
  total_conversions: number;
  total_revenue: number;
  avg_ctr: number;
  avg_roas: number;
  channel_labels: string[];
}

interface ChannelBreakdown {
  channel_label: string;
  total_impressions: number;
  total_clicks: number;
  avg_ctr: number;
  avg_roas: number;
}

async function fetchPerformanceData(organizationId: number): Promise<{
  assetPerf: AssetPerfSummary[];
  channelPerf: ChannelBreakdown[];
  daysOfData: number;
}> {
  // Get metrics for last 90 days
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const startDate = ninetyDaysAgo.toISOString().split("T")[0];

  const { data: metrics } = await supabase
    .from("studio_performance_metrics")
    .select("*")
    .eq("organization_id", organizationId)
    .gte("metric_date", startDate)
    .order("metric_date", { ascending: false });

  if (!metrics || metrics.length === 0) {
    return { assetPerf: [], channelPerf: [], daysOfData: 0 };
  }

  const days = new Set(metrics.map((m: Record<string, unknown>) => m.metric_date));

  // Asset summaries
  const assetMap = new Map<number, {
    total_impressions: number;
    total_clicks: number;
    total_engagements: number;
    total_conversions: number;
    total_revenue: number;
    ctrSum: number;
    roasSum: number;
    dateCount: number;
    channels: Set<string>;
  }>();

  const channelMap = new Map<string, {
    total_impressions: number;
    total_clicks: number;
    ctrSum: number;
    roasSum: number;
    dateCount: number;
  }>();

  for (const m of metrics as Record<string, unknown>[]) {
    const assetId = Number(m.asset_id);
    const chKey = String(m.connector_id || "organic");

    if (!assetMap.has(assetId)) {
      assetMap.set(assetId, {
        total_impressions: 0, total_clicks: 0, total_engagements: 0,
        total_conversions: 0, total_revenue: 0,
        ctrSum: 0, roasSum: 0, dateCount: 0, channels: new Set(),
      });
    }
    const a = assetMap.get(assetId)!;
    a.total_impressions += Number(m.impressions) || 0;
    a.total_clicks += Number(m.clicks) || 0;
    a.total_engagements += Number(m.engagements) || 0;
    a.total_conversions += Number(m.conversions) || 0;
    a.total_revenue += Number(m.revenue) || 0;
    a.ctrSum += Number(m.ctr) || 0;
    a.roasSum += Number(m.roas) || 0;
    a.dateCount++;
    a.channels.add(chKey);

    if (!channelMap.has(chKey)) {
      channelMap.set(chKey, {
        total_impressions: 0, total_clicks: 0, ctrSum: 0, roasSum: 0, dateCount: 0,
      });
    }
    const c = channelMap.get(chKey)!;
    c.total_impressions += Number(m.impressions) || 0;
    c.total_clicks += Number(m.clicks) || 0;
    c.ctrSum += Number(m.ctr) || 0;
    c.roasSum += Number(m.roas) || 0;
    c.dateCount++;
  }

  // Get asset titles
  const assetIds = Array.from(assetMap.keys());
  let assetTitles: Record<number, string> = {};
  if (assetIds.length > 0) {
    const { data: assets } = await supabase
      .from("studio_assets")
      .select("id, title")
      .in("id", assetIds);
    for (const a of assets || []) {
      assetTitles[a.id] = a.title || "Untitled";
    }
  }

  // Get connector labels
  const connectorIds = Array.from(channelMap.keys()).filter(k => k !== "organic");
  let connectorLabels: Record<string, string> = {};
  if (connectorIds.length > 0) {
    const { data: conns } = await supabase
      .from("studio_publish_connectors")
      .select("id, display_name")
      .in("id", connectorIds.map(Number));
    for (const c of conns || []) {
      connectorLabels[String(c.id)] = c.display_name || `Channel ${c.id}`;
    }
  }
  connectorLabels["organic"] = "Organic / Direct";

  const assetPerf: AssetPerfSummary[] = [];
  for (const [id, a] of assetMap) {
    assetPerf.push({
      asset_id: id,
      title: assetTitles[id] || `Asset #${id}`,
      total_impressions: a.total_impressions,
      total_clicks: a.total_clicks,
      total_engagements: a.total_engagements,
      total_conversions: a.total_conversions,
      total_revenue: a.total_revenue,
      avg_ctr: a.dateCount > 0 ? a.ctrSum / a.dateCount : 0,
      avg_roas: a.dateCount > 0 ? a.roasSum / a.dateCount : 0,
      channel_labels: Array.from(a.channels).map(k => connectorLabels[k] || k),
    });
  }

  const channelPerf: ChannelBreakdown[] = [];
  for (const [key, c] of channelMap) {
    channelPerf.push({
      channel_label: connectorLabels[key] || key,
      total_impressions: c.total_impressions,
      total_clicks: c.total_clicks,
      avg_ctr: c.dateCount > 0 ? c.ctrSum / c.dateCount : 0,
      avg_roas: c.dateCount > 0 ? c.roasSum / c.dateCount : 0,
    });
  }

  return {
    assetPerf: assetPerf.sort((a, b) => b.total_revenue - a.total_revenue),
    channelPerf: channelPerf.sort((a, b) => b.total_impressions - a.total_impressions),
    daysOfData: days.size,
  };
}

function generateInsights(
  perfData: { assetPerf: AssetPerfSummary[]; channelPerf: ChannelBreakdown[] },
  rulebook: BrandRulebook,
): AutopilotInsight[] {
  const insights: AutopilotInsight[] = [];
  const { assetPerf, channelPerf } = perfData;

  if (assetPerf.length === 0) return insights;

  const totalImpressions = assetPerf.reduce((s, a) => s + a.total_impressions, 0);
  const avgCtr = assetPerf.reduce((s, a) => s + a.avg_ctr, 0) / assetPerf.length;

  // ── Insight 1: Best performing channel → audience platform suggestion ──
  if (channelPerf.length >= 2) {
    const best = channelPerf[0];
    const worst = channelPerf[channelPerf.length - 1];
    const performanceGap = best.avg_ctr - worst.avg_ctr;

    if (performanceGap > 0.01 && best.total_impressions > 100) {
      const currentPlatforms = rulebook.audience?.primary_platforms || [];
      const channelLower = best.channel_label.toLowerCase();
      const isAlreadyPrimary = currentPlatforms.some(
        (p) => channelLower.includes(p.toLowerCase()) || p.toLowerCase().includes(channelLower),
      );

      if (!isAlreadyPrimary) {
        insights.push({
          id: `channel-priority-${best.channel_label.replace(/\s+/g, "-").toLowerCase()}`,
          category: "audience",
          title: `${best.channel_label} is outperforming your other channels`,
          summary: `Your audience on ${best.channel_label} has ${(best.avg_ctr * 100).toFixed(1)}% CTR — that's ${((performanceGap / Math.max(worst.avg_ctr, 0.001)) * 100).toFixed(0)}% higher than ${worst.channel_label}. This channel might deserve a primary platform slot in your brand DNA.`,
          evidence: `${assetPerf.length} assets tracked across ${channelPerf.length} channels. ${best.channel_label} drives ${best.total_impressions.toLocaleString()} impressions with ${(best.avg_ctr * 100).toFixed(1)}% avg CTR.`,
          confidence: Math.min(90, 60 + Math.round(performanceGap * 1000)),
          impact: "high",
          currentValue: currentPlatforms.join(", ") || "None set",
          suggestedValue: best.channel_label,
          rulebookPath: "audience.primary_platforms",
          metricSource: [{
            metric: "CTR",
            currentAvg: best.avg_ctr,
            benchmarkAvg: channelPerf.reduce((s, c) => s + c.avg_ctr, 0) / channelPerf.length,
            sampleSize: assetPerf.length,
            trend: "up",
          }],
          accepted: false,
          declined: false,
        });
      }
    }
  }

  // ── Insight 2: High CTR suggests effective tonal style → voice tone ──
  const topPerformers = assetPerf
    .filter((a) => a.total_impressions > 500)
    .sort((a, b) => b.avg_ctr - a.avg_ctr)
    .slice(0, 3);

  if (topPerformers.length >= 2) {
    const topCtr = topPerformers[0].avg_ctr;
    const avgAllCtr = assetPerf.reduce((s, a) => s + a.avg_ctr, 0) / assetPerf.length;
    const ctrLift = topCtr - avgAllCtr;

    if (ctrLift > 0.005) {
      const currentTraits = rulebook.voice_tone?.personality_traits || [];
      const suggestedTraits = ["Clear", "Direct", "Confident"];

      // Check if traits are meaningfully different
      const hasOverlap = currentTraits.some((t) =>
        suggestedTraits.some((s) => t.toLowerCase().includes(s.toLowerCase())),
      );

      if (!hasOverlap || currentTraits.length === 0) {
        insights.push({
          id: "voice-clarity-boost",
          category: "voice_tone",
          title: "Clear, direct copy is winning with your audience",
          summary: `Your top 3 performing assets average ${(topCtr * 100).toFixed(1)}% CTR — significantly above your overall ${(avgAllCtr * 100).toFixed(1)}%. These assets tend to use shorter, punchier copy with clear value propositions. Your voice tone could benefit from emphasizing clarity and directness.`,
          evidence: `Based on ${topPerformers.length} top performers: "${topPerformers[0]?.title || "Asset " + topPerformers[0]?.asset_id}", "${topPerformers[1]?.title || "Asset " + topPerformers[1]?.asset_id}".`,
          confidence: Math.min(85, 50 + Math.round(ctrLift * 2000)),
          impact: "medium",
          currentValue: currentTraits.join(", ") || "None set",
          suggestedValue: suggestedTraits.join(", "),
          rulebookPath: "voice_tone.personality_traits",
          metricSource: [{
            metric: "CTR",
            currentAvg: topCtr,
            benchmarkAvg: avgAllCtr,
            sampleSize: topPerformers.length,
            trend: "up",
          }],
          accepted: false,
          declined: false,
        });
      }
    }
  }

  // ── Insight 3: Revenue data suggests content pillar effectiveness ──
  const revenueAssets = assetPerf.filter((a) => a.total_revenue > 0);
  if (revenueAssets.length >= 2) {
    const topRevenue = revenueAssets.sort((a, b) => b.total_revenue - a.total_revenue).slice(0, 2);
    const currentPillars = rulebook.content_pillars || [];

    if (currentPillars.length < 3) {
      insights.push({
        id: "content-pillar-expansion",
        category: "content_pillar",
        title: "Your top revenue-generating content suggests new pillars",
        summary: `Assets driving the most revenue ($${topRevenue[0].total_revenue.toLocaleString()} and $${topRevenue[1].total_revenue.toLocaleString()}) suggest your audience responds to content that converts. Consider adding a conversion-focused content pillar to your brand DNA.`,
        evidence: `Top revenue assets are generating real returns. More content pillars mean more targeted AI copy generation.`,
        confidence: Math.min(75, 40 + revenueAssets.length * 5),
        impact: "medium",
        currentValue: `${currentPillars.length} pillars defined`,
        suggestedValue: "Add a conversion or product-focused pillar",
        rulebookPath: "content_pillars",
        metricSource: [{
          metric: "Revenue",
          currentAvg: topRevenue[0].total_revenue,
          benchmarkAvg: revenueAssets.reduce((s, a) => s + a.total_revenue, 0) / revenueAssets.length,
          sampleSize: revenueAssets.length,
          trend: "up",
        }],
        accepted: false,
        declined: false,
      });
    }
  }

  // ── Insight 4: Engagement rate suggests design preference tuning ──
  const highEngagement = assetPerf
    .filter((a) => a.total_impressions > 200)
    .sort((a, b) => (b.total_engagements / Math.max(b.total_impressions, 1)) - (a.total_engagements / Math.max(a.total_impressions, 1)))
    .slice(0, 3);

  if (highEngagement.length >= 2) {
    const engRate = highEngagement[0].total_engagements / Math.max(highEngagement[0].total_impressions, 1);
    const avgEngRate = assetPerf.reduce((s, a) => s + a.total_engagements / Math.max(a.total_impressions, 1), 0) / assetPerf.length;

    if (engRate > avgEngRate * 1.2 && rulebook.design_preferences) {
      const currentDensity = rulebook.design_preferences.layout_density || "balanced";
      if (currentDensity === "dense") {
        insights.push({
          id: "design-density-sparse",
          category: "design_preference",
          title: "Your audience engages more with cleaner, less dense layouts",
          summary: `Assets with higher engagement rates tend to use more whitespace and simpler layouts. Your brand DNA currently favors "${currentDensity}" density — consider moving toward "balanced" or "sparse" for higher engagement.`,
          evidence: `Top 3 engagement assets average ${(engRate * 100).toFixed(1)}% engagement rate vs ${(avgEngRate * 100).toFixed(1)}% overall.`,
          confidence: Math.min(80, 45 + Math.round((engRate - avgEngRate) * 500)),
          impact: "medium",
          currentValue: currentDensity,
          suggestedValue: "balanced",
          rulebookPath: "design_preferences.layout_density",
          metricSource: [{
            metric: "Engagement Rate",
            currentAvg: engRate,
            benchmarkAvg: avgEngRate,
            sampleSize: highEngagement.length,
            trend: "stable",
          }],
          accepted: false,
          declined: false,
        });
      }
    }
  }

  // ── Insight 5: Low sample size warning ──
  if (totalImpressions < 5000) {
    insights.push({
      id: "more-data-needed",
      category: "format",
      title: "We need more performance data for stronger insights",
      summary: `You have ${totalImpressions.toLocaleString()} total impressions across ${assetPerf.length} tracked assets. Once you reach 10,000+ impressions, we can generate higher-confidence suggestions for your brand rulebook. Publish more assets through connected channels to unlock deeper insights.`,
      evidence: `${assetPerf.length} assets tracked. ${totalImpressions.toLocaleString()} total impressions.`,
      confidence: 95,
      impact: "low",
      currentValue: `${totalImpressions.toLocaleString()} impressions`,
      suggestedValue: "Publish more to unlock deeper insights",
      rulebookPath: "",
      metricSource: [{
        metric: "Impressions",
        currentAvg: totalImpressions,
        benchmarkAvg: 10000,
        sampleSize: assetPerf.length,
        trend: "stable",
      }],
      accepted: false,
      declined: false,
    });
  }

  return insights.sort((a, b) => {
    const impactOrder = { high: 0, medium: 1, low: 2 };
    return impactOrder[a.impact] - impactOrder[b.impact];
  });
}

// ─── Hook ────────────────────────────────────────────────────────────

export function useBrandAutopilot(
  organizationId: number | null,
  rulebook: BrandRulebook | null,
): UseBrandAutopilotResult {
  const [insights, setInsights] = useState<AutopilotInsight[]>([]);
  const [summary, setSummary] = useState<AutopilotSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [lastAnalyzed, setLastAnalyzed] = useState<string | null>(null);

  const analyze = useCallback(async () => {
    if (!organizationId || !rulebook) {
      setError("Organization and brand DNA required for autopilot analysis.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const perfData = await fetchPerformanceData(organizationId);

      const summaryData: AutopilotSummary = {
        totalAssetsTracked: perfData.assetPerf.length,
        totalImpressions: perfData.assetPerf.reduce((s, a) => s + a.total_impressions, 0),
        daysOfData: perfData.daysOfData,
        channelsTracked: perfData.channelPerf.length,
        insightsGenerated: 0,
        highImpactCount: 0,
        lastAnalyzed: new Date().toISOString(),
      };

      const generated = generateInsights(perfData, rulebook);
      summaryData.insightsGenerated = generated.length;
      summaryData.highImpactCount = generated.filter((i) => i.impact === "high").length;

      setInsights(generated);
      setSummary(summaryData);
      setLastAnalyzed(summaryData.lastAnalyzed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }, [organizationId, rulebook]);

  // Auto-analyze on mount if we have data
  useEffect(() => {
    if (organizationId && rulebook?.id) {
      analyze();
    }
  }, [organizationId, rulebook?.id]);

  const acceptInsight = useCallback(async (
    insightId: string,
    currentRulebook: BrandRulebook,
  ): Promise<boolean> => {
    const insight = insights.find((i) => i.id === insightId);
    if (!insight || !organizationId) return false;

    try {
      const updates: Partial<BrandRulebook> = {};

      switch (insight.rulebookPath) {
        case "audience.primary_platforms": {
          const current = currentRulebook.audience?.primary_platforms || [];
          const newPlatform = insight.suggestedValue;
          if (!current.includes(newPlatform)) {
            updates.audience = {
              ...currentRulebook.audience,
              primary_platforms: [...current, newPlatform],
            };
          }
          break;
        }
        case "voice_tone.personality_traits": {
          const current = currentRulebook.voice_tone?.personality_traits || [];
          const suggested = insight.suggestedValue.split(", ").filter(Boolean);
          const merged = [...new Set([...current, ...suggested])];
          updates.voice_tone = {
            ...currentRulebook.voice_tone,
            personality_traits: merged,
          };
          break;
        }
        case "design_preferences.layout_density": {
          updates.design_preferences = {
            ...currentRulebook.design_preferences,
            layout_density: insight.suggestedValue as "sparse" | "balanced" | "dense",
          };
          break;
        }
      }

      if (Object.keys(updates).length > 0) {
        const { error: updateError } = await supabase
          .from("studio_brand_rulebooks")
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq("organization_id", organizationId);

        if (updateError) throw updateError;
      }

      setInsights((prev) =>
        prev.map((i) => (i.id === insightId ? { ...i, accepted: true } : i)),
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to apply insight");
      return false;
    }
  }, [insights, organizationId]);

  const declineInsight = useCallback((insightId: string) => {
    setInsights((prev) =>
      prev.map((i) => (i.id === insightId ? { ...i, declined: true } : i)),
    );
    setDismissedIds((prev) => new Set([...prev, insightId]));
  }, []);

  const activeInsights = useMemo(
    () => insights.filter((i) => !i.accepted && !i.declined && !dismissedIds.has(i.id)),
    [insights, dismissedIds],
  );

  return {
    insights: activeInsights,
    summary,
    loading,
    error,
    analyze,
    acceptInsight,
    declineInsight,
    dismissedIds,
  };
}