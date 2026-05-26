import { useState, useCallback } from "react";
import { Sparkles, Tag, Check } from "lucide-react";
import type { DNASuggestion } from "@/types/dna";

export interface CopyAlternative {
  tone: string;
  toneLabel: string;
  text: string;
  color: string;
}

interface CopyAlternativesProps {
  currentText: string;
  fieldLabel: string;
  maxWords: number;
  onApply: (text: string) => void;
  useBrandVoice?: boolean;
  dnaSuggestions?: DNASuggestion[];
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function generateAlternatives(text: string, field: string, dnaSuggestions: DNASuggestion[] | undefined): CopyAlternative[] {
  const plainText = stripHtml(text);
  if (!plainText || plainText.length < 2) {
    return [];
  }

  const base = plainText;
  const words = base.split(/\s+/);

  // If brand voice is ON and we have DNA voice signals, derive tones from them
  const voiceSignals = (dnaSuggestions || []).filter(
    (s) => s.category.toLowerCase() === "voice"
  );

  if (voiceSignals.length > 0) {
    return generateDNABasedAlternatives(base, words, field, voiceSignals);
  }

  // Fallback to generic tone variants
  return generateGenericAlternatives(base, words, field);
}

function generateDNABasedAlternatives(
  base: string,
  words: string[],
  field: string,
  voiceSignals: DNASuggestion[]
): CopyAlternative[] {
  const tones: CopyAlternative[] = [];

  // Signal 1: Use the primary voice signal as-is (e.g., "Warm and conversational")
  const primary = voiceSignals[0];
  if (primary) {
    tones.push({
      tone: "primary-voice",
      toneLabel: primary.signal.split(":")[0] || "Brand Voice",
      text: base,
      color: "var(--wk-green)",
    });
  }

  // Signal 2: If second signal exists, transform toward that tone
  if (voiceSignals.length > 1) {
    const secondary = voiceSignals[1];
    // For headlines: prepend an action word derived from secondary tone
    if (field === "headline" && words.length > 1) {
      const actionWords = ["Discover", "Explore", "Meet", "Enter", "Listen to"];
      const prefix = actionWords[base.length % actionWords.length];
      const rest = words.slice(1).join(" ");
      if (rest) {
        tones.push({
          tone: "secondary-voice",
          toneLabel: secondary.signal.split(":")[0] || "Alt Voice",
          text: `${prefix} ${rest}`,
          color: "var(--wk-rust)",
        });
      }
    }
    // For subline/CTA: append contextual phrase
    if ((field === "subline" || field === "cta") && base.length < 80) {
      const contextualPhrases = [
        " — a story worth hearing",
        " — entering the culture",
        " — from the source",
      ];
      const phrase = contextualPhrases[base.length % contextualPhrases.length];
      if (!base.endsWith(phrase)) {
        tones.push({
          tone: "secondary-voice",
          toneLabel: secondary.signal.split(":")[0] || "Alt Voice",
          text: `${base}${phrase}`,
          color: "var(--wk-rust)",
        });
      }
    }
  }

  // Signal 3: Minimal — stripped down, precise
  const minimal = words.slice(0, Math.min(3, words.length)).join(" ");
  if (minimal !== base && minimal.length > 3) {
    tones.push({
      tone: "minimal",
      toneLabel: "Minimal",
      text: minimal,
      color: "var(--wk-ink)",
    });
  }

  // Signal 4: If we have a differentiation signal, use it for a bold variant
  // (handled by caller since we only pass voice signals — but we can detect from text)
  if (field === "cta" && words.length <= 4) {
    const ctaBoosters = ["Explore", "Discover", "Enter", "See", "Listen", "Join"];
    const first = words[0] || "";
    if (!ctaBoosters.some((b) => first.toLowerCase().startsWith(b.toLowerCase()))) {
      const prefix = ctaBoosters[base.length % ctaBoosters.length];
      const rest = words.slice(1).join(" ");
      tones.push({
        tone: "bold",
        toneLabel: "Bold",
        text: rest ? `${prefix} ${rest}` : prefix,
        color: "var(--wk-green)",
      });
    }
  }

  return tones.filter((t) => t.text !== base && t.text.length > 0);
}

function generateGenericAlternatives(base: string, words: string[], field: string): CopyAlternative[] {
  const tones: CopyAlternative[] = [];

  // Warm — softer, more emotional
  tones.push({
    tone: "warm",
    toneLabel: "Warm",
    text: base.length > 20 && !base.endsWith(".") ? `${base}.` : base,
    color: "var(--wk-rust)",
  });

  // Neutral — factual, direct
  tones.push({
    tone: "neutral",
    toneLabel: "Neutral",
    text: base,
    color: "var(--wk-meta-grey)",
  });

  // Bold — punchier, more assertive
  const boldVariants: Record<string, string[]> = {
    headline: ["Meet", "Discover", "Enter", "Listen to", "Watch"],
    subline: ["The", "From", "A voice", "The sound", "A story"],
    cta: ["Explore", "Discover", "Enter", "See", "Listen"],
  };
  const boldPrefixes = boldVariants[field] || boldVariants.headline;
  const firstWord = words[0] || "";
  if (!boldPrefixes.some((p) => firstWord.toLowerCase().startsWith(p.toLowerCase()))) {
    const prefix = boldPrefixes[Math.floor(Math.random() * boldPrefixes.length)];
    const rest = words.slice(1).join(" ");
    const boldText = rest ? `${prefix} ${rest}` : prefix;
    tones.push({
      tone: "bold",
      toneLabel: "Bold",
      text: boldText,
      color: "var(--wk-green)",
    });
  }

  // Minimal — stripped down
  const minimal = words.slice(0, Math.min(3, words.length)).join(" ");
  if (minimal !== base && minimal.length > 3) {
    tones.push({
      tone: "minimal",
      toneLabel: "Minimal",
      text: minimal,
      color: "var(--wk-ink)",
    });
  }

  // Cultural — deeper, contextual
  const culturalSuffixes = [" — a story worth hearing", " — entering the culture", " — from the source", ""];
  const suffix = culturalSuffixes[Math.floor(Math.random() * culturalSuffixes.length)];
  if (suffix && field === "subline" && base.length < 60) {
    tones.push({
      tone: "editorial",
      toneLabel: "Editorial",
      text: `${base}${suffix}`,
      color: "var(--wk-rust)",
    });
  } else if (field === "headline") {
    const culturalPrefixes = ["Inside ", "The world of ", "Mapping ", "Notes on "];
    const cp = culturalPrefixes[Math.floor(Math.random() * culturalPrefixes.length)];
    if (!base.toLowerCase().startsWith(cp.toLowerCase())) {
      tones.push({
        tone: "editorial",
        toneLabel: "Editorial",
        text: `${cp}${base}`,
        color: "var(--wk-rust)",
      });
    }
  }

  return tones.filter((t) => t.text !== base && t.text.length > 0);
}

export default function CopyAlternatives({ currentText, fieldLabel, maxWords, onApply, useBrandVoice = true, dnaSuggestions }: CopyAlternativesProps) {
  const [alternatives, setAlternatives] = useState<CopyAlternative[]>([]);
  const [generating, setGenerating] = useState(false);
  const [selectedTone, setSelectedTone] = useState<string | null>(null);

  const generate = useCallback(() => {
    setGenerating(true);
    setTimeout(() => {
      const signals = useBrandVoice ? dnaSuggestions : undefined;
      const alts = generateAlternatives(
        currentText,
        fieldLabel.toLowerCase().includes("headline") ? "headline" : fieldLabel.toLowerCase().includes("subline") ? "subline" : "cta",
        signals
      );
      setAlternatives(alts);
      setGenerating(false);
      setSelectedTone(null);
    }, 400);
  }, [currentText, fieldLabel, useBrandVoice, dnaSuggestions]);

  function wordCount(text: string) {
    const plain = stripHtml(text);
    return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  }

  const grouped = alternatives.reduce<Record<string, CopyAlternative[]>>((acc, alt) => {
    acc[alt.tone] = acc[alt.tone] || [];
    acc[alt.tone].push(alt);
    return acc;
  }, {});

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-wk-green" />
          <span className="text-[11px] font-inter font-medium text-wk-ink">
            Alternatives for {fieldLabel}
          </span>
        </div>
        <button
          onClick={generate}
          disabled={generating || !stripHtml(currentText)}
          className="text-[11px] font-inter text-wk-green hover:underline disabled:opacity-40 disabled:hover:no-underline"
        >
          {generating ? "Generating..." : "Regenerate"}
        </button>
      </div>

      {alternatives.length === 0 && !generating && (
        <button
          onClick={generate}
          className="w-full py-3 rounded-lg border border-dashed border-wk-softGrey text-[11px] font-inter text-wk-metaGrey hover:border-wk-green/40 hover:text-wk-ink transition-colors flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-3 h-3" />
          Generate tone-tagged alternatives
        </button>
      )}

      {generating && (
        <div className="py-4 text-center">
          <div className="w-4 h-4 border-2 border-wk-green border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <span className="text-[11px] text-wk-metaGrey font-inter">Generating variants...</span>
        </div>
      )}

      {Object.entries(grouped).map(([tone, alts]) => (
        <div key={tone} className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Tag className="w-3 h-3" style={{ color: alts[0]?.color || "var(--wk-meta-grey)" }} />
            <span
              className="text-[10px] font-inter font-semibold uppercase tracking-wider"
              style={{ color: alts[0]?.color || "var(--wk-meta-grey)" }}
            >
              {alts[0]?.toneLabel || tone}
            </span>
          </div>
          {alts.map((alt, i) => {
            const wc = wordCount(alt.text);
            const overLimit = wc > maxWords;
            const isSelected = selectedTone === `${tone}-${i}`;
            return (
              <button
                key={i}
                onClick={() => {
                  setSelectedTone(`${tone}-${i}`);
                  onApply(alt.text);
                }}
                className={`w-full text-left px-3 py-2 rounded-md text-xs font-inter transition-all flex items-start gap-2 ${
                  isSelected
                    ? "bg-wk-green/10 border border-wk-green/30"
                    : "bg-wk-paper border border-transparent hover:border-wk-softGrey"
                }`}
              >
                <span className="mt-0.5 shrink-0">
                  {isSelected ? (
                    <Check className="w-3 h-3 text-wk-green" />
                  ) : (
                    <span className="w-3 h-3 rounded-full border border-wk-softGrey block" />
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <span className="text-wk-ink">{alt.text}</span>
                  <span className={`text-[10px] ml-2 ${overLimit ? "text-red-500 font-medium" : "text-wk-metaGrey"}`}>
                    {wc} words
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}