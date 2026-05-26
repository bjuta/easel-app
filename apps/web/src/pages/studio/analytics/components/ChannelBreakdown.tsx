import { useState } from "react";
import { BarChart3, TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { ChannelPerformanceSummary } from "@/hooks/usePerformanceMetrics";

interface ChannelBreakdownProps {
  channels: ChannelPerformanceSummary[];
  loading: boolean;
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toString();
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function formatPercent(n: number): string {
  return (n * 100).toFixed(2) + "%";
}

const CHANNEL_COLORS: Record<string, string> = {
  shopify: "#10B981",
  wordpress: "#0EA5E9",
  instagram: "#E11D48",
  tiktok: "#8B5CF6",
  facebook: "#2563EB",
  linkedin: "#475569",
  webhook: "#F59E0B",
  organic: "#94A3B8",
};

export default function ChannelBreakdown({ channels, loading }: ChannelBreakdownProps) {
  const [metric, setMetric] = useState<"revenue" | "impressions" | "engagements" | "ctr">("revenue");

  const maxValue = Math.max(...channels.map((c) => {
    if (metric === "revenue") return c.total_revenue;
    if (metric === "impressions") return c.total_impressions;
    if (metric === "engagements") return c.total_engagements;
    return c.avg_ctr;
  }), 1);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-8">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-soft-grey rounded w-1/3" />
          <div className="h-8 bg-soft-grey rounded w-full" />
          <div className="h-8 bg-soft-grey rounded w-full" />
        </div>
      </div>
    );
  }

  if (channels.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-12 text-center">
        <BarChart3 className="w-8 h-8 text-soft-grey mx-auto mb-3" />
        <p className="text-sm text-metadata-grey font-inter">No channel data yet</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      <div className="px-5 py-3 border-b border-soft-grey flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-sm font-inter font-semibold text-ink-black">
          Channel Breakdown
        </h3>
        <div className="flex items-center bg-paper rounded-lg p-0.5">
          {(["revenue", "impressions", "engagements", "ctr"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMetric(m)}
              className={`px-3 py-1 rounded-md text-[11px] font-inter font-medium transition-colors ${
                metric === m
                  ? "bg-white text-ink-black shadow-sm"
                  : "text-metadata-grey hover:text-ink-black"
              }`}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-4">
        {channels.map((ch) => {
          const value = metric === "revenue" ? ch.total_revenue
            : metric === "impressions" ? ch.total_impressions
            : metric === "engagements" ? ch.total_engagements
            : ch.avg_ctr;

          const percent = maxValue > 0 ? (value / maxValue) * 100 : 0;
          const color = CHANNEL_COLORS[ch.channel_key || "organic"] || CHANNEL_COLORS.organic;
          const label = ch.channel_label || ch.channel_key || "Unknown";

          return (
            <div key={ch.connector_id ?? "organic"} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-inter font-medium text-ink-black">{label}</span>
                <span className="text-xs font-inter text-metadata-grey">
                  {metric === "revenue" ? formatCurrency(value)
                    : metric === "ctr" ? formatPercent(value)
                    : formatNumber(value as number)}
                  <span className="text-[10px] text-metadata-grey/60 ml-1.5">
                    {ch.asset_count} asset{ch.asset_count !== 1 ? "s" : ""}
                  </span>
                </span>
              </div>
              <div className="h-2 bg-soft-grey/50 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${percent}%`, backgroundColor: color }}
                />
              </div>
              <div className="flex items-center gap-3 text-[10px] text-metadata-grey font-inter">
                <span className="flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                  CTR {formatPercent(ch.avg_ctr)}
                </span>
                <span className="flex items-center gap-0.5">
                  {ch.avg_roas >= 2 ? (
                    <TrendingUp className="w-3 h-3 text-emerald-500" />
                  ) : ch.avg_roas < 1 ? (
                    <TrendingDown className="w-3 h-3 text-red-500" />
                  ) : (
                    <Minus className="w-3 h-3 text-metadata-grey" />
                  )}
                  ROAS {ch.avg_roas.toFixed(2)}x
                </span>
                <span>
                  CPC {formatCurrency(ch.avg_cpc)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}