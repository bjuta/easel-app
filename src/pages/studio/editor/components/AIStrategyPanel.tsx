import { useState, useCallback, useEffect } from "react";
import { Sparkles, Loader2, Check, AlertCircle, Lightbulb, Type, Ruler, TrendingUp, ArrowRight, Volume2, VolumeX, Dna } from "lucide-react";
import type { EditorState } from "../page";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import type { DNASuggestion } from "@/types/dna";
import { supabase } from "@/lib/supabase";

interface AnalysisField {
  current: string;
  issues: string[];
  suggestion: string;
  explanation: string;
}

interface AnalysisResult {
  overallScore: number;
  tone: { score: number; feedback: string; suggestion: string };
  length: { score: number; feedback: string; suggestion: string };
  engagement: { score: number; feedback: string; suggestion: string };
  headline: AnalysisField;
  subline: AnalysisField;
  cta: AnalysisField;
}

interface AIStrategyPanelProps {
  state: EditorState;
}

function ScoreRing({ score, label, icon: Icon }: { score: number; label: string; icon: React.ElementType }) {
  const color = score >= 80 ? "text-emerald-600" : score >= 60 ? "text-amber-600" : "text-red-600";
  const bg = score >= 80 ? "bg-emerald-50" : score >= 60 ? "bg-amber-50" : "bg-red-50";
  const border = score >= 80 ? "border-emerald-200" : score >= 60 ? "border-amber-200" : "border-red-200";

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg border ${border} ${bg}`}>
      <div className={`w-10 h-10 rounded-full border-2 ${border} ${color} flex items-center justify-center text-xs font-bold font-inter shrink-0`}>
        {score}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <Icon className={`w-3.5 h-3.5 ${color}`} />
          <span className={`text-xs font-semibold font-inter ${color}`}>{label}</span>
        </div>
        <div className="mt-1 h-1.5 bg-black/5 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${score >= 80 ? "bg-emerald-500" : score >= 60 ? "bg-amber-500" : "bg-red-500"}`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function FieldCard({
  title,
  field,
  onApply,
}: {
  title: string;
  field: AnalysisField;
  onApply: (text: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="border border-wk-softGrey rounded-lg overflow-hidden bg-white">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-wk-paper transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold font-inter text-wk-ink">{title}</span>
          {field.issues.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-50 text-red-600 font-inter font-medium">
              {field.issues.length} issue{field.issues.length > 1 ? "s" : ""}
            </span>
          )}
          {field.issues.length === 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-inter font-medium">
              Looks good
            </span>
          )}
        </div>
        <ArrowRight
          className={`w-3.5 h-3.5 text-wk-metaGrey transition-transform ${expanded ? "rotate-90" : ""}`}
        />
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          <div>
            <span className="text-[10px] font-inter text-wk-metaGrey uppercase tracking-wider">Current</span>
            <p className="text-sm font-inter text-wk-ink mt-1 leading-relaxed bg-wk-paper px-3 py-2 rounded-md">
              {field.current || "—"}
            </p>
          </div>

          {field.issues.length > 0 && (
            <div className="space-y-1.5">
              {field.issues.map((issue, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span className="text-xs font-inter text-amber-700">{issue}</span>
                </div>
              ))}
            </div>
          )}

          {field.suggestion && (
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-wk-green" />
                <span className="text-[10px] font-inter text-wk-green uppercase tracking-wider font-semibold">
                  Suggested rewrite
                </span>
              </div>
              <p className="text-sm font-inter text-wk-ink leading-relaxed bg-wk-green/5 border border-wk-green/20 px-3 py-2.5 rounded-md">
                {field.suggestion}
              </p>
              {field.explanation && (
                <p className="text-[11px] font-inter text-wk-metaGrey mt-1.5 leading-relaxed">
                  {field.explanation}
                </p>
              )}
              <button
                onClick={() => onApply(field.suggestion)}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-wk-green/10 text-wk-green text-xs font-inter font-medium hover:bg-wk-green/20 transition-colors"
              >
                <Check className="w-3 h-3" />
                Apply suggestion
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AIStrategyPanel({ state }: AIStrategyPanelProps) {
  const { config, organizationId } = useBrandConfig();
  const {
    data: suggestions,
    loading: dnaLoading,
  } = useSupabaseQuery<DNASuggestion>({
    table: "studio_dna_suggestions",
    eq: organizationId ? { organization_id: organizationId, status: "accepted" } : undefined,
    orderColumn: "confidence",
    orderAscending: false,
    enabled: !!organizationId,
  });

  const voiceSignals = suggestions.filter(
    (s) => s.category.toLowerCase() === "voice"
  );
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<"openai" | "anthropic">("openai");
  const [providerLoading, setProviderLoading] = useState(false);

  // Load org's default AI provider from studio_ai_settings
  useEffect(() => {
    async function loadDefaultProvider() {
      if (!organizationId) {
        setProvider("openai");
        return;
      }
      setProviderLoading(true);
      try {
        const { data } = await supabase
          .from("studio_ai_settings")
          .select("default_provider")
          .eq("organization_id", organizationId)
          .maybeSingle();
        if (data?.default_provider === "anthropic") {
          setProvider("anthropic");
        } else {
          setProvider("openai");
        }
      } catch {
        setProvider("openai");
      } finally {
        setProviderLoading(false);
      }
    }
    loadDefaultProvider();
  }, [organizationId]);

  const runAnalysis = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: sessionData } = await import("@/lib/supabase").then((m) => m.supabase.auth.getSession());
      const token = sessionData.session?.access_token || "";

      const dnaPayload = voiceSignals.map((s) => ({
        category: s.category,
        signal: s.signal,
        confidence: s.confidence,
      }));

      const res = await fetch("/functions/v1/ai-proxy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          task: "analyze-copy",
          headline: state.headline,
          subline: state.subline,
          cta: state.cta,
          entityType: state.entityType,
          primaryIntent: state.primaryIntent,
          compositionType: state.compositionType,
          brandName: config.brand_name,
          metadata: state.metadata,
          provider,
          organization_id: organizationId,
          use_brand_voice: state.useBrandVoice,
          dna_suggestions: dnaPayload,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || `Analysis failed: ${res.status}`);
      }

      if (json.analysis) {
        setAnalysis(json.analysis);
      } else {
        throw new Error("No analysis returned");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis request failed");
    } finally {
      setLoading(false);
    }
  }, [state, config.brand_name, provider, voiceSignals, organizationId]);

  function applyHeadline(text: string) {
    state.setHeadline(text);
  }
  function applySubline(text: string) {
    state.setSubline(text);
  }
  function applyCta(text: string) {
    state.setCta(text);
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-3">
        <Loader2 className="w-6 h-6 text-wk-green animate-spin" />
        <p className="text-xs font-inter text-wk-metaGrey">Analyzing copy against brand voice...</p>
        <p className="text-[10px] font-inter text-wk-metaGrey/70">This usually takes 5–10 seconds</p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-lg bg-wk-green/5 border border-wk-green/20">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-wk-green" />
            <h3 className="text-sm font-semibold font-inter text-wk-ink">AI Strategy Review</h3>
          </div>
          <p className="text-xs font-inter text-wk-metaGrey leading-relaxed">
            Analyze your headline, subline, and CTA against {config.brand_name}&rsquo;s editorial brand voice. Get scored feedback on tone, length, and engagement potential — plus specific rewrites you can apply with one click.
          </p>
        </div>

        {/* Brand Voice Toggle */}
        <button
          onClick={() => state.setUseBrandVoice(!state.useBrandVoice)}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs font-inter font-medium transition-colors ${
            state.useBrandVoice
              ? "border-easel-green/30 bg-easel-green/5 text-easel-green"
              : "border-wk-softGrey bg-white text-wk-metaGrey hover:text-wk-ink"
          }`}
        >
          {state.useBrandVoice ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{state.useBrandVoice ? "Brand voice ON — analysis uses source-derived DNA" : "Brand voice OFF — generic analysis"}</span>
        </button>

        {/* Active DNA Voice Signals */}
        {state.useBrandVoice && (
          <div className="space-y-2">
            {dnaLoading ? (
              <div className="flex items-center gap-2 text-[11px] text-wk-metaGrey font-inter">
                <Loader2 className="w-3 h-3 animate-spin" />
                Loading voice signals...
              </div>
            ) : voiceSignals.length > 0 ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Dna className="w-3 h-3 text-wk-green" />
                  <span className="text-[10px] font-inter font-semibold text-wk-metaGrey uppercase tracking-wider">
                    Active Voice Signals
                  </span>
                </div>
                {voiceSignals.slice(0, 3).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-start gap-2 px-2.5 py-1.5 rounded-md bg-wk-green/5 border border-wk-green/10"
                  >
                    <span className="text-[10px] font-inter text-wk-green font-medium shrink-0 mt-0.5">
                      {s.confidence}%
                    </span>
                    <span className="text-[11px] font-inter text-wk-ink leading-snug">{s.signal}</span>
                  </div>
                ))}
                {voiceSignals.length > 3 && (
                  <p className="text-[10px] font-inter text-wk-metaGrey pl-1">
                    +{voiceSignals.length - 3} more signals
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-md bg-amber-50 border border-amber-200">
                <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
                <p className="text-[11px] font-inter text-amber-700">
                  No accepted voice signals yet. Accept DNA suggestions in Brand Sources to unlock brand-specific analysis.
                </p>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="text-[10px] font-inter font-medium text-wk-metaGrey uppercase tracking-wider mb-2 block">
            Provider
          </label>
          <div className="flex gap-2">
            {(["openai", "anthropic"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setProvider(p)}
                disabled={providerLoading}
                className={`flex-1 px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors ${
                  provider === p
                    ? "bg-wk-ink text-white"
                    : "bg-white border border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
                } ${providerLoading ? "opacity-60 cursor-wait" : ""}`}
              >
                {p === "openai" ? "OpenAI" : "Claude"}
              </button>
            ))}
          </div>
          {organizationId && providerLoading && (
            <p className="text-[10px] text-wk-metaGrey font-inter mt-1">Loading default provider from org settings...</p>
          )}
        </div>

        <button
          onClick={runAnalysis}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-wk-ink text-white text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Analyze Current Copy
        </button>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-inter text-red-700">
            {error}
          </div>
        )}
      </div>
    );
  }

  const overallColor = analysis.overallScore >= 80 ? "text-emerald-600" : analysis.overallScore >= 60 ? "text-amber-600" : "text-red-600";
  const overallBg = analysis.overallScore >= 80 ? "bg-emerald-50" : analysis.overallScore >= 60 ? "bg-amber-50" : "bg-red-50";
  const overallBorder = analysis.overallScore >= 80 ? "border-emerald-200" : analysis.overallScore >= 60 ? "border-amber-200" : "border-red-200";

  return (
    <div className="space-y-4">
      {/* Header with score */}
      <div className={`flex items-center gap-4 p-4 rounded-xl border ${overallBorder} ${overallBg}`}>
        <div className={`w-14 h-14 rounded-full border-2 ${overallBorder} ${overallColor} flex flex-col items-center justify-center shrink-0`}>
          <span className={`text-lg font-bold font-inter ${overallColor}`}>{analysis.overallScore}</span>
          <span className={`text-[9px] font-inter ${overallColor} -mt-0.5`}>score</span>
        </div>
        <div>
          <h3 className={`text-sm font-semibold font-inter ${overallColor}`}>
            {analysis.overallScore >= 80
              ? "Strong — ready to ship"
              : analysis.overallScore >= 60
              ? "Good — room to sharpen"
              : "Needs work — see suggestions"}
          </h3>
          <p className="text-[11px] font-inter text-wk-metaGrey mt-0.5">
            Analyzed against {config.brand_name}&rsquo;s editorial voice
          </p>
        </div>
      </div>

      {/* Score breakdown */}
      <div className="space-y-2">
        <ScoreRing score={analysis.tone.score} label="Tone & Voice" icon={Type} />
        <ScoreRing score={analysis.length.score} label="Length & Concision" icon={Ruler} />
        <ScoreRing score={analysis.engagement.score} label="Engagement Potential" icon={TrendingUp} />
      </div>

      {/* High-level feedback */}
      {(analysis.tone.suggestion || analysis.length.suggestion || analysis.engagement.suggestion) && (
        <div className="p-3 rounded-lg bg-wk-paper border border-wk-softGrey space-y-2">
          {analysis.tone.feedback && (
            <div className="flex items-start gap-2">
              <Lightbulb className="w-3.5 h-3.5 text-wk-green shrink-0 mt-0.5" />
              <p className="text-xs font-inter text-wk-ink leading-relaxed">{analysis.tone.feedback}</p>
            </div>
          )}
          {analysis.length.feedback && (
            <div className="flex items-start gap-2">
              <Ruler className="w-3.5 h-3.5 text-wk-metaGrey shrink-0 mt-0.5" />
              <p className="text-xs font-inter text-wk-metaGrey leading-relaxed">{analysis.length.feedback}</p>
            </div>
          )}
          {analysis.engagement.feedback && (
            <div className="flex items-start gap-2">
              <TrendingUp className="w-3.5 h-3.5 text-wk-metaGrey shrink-0 mt-0.5" />
              <p className="text-xs font-inter text-wk-metaGrey leading-relaxed">{analysis.engagement.feedback}</p>
            </div>
          )}
        </div>
      )}

      {/* Per-field cards */}
      <div className="space-y-3">
        <h4 className="text-[10px] font-inter font-semibold text-wk-metaGrey uppercase tracking-wider">
          Field-by-field analysis
        </h4>
        <FieldCard title="Headline" field={analysis.headline} onApply={applyHeadline} />
        <FieldCard title="Subline" field={analysis.subline} onApply={applySubline} />
        <FieldCard title="CTA" field={analysis.cta} onApply={applyCta} />
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <button
          onClick={() => setAnalysis(null)}
          className="flex-1 px-3 py-2 rounded-lg border border-wk-softGrey text-xs font-inter text-wk-metaGrey hover:text-wk-ink hover:border-wk-green/30 transition-colors"
        >
          Clear results
        </button>
        <button
          onClick={runAnalysis}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-wk-ink text-white text-xs font-inter font-medium hover:bg-wk-soft-black transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Re-analyze
        </button>
      </div>
    </div>
  );
}