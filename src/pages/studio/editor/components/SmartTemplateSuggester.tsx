import { useState, useCallback, useEffect } from "react";
import { Sparkles, Lightbulb, ArrowRight, Loader2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

export interface Suggestion {
  family_key: string;
  display_name: string;
  description: string;
  score: number;
  reason: string;
  entity_type: string;
  composition_type: string;
  color_mode: string;
  typography_mode: string;
}

interface EditorSnapshot {
  entityType: string;
  primaryIntent: string;
  outputFormat: string;
  templateFamily: string;
  colorMode: string;
  typographyMode: string;
  headline: string;
  subline: string;
  cta: string;
  imageUrl: string;
  imageRole: string;
  density: string;
  logoPosition: string;
}

interface SmartTemplateSuggesterProps {
  snapshot: EditorSnapshot;
  onApply: (suggestion: Suggestion) => void;
  organizationId?: string | number | null;
}

export default function SmartTemplateSuggester({ snapshot, onApply, organizationId }: SmartTemplateSuggesterProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const fetchSuggestions = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke("ai-proxy", {
        body: {
          task: "suggest-templates",
          entityType: snapshot.entityType,
          primaryIntent: snapshot.primaryIntent,
          outputFormat: snapshot.outputFormat,
          currentTemplateFamily: snapshot.templateFamily,
          colorMode: snapshot.colorMode,
          typographyMode: snapshot.typographyMode,
          headline: snapshot.headline,
          subline: snapshot.subline,
          cta: snapshot.cta,
          imageRole: snapshot.imageRole,
          density: snapshot.density,
          logoPosition: snapshot.logoPosition,
          organizationId,
        },
      });
      if (fnErr) throw fnErr;
      const results = (data?.suggestions || []) as Suggestion[];
      setSuggestions(results.slice(0, 3));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load suggestions");
    } finally {
      setLoading(false);
    }
  }, [snapshot, organizationId]);

  // Auto-fetch when entity type or intent changes significantly
  useEffect(() => {
    if (!organizationId || dismissed) return;
    const delay = setTimeout(() => {
      fetchSuggestions();
    }, 800);
    return () => clearTimeout(delay);
  }, [snapshot.entityType, snapshot.primaryIntent, snapshot.outputFormat, organizationId, dismissed, fetchSuggestions]);

  if (dismissed || !organizationId) return null;

  if (!open) {
    if (suggestions.length === 0 && !loading) return null;
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-easel-green/10 border border-easel-green/20 text-easel-green text-xs font-medium hover:bg-easel-green/15 transition-colors w-full mb-4"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Lightbulb className="w-3.5 h-3.5" />
        )}
        <span className="flex-1 text-left">
          {loading ? "Analyzing best templates..." : `${suggestions.length} template suggestion${suggestions.length > 1 ? "s" : ""}`}
        </span>
        <ArrowRight className="w-3 h-3" />
      </button>
    );
  }

  return (
    <div className="mb-4 bg-white border border-soft-grey rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-soft-grey bg-paper/50">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-easel-green" />
          <span className="text-xs font-medium text-ink-black">Smart Template Suggestions</span>
        </div>
        <button
          onClick={() => {
            setOpen(false);
            setDismissed(true);
          }}
          className="text-metadata-grey hover:text-ink-black transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-3 space-y-2">
        {loading && (
          <div className="flex items-center gap-2 py-2">
            <Loader2 className="w-3.5 h-3.5 text-metadata-grey animate-spin" />
            <span className="text-xs text-metadata-grey">Analyzing your content for the best layouts...</span>
          </div>
        )}

        {error && (
          <p className="text-xs text-red-500 py-1">{error}</p>
        )}

        {suggestions.map((s, idx) => (
          <button
            key={s.family_key}
            onClick={() => onApply(s)}
            className="w-full text-left p-2.5 rounded-md bg-paper hover:bg-easel-green/5 border border-transparent hover:border-easel-green/20 transition-all group"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-white bg-easel-green w-4 h-4 rounded-full flex items-center justify-center">
                  {idx + 1}
                </span>
                <span className="text-xs font-semibold text-ink-black">{s.display_name}</span>
              </div>
              <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-1.5 py-0.5 rounded-full">
                {Math.round(s.score * 100)}% match
              </span>
            </div>
            <p className="text-[11px] text-metadata-grey leading-relaxed mb-1.5">{s.reason}</p>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9px] text-metadata-grey bg-soft-grey/40 px-1.5 py-0.5 rounded capitalize">
                {s.entity_type}
              </span>
              <span className="text-[9px] text-metadata-grey bg-soft-grey/40 px-1.5 py-0.5 rounded capitalize">
                {s.composition_type.replace(/_/g, " ")}
              </span>
              <span className="text-[9px] text-metadata-grey bg-soft-grey/40 px-1.5 py-0.5 rounded">
                {s.color_mode}
              </span>
              <span className="text-[9px] text-metadata-grey bg-soft-grey/40 px-1.5 py-0.5 rounded">
                {s.typography_mode}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-1 text-[10px] text-easel-green font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              <ArrowRight className="w-3 h-3" />
              Apply this template
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}