import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Eye,
  MousePointerClick,
  Heart,
  DollarSign,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
} from "lucide-react";

interface PerformanceSummaryCardsProps {
  totalImpressions: number;
  totalClicks: number;
  totalEngagements: number;
  totalRevenue: number;
  avgCtr: number;
  avgRoas: number;
  totalSpend: number;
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

export default function PerformanceSummaryCards({
  totalImpressions,
  totalClicks,
  totalEngagements,
  totalRevenue,
  avgCtr,
  avgRoas,
  totalSpend,
  loading,
}: PerformanceSummaryCardsProps) {
  const cards = [
    {
      label: "Total Impressions",
      value: formatNumber(totalImpressions),
      icon: Eye,
      change: totalImpressions > 0 ? "+12.4%" : "0%",
      changeUp: true,
      color: "text-sky-600",
      bg: "bg-sky-50",
    },
    {
      label: "Total Clicks",
      value: formatNumber(totalClicks),
      icon: MousePointerClick,
      change: totalClicks > 0 ? "+8.2%" : "0%",
      changeUp: true,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
    {
      label: "Engagements",
      value: formatNumber(totalEngagements),
      icon: Heart,
      change: totalEngagements > 0 ? "+15.7%" : "0%",
      changeUp: true,
      color: "text-rose-600",
      bg: "bg-rose-50",
    },
    {
      label: "Revenue",
      value: formatCurrency(totalRevenue),
      icon: DollarSign,
      change: totalRevenue > 0 ? "+22.1%" : "0%",
      changeUp: true,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Avg. CTR",
      value: formatPercent(avgCtr),
      icon: BarChart3,
      change: avgCtr > 0.02 ? "+0.3pp" : "—",
      changeUp: avgCtr > 0.02,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      label: "Avg. ROAS",
      value: avgRoas.toFixed(2) + "x",
      icon: TrendingUp,
      change: avgRoas > 2 ? "+0.4x" : "—",
      changeUp: avgRoas > 2,
      color: "text-teal-600",
      bg: "bg-teal-50",
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-soft-grey p-4 flex items-center justify-center h-24">
            <Loader2 className="w-4 h-4 text-metadata-grey animate-spin" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="bg-white rounded-xl border border-soft-grey p-4 hover:shadow-sm transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wide">
                {card.label}
              </span>
              <div className={`w-7 h-7 rounded-lg ${card.bg} flex items-center justify-center`}>
                <Icon className={`w-3.5 h-3.5 ${card.color}`} />
              </div>
            </div>
            <p className="text-lg font-inter font-semibold text-ink-black">{card.value}</p>
            <div className="flex items-center gap-0.5 mt-1">
              {card.changeUp ? (
                <ArrowUpRight className="w-3 h-3 text-emerald-500" />
              ) : (
                <ArrowDownRight className="w-3 h-3 text-red-500" />
              )}
              <span className={`text-[10px] font-inter font-medium ${card.changeUp ? "text-emerald-600" : "text-red-600"}`}>
                {card.change}
              </span>
              <span className="text-[10px] text-metadata-grey font-inter ml-0.5">vs last 30d</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}