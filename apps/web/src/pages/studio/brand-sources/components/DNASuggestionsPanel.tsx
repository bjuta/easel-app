import { Dna, Check, X, Pencil, Sparkles } from "lucide-react";
import type { DNASuggestion } from "../types";

const CATEGORY_COLORS: Record<string, string> = {
  "Voice & tone": "bg-sky-50 text-sky-700 border-sky-200",
  Audience: "bg-violet-50 text-violet-700 border-violet-200",
  "Offer language": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Visual style": "bg-amber-50 text-amber-700 border-amber-200",
  "Proof points": "bg-teal-50 text-teal-700 border-teal-200",
  "Do-not-say rules": "bg-red-50 text-red-700 border-red-200",
  "Preferred CTAs": "bg-stone-100 text-stone-700 border-stone-200",
};

interface DNASuggestionsPanelProps {
  suggestions: DNASuggestion[];
  onAccept: (id: string) => void;
  onIgnore: (id: string) => void;
  loading?: boolean;
}

export default function DNASuggestionsPanel({
  suggestions,
  onAccept,
  onIgnore,
  loading,
}: DNASuggestionsPanelProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-5 animate-pulse">
        <div className="h-5 w-40 bg-soft-grey rounded mb-4" />
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 bg-soft-grey rounded" />
          ))}
        </div>
      </div>
    );
  }

  const pending = suggestions.filter((s) => s.status === "pending");
  const accepted = suggestions.filter((s) => s.status === "accepted");
  const ignored = suggestions.filter((s) => s.status === "ignored");

  return (
    <div className="bg-white rounded-xl border border-soft-grey p-5">
      <div className="flex items-center gap-2 mb-1">
        <Dna className="w-4 h-4 text-easel-green" />
        <h3 className="font-inter text-sm font-semibold text-ink-black">
          Build Brand DNA faster
        </h3>
      </div>
      <p className="text-xs text-metadata-grey font-inter mb-4 leading-relaxed">
        Easel found signals that can pre-fill your Brand DNA. Review them
        before they affect generated content.
      </p>

      {pending.length === 0 && accepted.length === 0 && (
        <div className="text-center py-4">
          <Sparkles className="w-6 h-6 text-soft-grey mx-auto mb-2" />
          <p className="text-xs text-metadata-grey font-inter">
            Connect more sources to get DNA suggestions.
          </p>
        </div>
      )}

      {pending.length > 0 && (
        <div className="space-y-2 mb-4">
          <p className="text-[11px] font-medium text-metadata-grey font-inter uppercase tracking-wider mb-2">
            Pending review ({pending.length})
          </p>
          {pending.map((s) => (
            <div
              key={s.id}
              className="rounded-lg border border-soft-grey p-3 group hover:border-easel-green/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span
                  className={`inline-flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                    CATEGORY_COLORS[s.category] ||
                    "bg-paper text-metadata-grey border-soft-grey"
                  }`}
                >
                  {s.category}
                </span>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => onAccept(s.id)}
                    className="w-6 h-6 rounded hover:bg-emerald-50 flex items-center justify-center transition-colors"
                    title="Accept"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  </button>
                  <button
                    onClick={() => onIgnore(s.id)}
                    className="w-6 h-6 rounded hover:bg-red-50 flex items-center justify-center transition-colors"
                    title="Ignore"
                  >
                    <X className="w-3.5 h-3.5 text-red-500" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-ink-black font-inter leading-relaxed">
                {s.signal}
              </p>
              <div className="flex items-center gap-1 mt-1.5">
                <div className="w-16 bg-soft-grey rounded-full h-1">
                  <div
                    className="bg-easel-green h-1 rounded-full"
                    style={{ width: `${s.confidence}%` }}
                  />
                </div>
                <span className="text-[10px] text-metadata-grey font-inter">
                  {s.confidence}% confidence
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {accepted.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-medium text-metadata-grey font-inter uppercase tracking-wider mb-2">
            Applied ({accepted.length})
          </p>
          {accepted.map((s) => (
            <div
              key={s.id}
              className="rounded-lg border border-emerald-100 bg-emerald-50/30 p-3"
            >
              <span
                className={`inline-flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded border mb-1.5 ${
                  CATEGORY_COLORS[s.category] ||
                  "bg-paper text-metadata-grey border-soft-grey"
                }`}
              >
                {s.category}
              </span>
              <p className="text-xs text-ink-black font-inter leading-relaxed">
                {s.signal}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}