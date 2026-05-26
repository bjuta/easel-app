import { Shield, AlertCircle, ArrowRight, TrendingUp } from "lucide-react";
import type { ReadinessDimension } from "../types";

interface ContentReadinessPanelProps {
  score: number;
  dimensions: ReadinessDimension[];
  loading?: boolean;
}

const DIMENSION_ICONS: Record<string, typeof Shield> = {
  "Brand basics": Shield,
  "Visual assets": AlertCircle,
  "Content depth": TrendingUp,
  "Proof & credibility": Shield,
  "Campaign readiness": TrendingUp,
  "Rights clarity": AlertCircle,
  "Freshness": TrendingUp,
  "DNA completeness": Shield,
};

const SCORE_COLORS: Record<string, string> = {
  high: "bg-emerald-500",
  medium: "bg-amber-500",
  low: "bg-red-400",
};

function scoreLevel(score: number) {
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
}

export default function ContentReadinessPanel({
  score,
  dimensions,
  loading,
}: ContentReadinessPanelProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-5 animate-pulse">
        <div className="h-5 w-32 bg-soft-grey rounded mb-4" />
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-soft-grey rounded" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-soft-grey p-5">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="w-4 h-4 text-easel-green" />
        <h3 className="font-inter text-sm font-semibold text-ink-black">
          Content Readiness
        </h3>
      </div>

      <div className="mb-5">
        <div className="flex items-end justify-between mb-2">
          <div>
            <span className="text-3xl font-semibold font-inter text-ink-black">
              {score}%
            </span>
            <span className="text-xs text-metadata-grey font-inter ml-2">
              overall score
            </span>
          </div>
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              score >= 70
                ? "bg-emerald-50 text-emerald-700"
                : score >= 40
                ? "bg-amber-50 text-amber-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {score >= 70 ? "Strong" : score >= 40 ? "Moderate" : "Needs work"}
          </span>
        </div>
        <div className="w-full bg-soft-grey rounded-full h-2">
          <div
            className={`${SCORE_COLORS[scoreLevel(score)]} h-2 rounded-full transition-all duration-500`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      <div className="space-y-3">
        {dimensions.map((dim) => {
          const Icon = DIMENSION_ICONS[dim.name] || Shield;
          const level = scoreLevel(dim.score);
          return (
            <div
              key={dim.name}
              className="group rounded-lg border border-soft-grey p-3 hover:border-easel-green/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-md bg-paper flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-metadata-grey" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-ink-black font-inter">
                      {dim.name}
                    </p>
                    <p className="text-[11px] text-metadata-grey font-inter line-clamp-1">
                      {dim.strong}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold font-inter text-ink-black shrink-0">
                  {dim.score}%
                </span>
              </div>
              <div className="w-full bg-soft-grey rounded-full h-1.5 mb-2">
                <div
                  className={`${SCORE_COLORS[level]} h-1.5 rounded-full`}
                  style={{ width: `${dim.score}%` }}
                />
              </div>
              <p className="text-[11px] text-metadata-grey font-inter leading-relaxed">
                {dim.missing}
              </p>
              <p className="text-[11px] text-easel-green font-inter mt-1 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowRight className="w-3 h-3" />
                {dim.action}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}