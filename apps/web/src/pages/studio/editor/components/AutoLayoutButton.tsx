import { useState, useCallback } from "react";
import { Sparkles, Loader2, CheckCircle2, Wand2, X } from "lucide-react";
import type { EditorState } from "../page";

interface LayoutSuggestion {
  compositionType: string;
  colorMode: string;
  focalX: number;
  focalY: number;
  reasoning: string;
}

interface AutoLayoutButtonProps {
  state: EditorState;
}

export default function AutoLayoutButton({ state }: AutoLayoutButtonProps) {
  const [suggestion, setSuggestion] = useState<LayoutSuggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAutoLayout = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSuggestion(null);

    try {
      const { data: sessionData } = await import("@/lib/supabase").then(
        (m) => m.supabase.auth.getSession()
      );
      const token = sessionData.session?.access_token || "";

      const res = await fetch("/functions/v1/ai-proxy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          task: "auto-layout",
          headline: state.headline,
          subline: state.subline,
          entityType: state.entityType,
          hasImage: !!state.imageUrl,
          metadata: state.metadata,
          provider: "openai",
          selectedSpecimenAtoms: state.selectedSpecimenAtoms || null,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || `Auto layout failed: ${res.status}`);
      }

      setSuggestion(json as LayoutSuggestion);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Auto layout request failed");
    } finally {
      setLoading(false);
    }
  }, [state.headline, state.subline, state.entityType, state.imageUrl, state.metadata]);

  function applySuggestion() {
    if (!suggestion) return;
    state.setCompositionType(suggestion.compositionType);
    state.setColorMode(suggestion.colorMode);
    state.setFocalX(suggestion.focalX);
    state.setFocalY(suggestion.focalY);
    setSuggestion(null);
  }

  if (suggestion) {
    return (
      <div className="space-y-3">
        <div className="p-3 rounded-lg bg-wk-green/5 border border-wk-green/20">
          <div className="flex items-center gap-2 mb-1.5">
            <Wand2 className="w-3.5 h-3.5 text-wk-green" />
            <span className="text-xs font-semibold font-inter text-wk-ink">
              Suggested Layout
            </span>
          </div>
          <p className="text-[11px] font-inter text-wk-metaGrey leading-relaxed mb-2">
            {suggestion.reasoning}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2 py-0.5 rounded-md bg-white border border-wk-softGrey text-[10px] font-inter font-medium text-wk-ink capitalize">
              {suggestion.compositionType.replace(/_/g, " ")}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white border border-wk-softGrey text-[10px] font-inter font-medium text-wk-ink">
              {suggestion.colorMode}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white border border-wk-softGrey text-[10px] font-inter font-medium text-wk-metaGrey">
              Focal {suggestion.focalX}%, {suggestion.focalY}%
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={applySuggestion}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-wk-green text-white text-xs font-inter font-medium hover:bg-wk-green/90 transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Apply Layout
          </button>
          <button
            onClick={() => setSuggestion(null)}
            className="px-3 py-2 rounded-lg border border-wk-softGrey text-xs font-inter font-medium text-wk-metaGrey hover:text-wk-ink hover:border-wk-green/30 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        onClick={runAutoLayout}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-wk-green/40 text-xs font-inter font-medium text-wk-green hover:bg-wk-green/5 transition-colors disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Sparkles className="w-3.5 h-3.5" />
        )}
        {loading ? "Analyzing content..." : "Auto Layout"}
      </button>
      {error && (
        <p className="text-[10px] font-inter text-red-600 bg-red-50 px-2 py-1 rounded">
          {error}
        </p>
      )}
      <p className="text-[10px] font-inter text-wk-metaGrey/80 leading-relaxed">
        AI analyzes your headline, content type, and imagery to suggest the best composition, color mode, and focal point.
      </p>
    </div>
  );
}