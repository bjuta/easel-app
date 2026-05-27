import { useState } from "react";
import {
  Shield,
  Link,
  Image,
  Dna,
  Loader2,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

interface SummaryCardsProps {
  readinessScore: number;
  readinessDiagnosis: string;
  connectedCount: number;
  connectorTypes: string[];
  usableAssets: number;
  needsReviewAssets: number;
  dnaEnrichedPercent: number;
  dnaSignals: string[];
  loading?: boolean;
}

export default function SummaryCards({
  readinessScore,
  readinessDiagnosis,
  connectedCount,
  connectorTypes,
  usableAssets,
  needsReviewAssets,
  dnaEnrichedPercent,
  dnaSignals,
  loading,
}: SummaryCardsProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  const cards = [
    {
      label: "Content Readiness",
      value: `${readinessScore}%`,
      sub: readinessDiagnosis,
      icon: Shield,
      color: "bg-emerald-50 border-emerald-100",
      iconColor: "text-emerald-600",
      barColor: "bg-emerald-500",
      barWidth: `${readinessScore}%`,
    },
    {
      label: "Connected Sources",
      value: String(connectedCount),
      sub:
        connectedCount > 0
          ? connectorTypes.slice(0, 3).join(", ") +
            (connectorTypes.length > 3
              ? ` +${connectorTypes.length - 3} more`
              : "")
          : "No sources connected yet",
      icon: Link,
      color: "bg-stone-50 border-stone-200",
      iconColor: "text-stone-600",
    },
    {
      label: "Usable Assets",
      value: String(usableAssets),
      sub:
        needsReviewAssets > 0
          ? `${needsReviewAssets} need review`
          : "All assets approved",
      icon: Image,
      color: "bg-amber-50 border-amber-100",
      iconColor: "text-amber-600",
    },
    {
      label: "Brand DNA",
      value: `${dnaEnrichedPercent}% enriched`,
      sub:
        dnaSignals.length > 0
          ? dnaSignals.slice(0, 2).join(", ") +
            (dnaSignals.length > 2 ? "..." : "")
          : "Waiting for sources",
      icon: Dna,
      color: "bg-rose-50 border-rose-100",
      iconColor: "text-rose-600",
      barColor: "bg-rose-500",
      barWidth: `${dnaEnrichedPercent}%`,
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-soft-grey p-5 animate-pulse"
          >
            <div className="h-4 w-24 bg-soft-grey rounded mb-3" />
            <div className="h-8 w-16 bg-soft-grey rounded mb-2" />
            <div className="h-3 w-full bg-soft-grey rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
      {cards.map((card, i) => {
        const Icon = card.icon;
        const isHovered = hovered === i;
        return (
          <div
            key={card.label}
            className={`rounded-xl border p-5 transition-all duration-200 ${card.color} ${
              isHovered ? "shadow-md -translate-y-0.5" : ""
            }`}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-metadata-grey font-inter">
                {card.label}
              </span>
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.iconColor} bg-white/60`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-semibold font-inter text-ink-black mb-1">
              {card.value}
            </div>
            <p className="text-xs text-metadata-grey font-inter leading-relaxed line-clamp-2">
              {card.sub}
            </p>
            {card.barColor && (
              <div className="mt-3">
                <div className="w-full bg-white/60 rounded-full h-1.5">
                  <div
                    className={`${card.barColor} h-1.5 rounded-full transition-all duration-500`}
                    style={{ width: card.barWidth }}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}