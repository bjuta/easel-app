import { useMemo } from "react";
import {
  Layers,
  Image,
  MessageSquareQuote,
  Sparkles,
  FileText,
  Target,
  LayoutTemplate,
  Send,
  ChevronRight,
  AlertCircle,
  Check,
} from "lucide-react";
import type { SourceEntity, SourceAsset, SourceClaim } from "../types";
import { CONTENT_TYPES, PRIMARY_INTENTS, OUTPUT_FORMATS } from "@/types/workspace";

interface PackReviewProps {
  packName: string;
  setPackName: (v: string) => void;
  packDescription: string;
  setPackDescription: (v: string) => void;
  contentType: string;
  setContentType: (v: string) => void;
  primaryIntent: string;
  setPrimaryIntent: (v: string) => void;
  outputFormat: string;
  setOutputFormat: (v: string) => void;
  selectedEntities: SourceEntity[];
  selectedAssets: SourceAsset[];
  selectedClaims: SourceClaim[];
  confidence: number;
}

function SufficiencyBadge({
  count,
  min,
  label,
}: {
  count: number;
  min: number;
  label: string;
}) {
  const isSufficient = count >= min;
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-2 h-2 rounded-full ${
          isSufficient ? "bg-emerald-500" : count > 0 ? "bg-amber-500" : "bg-red-400"
        }`}
      />
      <span className="text-xs text-metadata-grey font-inter">
        {label}: <span className="font-medium text-ink-black">{count}</span>
        {count < min && (
          <span className="text-amber-600 ml-1">(min {min})</span>
        )}
      </span>
    </div>
  );
}

export default function PackReview({
  packName,
  setPackName,
  packDescription,
  setPackDescription,
  contentType,
  setContentType,
  primaryIntent,
  setPrimaryIntent,
  outputFormat,
  setOutputFormat,
  selectedEntities,
  selectedAssets,
  selectedClaims,
  confidence,
}: PackReviewProps) {
  const sufficiency = useMemo(() => {
    const issues: string[] = [];
    if (selectedEntities.length === 0) issues.push("Select at least one entity");
    if (selectedAssets.length === 0) issues.push("No visual assets selected (optional but recommended)");
    if (selectedClaims.length === 0) issues.push("No claims selected (optional but recommended)");
    if (confidence < 60) issues.push("Low confidence — review selected sources");
    return issues;
  }, [selectedEntities, selectedAssets, selectedClaims, confidence]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Configuration */}
      <div className="lg:col-span-2 space-y-6">
        <div>
          <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider mb-4">
            Pack Configuration
          </h2>

          <div className="space-y-4 bg-white rounded-xl border border-soft-grey p-5">
            <div>
              <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                Pack Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={packName}
                onChange={(e) => setPackName(e.target.value)}
                placeholder="e.g. Summer Launch Pack"
                className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                Description
              </label>
              <textarea
                value={packDescription}
                onChange={(e) => setPackDescription(e.target.value)}
                rows={2}
                placeholder="What is this pack for?"
                maxLength={200}
                className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
              />
              <div className="text-right text-[10px] text-metadata-grey mt-1">
                {packDescription.length}/200
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Content Type
                </label>
                <div className="space-y-1.5">
                  {CONTENT_TYPES.map((type) => (
                    <button
                      key={type.key}
                      onClick={() => setContentType(type.key)}
                      className={`w-full text-left px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors flex items-center justify-between cursor-pointer ${
                        contentType === type.key
                          ? "bg-ink-black text-white"
                          : "bg-paper border border-soft-grey text-metadata-grey hover:text-ink-black"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5" />
                        {type.label}
                      </span>
                      {contentType === type.key && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Primary Intent
                </label>
                <div className="space-y-1.5">
                  {PRIMARY_INTENTS.map((intent) => (
                    <button
                      key={intent.key}
                      onClick={() => setPrimaryIntent(intent.key)}
                      className={`w-full text-left px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors flex items-center justify-between cursor-pointer ${
                        primaryIntent === intent.key
                          ? "bg-ink-black text-white"
                          : "bg-paper border border-soft-grey text-metadata-grey hover:text-ink-black"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Target className="w-3.5 h-3.5" />
                        {intent.label}
                      </span>
                      {primaryIntent === intent.key && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Output Format
                </label>
                <div className="space-y-1.5">
                  {OUTPUT_FORMATS.map((fmt) => (
                    <button
                      key={fmt.key}
                      onClick={() => setOutputFormat(fmt.key)}
                      className={`w-full text-left px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors flex items-center justify-between cursor-pointer ${
                        outputFormat === fmt.key
                          ? "bg-ink-black text-white"
                          : "bg-paper border border-soft-grey text-metadata-grey hover:text-ink-black"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <LayoutTemplate className="w-3.5 h-3.5" />
                        {fmt.label}
                      </span>
                      {outputFormat === fmt.key && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Selected items lists */}
        <div className="space-y-4">
          {selectedEntities.length > 0 && (
            <div className="bg-white rounded-xl border border-soft-grey p-5">
              <div className="flex items-center gap-2 mb-3">
                <Layers className="w-4 h-4 text-easel-green" />
                <h3 className="font-inter text-sm font-semibold text-ink-black">
                  Entities ({selectedEntities.length})
                </h3>
              </div>
              <div className="space-y-2">
                {selectedEntities.map((e, i) => (
                  <div
                    key={e.id}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg bg-paper"
                  >
                    <span className="text-[10px] font-medium text-metadata-grey font-inter w-5">
                      {i + 1}
                    </span>
                    <span className="text-xs text-ink-black font-inter flex-1 truncate">
                      {e.title}
                    </span>
                    <span className="text-[10px] font-inter text-metadata-grey uppercase">
                      {e.entity_type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedAssets.length > 0 && (
            <div className="bg-white rounded-xl border border-soft-grey p-5">
              <div className="flex items-center gap-2 mb-3">
                <Image className="w-4 h-4 text-easel-green" />
                <h3 className="font-inter text-sm font-semibold text-ink-black">
                  Assets ({selectedAssets.length})
                </h3>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {selectedAssets.map((a) => (
                  <div key={a.id} className="aspect-square rounded-lg overflow-hidden bg-paper border border-soft-grey">
                    {a.thumbnail ? (
                      <img
                        src={a.thumbnail}
                        alt={a.asset_type}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Image className="w-5 h-5 text-soft-grey" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedClaims.length > 0 && (
            <div className="bg-white rounded-xl border border-soft-grey p-5">
              <div className="flex items-center gap-2 mb-3">
                <MessageSquareQuote className="w-4 h-4 text-easel-green" />
                <h3 className="font-inter text-sm font-semibold text-ink-black">
                  Claims ({selectedClaims.length})
                </h3>
              </div>
              <div className="space-y-2">
                {selectedClaims.map((c, i) => (
                  <div
                    key={c.id}
                    className="flex items-start gap-3 px-3 py-2 rounded-lg bg-paper"
                  >
                    <span className="text-[10px] font-medium text-metadata-grey font-inter w-5 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-xs text-ink-black font-inter flex-1 leading-relaxed">
                      {c.claim_text}
                    </span>
                    <span className="text-[10px] font-inter text-metadata-grey">
                      {c.confidence}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Readiness panel */}
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-soft-grey p-5 sticky top-4">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-easel-green" />
            <h3 className="font-inter text-sm font-semibold text-ink-black">
              Pack Readiness
            </h3>
          </div>

          {/* Confidence circle */}
          <div className="flex items-center justify-center mb-5">
            <div className="relative w-24 h-24">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-soft-grey"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                <path
                  className={`${
                    confidence >= 80
                      ? "text-emerald-500"
                      : confidence >= 60
                      ? "text-easel-green"
                      : "text-amber-500"
                  }`}
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray={`${confidence}, 100`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-semibold text-ink-black font-inter">
                  {confidence}%
                </span>
                <span className="text-[10px] text-metadata-grey font-inter">Confidence</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 mb-5">
            <SufficiencyBadge count={selectedEntities.length} min={1} label="Entities" />
            <SufficiencyBadge count={selectedAssets.length} min={1} label="Assets" />
            <SufficiencyBadge count={selectedClaims.length} min={1} label="Claims" />
          </div>

          {sufficiency.length > 0 && (
            <div className="space-y-2">
              {sufficiency.map((issue, i) => (
                <div key={i} className="flex items-start gap-2 text-amber-700">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="text-[11px] font-inter leading-relaxed">{issue}</span>
                </div>
              ))}
            </div>
          )}

          {sufficiency.length === 0 && (
            <div className="flex items-center gap-2 text-emerald-700 p-2.5 bg-emerald-50 rounded-lg">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-inter font-medium">
                Pack is ready for the Editor
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}