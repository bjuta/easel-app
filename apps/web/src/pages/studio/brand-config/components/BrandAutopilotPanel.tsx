import { useState } from "react";
import {
  Sparkles,
  TrendingUp,
  Zap,
  Loader2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Users,
  Palette,
  Mic,
  Layout,
  FileText,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import type { AutopilotInsight, AutopilotSummary } from "@/hooks/useBrandAutopilot";
import type { BrandRulebook } from "@/types/brandRulebook";

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  voice_tone: Mic,
  design_preference: Palette,
  audience: Users,
  content_pillar: FileText,
  format: Layout,
};

const CATEGORY_LABELS: Record<string, string> = {
  voice_tone: "Voice & Tone",
  design_preference: "Design Preferences",
  audience: "Audience",
  content_pillar: "Content Pillars",
  format: "Format",
};

const IMPACT_COLORS: Record<string, string> = {
  high: "border-l-[#c45d3a] bg-[#c45d3a]/5",
  medium: "border-l-[#d97706] bg-[#d97706]/5",
  low: "border-l-gray-300 bg-gray-50",
};

const IMPACT_BADGES: Record<string, { label: string; classes: string }> = {
  high: { label: "High Impact", classes: "bg-[#c45d3a]/10 text-[#c45d3a]" },
  medium: { label: "Medium Impact", classes: "bg-amber-100 text-amber-800" },
  low: { label: "Info", classes: "bg-gray-100 text-gray-600" },
};

interface BrandAutopilotPanelProps {
  insights: AutopilotInsight[];
  summary: AutopilotSummary | null;
  loading: boolean;
  error: string | null;
  onAnalyze: () => void;
  onAccept: (insightId: string, rulebook: BrandRulebook) => Promise<boolean>;
  onDecline: (insightId: string) => void;
  rulebook: BrandRulebook | null;
}

function InsightCard({
  insight,
  onAccept,
  onDecline,
  rulebook,
}: {
  insight: AutopilotInsight;
  onAccept: (id: string, rb: BrandRulebook) => Promise<boolean>;
  onDecline: (id: string) => void;
  rulebook: BrandRulebook | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [applying, setApplying] = useState(false);

  const Icon = CATEGORY_ICONS[insight.category] || Sparkles;
  const categoryLabel = CATEGORY_LABELS[insight.category] || insight.category;
  const impactBadge = IMPACT_BADGES[insight.impact] || IMPACT_BADGES.low;

  const handleAccept = async () => {
    if (!rulebook) return;
    setApplying(true);
    await onAccept(insight.id, rulebook);
    setApplying(false);
  };

  return (
    <div className={`rounded-lg border border-soft-grey border-l-4 overflow-hidden transition-all ${IMPACT_COLORS[insight.impact] || IMPACT_COLORS.low}`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-md bg-white border border-soft-grey flex items-center justify-center shrink-0 mt-0.5">
            <Icon className="w-4 h-4 text-ink-black" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
                {categoryLabel}
              </span>
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium ${impactBadge.classes}`}>
                {impactBadge.label}
              </span>
              <span className="text-[10px] font-inter text-metadata-grey">
                {insight.confidence}% confidence
              </span>
            </div>
            <h4 className="text-sm font-inter font-semibold text-ink-black mb-1.5">
              {insight.title}
            </h4>
            <p className="text-xs font-inter text-ink-black/80 leading-relaxed">
              {insight.summary}
            </p>

            {expanded && (
              <div className="mt-3 pt-3 border-t border-soft-grey space-y-3">
                {/* Evidence */}
                <div className="bg-white rounded-md border border-soft-grey p-3">
                  <p className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider mb-1">
                    Evidence
                  </p>
                  <p className="text-xs font-inter text-ink-black leading-relaxed">
                    {insight.evidence}
                  </p>
                </div>

                {/* Current vs Suggested */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-md border border-soft-grey p-3">
                    <p className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider mb-1">
                      Current
                    </p>
                    <p className="text-xs font-inter text-ink-black">
                      {insight.currentValue}
                    </p>
                  </div>
                  <div className="bg-white rounded-md border border-[#85C441]/30 p-3">
                    <p className="text-[10px] font-inter font-semibold text-[#85C441] uppercase tracking-wider mb-1">
                      Suggested
                    </p>
                    <p className="text-xs font-inter text-ink-black font-medium">
                      {insight.suggestedValue}
                    </p>
                  </div>
                </div>

                {/* Metrics */}
                {insight.metricSource.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
                      Performance Data
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {insight.metricSource.map((m, i) => (
                        <div key={i} className="bg-white rounded-md border border-soft-grey p-2.5">
                          <p className="text-[9px] font-inter text-metadata-grey uppercase mb-0.5">{m.metric}</p>
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-sm font-inter font-semibold text-ink-black">
                              {m.metric === "Revenue" ? `$${m.currentAvg.toLocaleString()}` : `${(m.currentAvg * 100).toFixed(1)}%`}
                            </span>
                            <span className="text-[10px] font-inter text-metadata-grey">
                              vs {(m.metric === "Revenue" ? `$${m.benchmarkAvg.toLocaleString()}` : `${(m.benchmarkAvg * 100).toFixed(1)}%`)} avg
                            </span>
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            {m.trend === "up" ? (
                              <TrendingUp className="w-3 h-3 text-[#85C441]" />
                            ) : m.trend === "down" ? (
                              <TrendingUp className="w-3 h-3 text-red-500 rotate-180" />
                            ) : null}
                            <span className="text-[9px] font-inter text-metadata-grey">{m.sampleSize} samples</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 mt-3">
              <button
                onClick={() => setExpanded(!expanded)}
                className="inline-flex items-center gap-1 text-[11px] font-inter text-metadata-grey hover:text-ink-black transition-colors cursor-pointer"
              >
                {expanded ? (
                  <>
                    <ChevronUp className="w-3 h-3" />
                    Less detail
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3 h-3" />
                    More detail
                  </>
                )}
              </button>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  onClick={() => onDecline(insight.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-soft-grey text-[11px] font-inter text-metadata-grey hover:text-red-600 hover:border-red-200 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <XCircle className="w-3 h-3" />
                  Dismiss
                </button>
                {insight.rulebookPath && (
                  <button
                    onClick={handleAccept}
                    disabled={applying || !rulebook}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-ink-black text-white text-[11px] font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {applying ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3 h-3" />
                    )}
                    {applying ? "Applying..." : "Apply Suggestion"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BrandAutopilotPanel({
  insights,
  summary,
  loading,
  error,
  onAnalyze,
  onAccept,
  onDecline,
  rulebook,
}: BrandAutopilotPanelProps) {
  return (
    <section className="bg-white rounded-lg border border-soft-grey overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-soft-grey flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-[#c45d3a]/10 flex items-center justify-center">
            <Zap className="w-4 h-4 text-[#c45d3a]" />
          </div>
          <div>
            <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider">
              Brand Autopilot
            </h2>
            <p className="text-[11px] font-inter text-metadata-grey">
              Performance-driven brand DNA refinements
            </p>
          </div>
        </div>
        <button
          onClick={onAnalyze}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          {loading ? "Analyzing..." : "Re-analyze"}
        </button>
      </div>

      <div className="p-6 space-y-4">
        {/* Summary strip */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-2">
            <div className="bg-paper rounded-lg p-3 text-center">
              <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Assets Tracked</p>
              <p className="font-garamond text-xl font-semibold text-ink-black">{summary.totalAssetsTracked}</p>
            </div>
            <div className="bg-paper rounded-lg p-3 text-center">
              <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Impressions</p>
              <p className="font-garamond text-xl font-semibold text-ink-black">{summary.totalImpressions.toLocaleString()}</p>
            </div>
            <div className="bg-paper rounded-lg p-3 text-center">
              <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Days of Data</p>
              <p className="font-garamond text-xl font-semibold text-ink-black">{summary.daysOfData}</p>
            </div>
            <div className="bg-paper rounded-lg p-3 text-center">
              <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Channels</p>
              <p className="font-garamond text-xl font-semibold text-ink-black">{summary.channelsTracked}</p>
            </div>
            <div className="bg-paper rounded-lg p-3 text-center">
              <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Insights</p>
              <p className="font-garamond text-xl font-semibold text-ink-black">{summary.highImpactCount > 0 ? `${summary.highImpactCount} high` : summary.insightsGenerated}</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-inter font-medium text-red-700">Analysis Error</p>
              <p className="text-[11px] font-inter text-red-600">{error}</p>
            </div>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && insights.length === 0 && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-lg border border-soft-grey p-4 animate-pulse">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-md bg-paper" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-paper rounded w-1/4" />
                    <div className="h-4 bg-paper rounded w-3/4" />
                    <div className="h-3 bg-paper rounded w-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && insights.length === 0 && summary && (
          <div className="text-center py-8">
            <div className="w-12 h-12 rounded-full bg-[#85C441]/10 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6 text-[#85C441]" />
            </div>
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">
              Your brand is dialed in
            </h3>
            <p className="text-xs font-inter text-metadata-grey max-w-sm mx-auto">
              No new insights to suggest right now. As you publish more assets and gather more performance data, new recommendations will appear here.
            </p>
          </div>
        )}

        {/* No data at all */}
        {!loading && !error && !summary && (
          <div className="text-center py-8">
            <div className="w-12 h-12 rounded-full bg-paper flex items-center justify-center mx-auto mb-3">
              <TrendingUp className="w-6 h-6 text-metadata-grey" />
            </div>
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">
              No performance data yet
            </h3>
            <p className="text-xs font-inter text-metadata-grey max-w-sm mx-auto mb-4">
              Brand Autopilot analyzes your published asset performance to suggest rulebook improvements. Publish assets through connected channels to get started.
            </p>
            <button
              onClick={onAnalyze}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Check for insights
            </button>
          </div>
        )}

        {/* Insights list */}
        {!loading && insights.length > 0 && (
          <div className="space-y-3">
            {insights.map((insight) => (
              <InsightCard
                key={insight.id}
                insight={insight}
                onAccept={onAccept}
                onDecline={onDecline}
                rulebook={rulebook}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}