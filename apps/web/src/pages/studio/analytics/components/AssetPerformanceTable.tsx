import { useState } from "react";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import type { AssetPerformanceSummary } from "@/hooks/usePerformanceMetrics";

interface AssetPerformanceTableProps {
  summaries: AssetPerformanceSummary[];
  loading: boolean;
  onAssetClick?: (assetId: number) => void;
}

type SortKey = "asset_title" | "total_impressions" | "total_clicks" | "total_engagements" | "total_revenue" | "avg_ctr" | "avg_roas" | "total_spend";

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

export default function AssetPerformanceTable({
  summaries,
  loading,
  onAssetClick,
}: AssetPerformanceTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("total_revenue");
  const [sortAsc, setSortAsc] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const sorted = [...summaries]
    .filter((s) =>
      s.asset_title.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      const av = a[sortKey] || 0;
      const bv = b[sortKey] || 0;
      if (typeof av === "string" && typeof bv === "string") {
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortAsc ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });

  const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
    { key: "asset_title", label: "Asset", align: "left" },
    { key: "total_impressions", label: "Impressions", align: "right" },
    { key: "total_clicks", label: "Clicks", align: "right" },
    { key: "total_engagements", label: "Engagements", align: "right" },
    { key: "total_spend", label: "Spend", align: "right" },
    { key: "total_revenue", label: "Revenue", align: "right" },
    { key: "avg_ctr", label: "CTR", align: "right" },
    { key: "avg_roas", label: "ROAS", align: "right" },
  ];

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-8 text-center">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-soft-grey rounded w-1/3 mx-auto" />
          <div className="h-8 bg-soft-grey rounded w-full" />
          <div className="h-8 bg-soft-grey rounded w-full" />
          <div className="h-8 bg-soft-grey rounded w-full" />
        </div>
      </div>
    );
  }

  if (summaries.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-12 text-center">
        <TrendingUp className="w-8 h-8 text-soft-grey mx-auto mb-3" />
        <p className="text-sm text-metadata-grey font-inter">No performance data yet</p>
        <p className="text-xs text-metadata-grey/70 font-inter mt-1">
          Publish assets and ingest metrics to see performance here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      <div className="px-5 py-3 border-b border-soft-grey flex items-center justify-between">
        <h3 className="text-sm font-inter font-semibold text-ink-black">
          Asset Performance
        </h3>
        <input
          type="text"
          placeholder="Search assets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-easel-green w-48"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-soft-grey bg-paper">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-2.5 text-[11px] font-inter font-medium text-metadata-grey uppercase tracking-wide cursor-pointer select-none hover:text-ink-black transition-colors ${
                    col.align === "right" ? "text-right" : "text-left"
                  }`}
                  onClick={() => toggleSort(col.key)}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {sortKey === col.key ? (
                      sortAsc ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </span>
                </th>
              ))}
              <th className="px-4 py-2.5 text-right" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const ctrTrend = row.avg_ctr > 0.03 ? "up" : row.avg_ctr < 0.01 ? "down" : "flat";
              const roasTrend = row.avg_roas > 3 ? "up" : row.avg_roas < 1 ? "down" : "flat";

              return (
                <tr
                  key={row.asset_id}
                  className="border-b border-soft-grey/50 hover:bg-paper/50 transition-colors cursor-pointer"
                  onClick={() => onAssetClick?.(row.asset_id)}
                >
                  <td className="px-4 py-3">
                    <div>
                      <p className="text-xs font-inter font-medium text-ink-black">
                        {row.asset_title || `Asset #${row.asset_id}`}
                      </p>
                      <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
                        {row.channel_count} channel{row.channel_count !== 1 ? "s" : ""} · {row.days_tracked} day{row.days_tracked !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-xs font-inter text-ink-black">
                      {formatNumber(row.total_impressions)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-xs font-inter text-ink-black">
                      {formatNumber(row.total_clicks)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-xs font-inter text-ink-black">
                      {formatNumber(row.total_engagements)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-xs font-inter text-ink-black">
                      {formatCurrency(row.total_spend)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-xs font-inter font-medium text-ink-black">
                      {formatCurrency(row.total_revenue)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={`inline-flex items-center gap-1 text-xs font-inter ${
                      ctrTrend === "up" ? "text-emerald-600" : ctrTrend === "down" ? "text-red-600" : "text-metadata-grey"
                    }`}>
                      {ctrTrend === "up" && <TrendingUp className="w-3 h-3" />}
                      {ctrTrend === "down" && <TrendingDown className="w-3 h-3" />}
                      {ctrTrend === "flat" && <Minus className="w-3 h-3" />}
                      {formatPercent(row.avg_ctr)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={`inline-flex items-center gap-1 text-xs font-inter font-medium ${
                      roasTrend === "up" ? "text-emerald-600" : roasTrend === "down" ? "text-red-600" : "text-metadata-grey"
                    }`}>
                      {roasTrend === "up" && <TrendingUp className="w-3 h-3" />}
                      {roasTrend === "down" && <TrendingDown className="w-3 h-3" />}
                      {roasTrend === "flat" && <Minus className="w-3 h-3" />}
                      {row.avg_roas.toFixed(2)}x
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ExternalLink className="w-3.5 h-3.5 text-metadata-grey hover:text-ink-black transition-colors" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {sorted.length === 0 && searchQuery && (
        <div className="text-center py-8">
          <p className="text-xs text-metadata-grey font-inter">
            No assets match your search.
          </p>
        </div>
      )}
    </div>
  );
}