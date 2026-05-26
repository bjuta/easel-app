import { useState, useEffect, useRef, useCallback } from "react";
import {
  Sparkles,
  ArrowRight,
  Download,
  CheckCircle2,
  Wand2,
  Palette,
  Layers,
} from "lucide-react";

/* ─── Mock Data ─── */
export interface EntityData {
  type: string;
  label: string;
  headline: string;
  subline: string;
  cta: string;
  bg: string;
  defaultAccent: string;
  score: number;
  darkText?: boolean;
  suggestions: string[];
}

export const DEMO_ENTITIES: EntityData[] = [
  {
    type: "brand",
    label: "Brand Profile",
    headline: "Nova Studio",
    subline: "Redefining modern brand storytelling at scale",
    cta: "Read profile →",
    bg: "#3d4f5f",
    defaultAccent: "#c45d3a",
    score: 87,
    suggestions: [
      "Brand storytelling built for the next generation",
      "Creative direction that hits differently",
      "The studio behind the world’s fastest-growing brands",
    ],
  },
  {
    type: "release",
    label: "New Release",
    headline: "Soft Steel EP",
    subline: "Out now — twelve tracks of late-night soul",
    cta: "Listen now →",
    bg: "#1e1814",
    defaultAccent: "#d4a853",
    score: 92,
    suggestions: [
      "Twelve tracks, one feeling: after-midnight soul",
      "The EP that redefines independent sound",
      "Soft steel. Hard emotions. Out everywhere.",
    ],
  },
  {
    type: "essay",
    label: "Editorial Essay",
    headline: "The New Wave",
    subline: "How independent artists are rewriting the rules of intimacy",
    cta: "Read essay →",
    bg: "#fcfcfa",
    defaultAccent: "#b8522f",
    score: 84,
    darkText: true,
    suggestions: [
      "Intimacy, reimagined through an independent lens",
      "The sound of a generation learning to feel out loud",
      "Why independent brands are reshaping the market",
    ],
  },
  {
    type: "ranked",
    label: "Ranked Drop",
    headline: "#1 This Week",
    subline: "Independent brands — the story dominating the market",
    cta: "View ranked →",
    bg: "#8b3a1f",
    defaultAccent: "#d4a853",
    score: 89,
    suggestions: [
      "The genre that owned summer 2026",
      "From home studios to global playlists",
      "Independent brands: the market story nobody saw coming",
    ],
  },
];

export const DEMO_FORMATS = [
  { key: "feed", label: "Feed", ratio: "aspect-square", w: "w-56 md:w-64" },
  { key: "story", label: "Story", ratio: "aspect-[9/16]", w: "w-40 md:w-48" },
  { key: "portrait", label: "Portrait", ratio: "aspect-[3/4]", w: "w-48 md:w-56" },
  { key: "print", label: "Print", ratio: "aspect-[3/4]", w: "w-48 md:w-56" },
] as const;

export const DEMO_BRAND_COLORS = [
  { key: "green", label: "Olive", hex: "#c45d3a" },
  { key: "gold", label: "Gold", hex: "#d4a853" },
  { key: "rust", label: "Rust", hex: "#b8522f" },
] as const;

/* ─── Props ─── */
interface DemoEditorProps {
  initialEntityIdx?: number;
  initialFormat?: string;
  initialBrandColor?: string;
  onStateChange?: (state: {
    entityIdx: number;
    format: string;
    brandColor: string;
  }) => void;
}

/* ─── Sub-components ─── */
function ScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 15.9;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div className="relative w-10 h-10 shrink-0">
      <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="15.9" fill="none" stroke="#eceae6" strokeWidth="3" />
        <circle
          cx="18" cy="18" r="15.9" fill="none" stroke="#c45d3a" strokeWidth="3"
          strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s ease-out" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-inter font-bold text-wk-ink">
        {score}
      </span>
    </div>
  );
}

function ProgressBar({ value, label }: { value: number; label?: string }) {
  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-[9px] font-inter text-wk-meta-grey w-16">{label}</span>}
      <div className="flex-1 h-1.5 rounded-full bg-wk-soft-grey overflow-hidden">
        <div
          className="h-full rounded-full bg-wk-green transition-all duration-500"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-[9px] font-inter text-wk-ink w-6 text-right">{value}%</span>
    </div>
  );
}

export default function DemoEditor({
  initialEntityIdx = 0,
  initialFormat = "feed",
  initialBrandColor = "green",
  onStateChange,
}: DemoEditorProps) {
  const [entityIdx, setEntityIdx] = useState(initialEntityIdx);
  const [format, setFormat] = useState(initialFormat);
  const [brandColor, setBrandColor] = useState(initialBrandColor);
  const [subline, setSubline] = useState(DEMO_ENTITIES[initialEntityIdx].subline);
  const [isGenerating, setIsGenerating] = useState(false);
  const [typedSubline, setTypedSubline] = useState("");
  const [appliedSuggestion, setAppliedSuggestion] = useState<number | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportDone, setExportDone] = useState(false);
  const [justApplied, setJustApplied] = useState(false);
  const typingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const entity = DEMO_ENTITIES[entityIdx];
  const accent =
    DEMO_BRAND_COLORS.find((c) => c.key === brandColor)?.hex ?? entity.defaultAccent;
  const currentScore = entity.score + (appliedSuggestion !== null ? 4 : 0);

  /* Sync state upward */
  const stateRef = useRef({ entityIdx, format, brandColor });
  useEffect(() => {
    stateRef.current = { entityIdx, format, brandColor };
    onStateChange?.({ entityIdx, format, brandColor });
  }, [entityIdx, format, brandColor, onStateChange]);

  /* Expose current state for parent imperatively if needed */
  useEffect(() => {
    (DemoEditor as any)._getCurrentState = () => stateRef.current;
    return () => {
      delete (DemoEditor as any)._getCurrentState;
    };
  }, []);

  // Reset subline when entity changes
  useEffect(() => {
    setSubline(entity.subline);
    setTypedSubline("");
    setAppliedSuggestion(null);
    setJustApplied(false);
  }, [entityIdx, entity.subline]);

  const handleGenerate = useCallback(() => {
    if (isGenerating) return;
    setIsGenerating(true);
    setTypedSubline("");
    setAppliedSuggestion(null);
    setJustApplied(false);

    const target = subline;
    let i = 0;
    if (typingRef.current) clearInterval(typingRef.current);
    typingRef.current = setInterval(() => {
      i++;
      setTypedSubline(target.slice(0, i));
      if (i >= target.length) {
        if (typingRef.current) clearInterval(typingRef.current);
        setIsGenerating(false);
      }
    }, 30);
  }, [isGenerating, subline]);

  const applySuggestion = useCallback((idx: number, text: string) => {
    setSubline(text);
    setAppliedSuggestion(idx);
    setTypedSubline("");
    setJustApplied(true);
    setTimeout(() => setJustApplied(false), 800);
  }, []);

  const handleExport = useCallback(() => {
    setShowExport(true);
    setExportProgress(0);
    setExportDone(false);
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 15 + 5;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setExportDone(true);
      }
      setExportProgress(Math.min(p, 100));
    }, 200);
  }, []);

  const formatDef = DEMO_FORMATS.find((f) => f.key === format) ?? DEMO_FORMATS[0];
  const displaySubline = isGenerating ? typedSubline : subline;
  const textColor = entity.darkText ? "#2a1810" : "#ffffff";

  return (
    <div className="flex flex-col md:grid md:grid-cols-[200px_1fr_220px] h-full bg-wk-paper">
      {/* ─── LEFT SIDEBAR ─── */}
      <div className="border-r border-wk-soft-grey bg-white/60 p-3 space-y-3 overflow-y-auto studio-scroll">
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-wkMd text-xs font-inter font-medium transition-all whitespace-nowrap ${
            isGenerating
              ? "bg-wk-green/20 text-wk-green cursor-wait"
              : "bg-wk-ink text-white hover:bg-wk-soft-black"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isGenerating ? "Generating..." : "Generate with AI"}
        </button>

        <div className="h-px bg-wk-soft-grey" />

        <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider">
          Entity Type
        </div>
        <div className="space-y-1.5">
          {DEMO_ENTITIES.map((e, i) => (
            <button
              key={e.type}
              onClick={() => setEntityIdx(i)}
              className={`w-full text-left px-2.5 py-2 rounded-wkSm border text-xs font-inter transition-all ${
                entityIdx === i
                  ? "border-wk-green/30 bg-wk-green/5 text-wk-ink"
                  : "border-wk-soft-grey bg-white text-wk-meta-grey hover:text-wk-ink hover:border-wk-meta-grey"
              }`}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-wkSm shrink-0"
                  style={{ backgroundColor: e.bg }}
                />
                <span className="font-medium">{e.label}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="h-px bg-wk-soft-grey" />

        <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider flex items-center gap-1">
          <Layers className="w-3 h-3" />
          Format
        </div>
        <div className="grid grid-cols-2 gap-1">
          {DEMO_FORMATS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFormat(f.key)}
              className={`px-2 py-1.5 rounded-wkSm text-[10px] font-inter font-medium border transition-all whitespace-nowrap ${
                format === f.key
                  ? "bg-wk-ink text-white border-wk-ink"
                  : "bg-white text-wk-meta-grey border-wk-soft-grey hover:border-wk-meta-grey"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── CENTER CANVAS ─── */}
      <div className="relative bg-wk-paper flex flex-col min-h-0">
        {/* Format tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-wk-soft-grey bg-white/40 shrink-0">
          {DEMO_FORMATS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFormat(f.key)}
              className={`px-3 py-1 rounded-wkSm text-[11px] font-inter font-medium transition-all border ${
                format === f.key
                  ? "bg-wk-ink text-white border-wk-ink"
                  : "bg-transparent text-wk-meta-grey border-transparent hover:text-wk-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1.5">
            <span className="text-[9px] font-inter text-wk-meta-grey">Auto-save</span>
            <span className="w-1.5 h-1.5 rounded-full bg-wk-green" />
          </div>
        </div>

        {/* Canvas area */}
        <div className="flex-1 flex items-center justify-center p-4 md:p-6 overflow-y-auto studio-scroll">
          <div
            className={`relative ${formatDef.ratio} ${formatDef.w} rounded-wkLg overflow-hidden shadow-wkMd transition-all duration-500`}
            style={{ backgroundColor: entity.bg }}
          >
            {/* Content based on format */}
            {format === "feed" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center">
                <span
                  className="text-[9px] font-inter font-semibold uppercase tracking-wider mb-3 px-2 py-0.5 rounded-wkSm"
                  style={{
                    color: accent,
                    backgroundColor: `${accent}18`,
                    border: `1px solid ${accent}40`,
                  }}
                >
                  {entity.label}
                </span>
                <h3
                  className="font-garamond text-2xl md:text-3xl font-semibold leading-tight mb-2"
                  style={{ color: textColor }}
                >
                  {entity.headline}
                </h3>
                <p
                  className="text-[11px] font-inter leading-relaxed max-w-[90%]"
                  style={{ color: textColor, opacity: 0.8 }}
                >
                  {displaySubline}
                  {isGenerating && (
                    <span
                      className="inline-block w-[2px] h-[14px] ml-0.5 align-middle"
                      style={{
                        backgroundColor: accent,
                        animation: "blink-cursor 0.8s step-end infinite",
                      }}
                    />
                  )}
                </p>
                <span
                  className="mt-3 text-[10px] font-inter font-medium px-3 py-1 rounded-wkSm"
                  style={{ color: accent, border: `1px solid ${accent}50` }}
                >
                  {entity.cta}
                </span>
              </div>
            )}

            {format === "story" && (
              <div className="absolute inset-0 flex flex-col justify-end p-4">
                <span
                  className="text-[8px] font-inter font-semibold uppercase tracking-wider mb-2 px-1.5 py-0.5 rounded-wkSm w-fit"
                  style={{
                    color: accent,
                    backgroundColor: `${accent}18`,
                    border: `1px solid ${accent}40`,
                  }}
                >
                  {entity.label}
                </span>
                <h3
                  className="font-garamond text-3xl md:text-4xl font-semibold leading-[0.95] mb-2"
                  style={{ color: textColor }}
                >
                  {entity.headline}
                </h3>
                <p
                  className="text-[11px] font-inter leading-relaxed"
                  style={{ color: textColor, opacity: 0.75 }}
                >
                  {displaySubline}
                  {isGenerating && (
                    <span
                      className="inline-block w-[2px] h-[14px] ml-0.5 align-middle"
                      style={{
                        backgroundColor: accent,
                        animation: "blink-cursor 0.8s step-end infinite",
                      }}
                    />
                  )}
                </p>
              </div>
            )}

            {format === "portrait" && (
              <div className="absolute inset-0 flex flex-col p-5">
                <div className="flex items-start justify-between mb-auto">
                  <span
                    className="text-[8px] font-inter font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-wkSm"
                    style={{
                      color: accent,
                      backgroundColor: `${accent}18`,
                      border: `1px solid ${accent}40`,
                    }}
                  >
                    {entity.label}
                  </span>
                  <span className="text-[8px] font-inter" style={{ color: textColor, opacity: 0.5 }}>
                    Easel
                  </span>
                </div>
                <h3
                  className="font-garamond text-2xl font-semibold leading-tight mb-1.5"
                  style={{ color: textColor }}
                >
                  {entity.headline}
                </h3>
                <p
                  className="text-[11px] font-inter leading-relaxed"
                  style={{ color: textColor, opacity: 0.8 }}
                >
                  {displaySubline}
                  {isGenerating && (
                    <span
                      className="inline-block w-[2px] h-[14px] ml-0.5 align-middle"
                      style={{
                        backgroundColor: accent,
                        animation: "blink-cursor 0.8s step-end infinite",
                      }}
                    />
                  )}
                </p>
                <span
                  className="mt-3 text-[10px] font-inter font-medium w-fit px-2.5 py-1 rounded-wkSm"
                  style={{ color: accent, border: `1px solid ${accent}50` }}
                >
                  {entity.cta}
                </span>
              </div>
            )}

            {format === "print" && (
              <div className="absolute inset-0 flex flex-col p-6">
                <span
                  className="text-[8px] font-inter font-semibold uppercase tracking-wider mb-4 px-1.5 py-0.5 rounded-wkSm w-fit"
                  style={{
                    color: accent,
                    backgroundColor: `${accent}18`,
                    border: `1px solid ${accent}40`,
                  }}
                >
                  {entity.label}
                </span>
                <h3
                  className="font-garamond text-[28px] font-semibold leading-[1.05] mb-3"
                  style={{ color: textColor }}
                >
                  {entity.headline}
                </h3>
                <div className="w-8 h-px mb-3" style={{ backgroundColor: accent, opacity: 0.5 }} />
                <p
                  className="text-[11px] font-inter leading-relaxed"
                  style={{ color: textColor, opacity: 0.75 }}
                >
                  {displaySubline}
                  {isGenerating && (
                    <span
                      className="inline-block w-[2px] h-[14px] ml-0.5 align-middle"
                      style={{
                        backgroundColor: accent,
                        animation: "blink-cursor 0.8s step-end infinite",
                      }}
                    />
                  )}
                </p>
                <div className="mt-auto flex items-center justify-between">
                  <span className="text-[8px] font-inter" style={{ color: textColor, opacity: 0.4 }}>
                    Easel Editorial
                  </span>
                  <span
                    className="text-[9px] font-inter font-medium px-2 py-0.5 rounded-wkSm"
                    style={{ color: accent, border: `1px solid ${accent}50` }}
                  >
                    {entity.cta.replace(" →", "")}
                  </span>
                </div>
              </div>
            )}

            {/* AI Score badge */}
            <div
              className="absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded-wkSm bg-black/20 backdrop-blur-sm"
              style={{ transition: "all 0.3s ease" }}
            >
              <Sparkles className="w-2.5 h-2.5" style={{ color: accent }} />
              <span className="text-[9px] font-inter font-bold" style={{ color: accent }}>
                {currentScore}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-wk-soft-grey bg-white/40 shrink-0">
          <span className="text-[9px] font-inter text-wk-meta-grey">
            v{entityIdx + 1} · {formatDef.label} ·{" "}
            {DEMO_BRAND_COLORS.find((c) => c.key === brandColor)?.label}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-wk-ink text-white rounded-wkSm text-[11px] font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* ─── RIGHT PANEL ─── */}
      <div className="border-l border-wk-soft-grey bg-white/60 p-3 space-y-4 overflow-y-auto studio-scroll">
        {/* AI Strategy */}
        <div>
          <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mb-2 flex items-center gap-1">
            <Wand2 className="w-3 h-3" />
            AI Strategy
          </div>
          <div className="flex items-center gap-2 mb-3">
            <ScoreRing score={currentScore} />
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-inter font-medium text-wk-ink mb-0.5">
                Overall score
              </div>
              <div className="h-1 rounded-full bg-wk-soft-grey overflow-hidden">
                <div
                  className="h-full rounded-full bg-wk-green transition-all duration-500"
                  style={{ width: `${currentScore}%` }}
                />
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <ProgressBar value={Math.min(currentScore + 3, 99)} label="Tone match" />
            <ProgressBar value={Math.min(currentScore + 6, 99)} label="Length" />
            <ProgressBar value={Math.min(currentScore - 2, 99)} label="Hashtags" />
            <ProgressBar value={Math.min(currentScore + 1, 99)} label="Engagement" />
          </div>
        </div>

        <div className="h-px bg-wk-soft-grey" />

        {/* AI Suggestions */}
        <div>
          <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mb-2">
            Copy Suggestions
          </div>
          <div className="space-y-1.5">
            {entity.suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => applySuggestion(i, s)}
                className={`w-full text-left px-2.5 py-2 rounded-wkSm border text-[10px] font-inter leading-snug transition-all ${
                  appliedSuggestion === i
                    ? "border-wk-green/40 bg-wk-green/5 text-wk-ink"
                    : "border-wk-soft-grey bg-white text-wk-meta-grey hover:border-wk-meta-grey hover:text-wk-ink"
                }`}
              >
                <span className="text-wk-green font-medium">{i + 1}.</span>{" "}
                {s}
                {appliedSuggestion === i && (
                  <span className="inline-flex items-center gap-0.5 ml-1 text-wk-green">
                    <CheckCircle2 className="w-3 h-3" />
                  </span>
                )}
              </button>
            ))}
          </div>
          {justApplied && (
            <p className="mt-1.5 text-[9px] font-inter text-wk-green animate-pulse">
              Copy updated on canvas
            </p>
          )}
        </div>

        <div className="h-px bg-wk-soft-grey" />

        {/* Brand Colors */}
        <div>
          <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mb-2 flex items-center gap-1">
            <Palette className="w-3 h-3" />
            Brand Accent
          </div>
          <div className="flex items-center gap-2">
            {DEMO_BRAND_COLORS.map((c) => (
              <button
                key={c.key}
                onClick={() => setBrandColor(c.key)}
                className={`w-8 h-8 rounded-full border-2 transition-all ${
                  brandColor === c.key
                    ? "border-wk-ink scale-110"
                    : "border-transparent hover:scale-105"
                }`}
                style={{ backgroundColor: c.hex }}
                title={c.label}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ─── EXPORT OVERLAY ─── */}
      {showExport && (
        <div
          className="absolute inset-0 z-20 bg-wk-ink/60 backdrop-blur-sm flex items-center justify-center"
          onClick={() => !exportDone && setShowExport(false)}
        >
          <div
            className="bg-white rounded-wkXl p-5 w-72 shadow-wkXl"
            style={{ animation: "modal-content-in 0.25s ease-out forwards" }}
          >
            <h4 className="font-garamond text-base font-semibold text-wk-ink mb-3">
              {exportDone ? "Export Complete" : "Exporting Assets..."}
            </h4>
            <div className="space-y-2 mb-3">
              {[
                `${entity.headline.toLowerCase().replace(/\s+/g, "-")}-feed.png`,
                `${entity.headline.toLowerCase().replace(/\s+/g, "-")}-story.png`,
                `${entity.headline.toLowerCase().replace(/\s+/g, "-")}-portrait.png`,
              ].map((name, i) => (
                <div key={name} className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded-wkSm flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor:
                        exportProgress > (i + 1) * 33 ? "#c45d3a15" : "#eceae6",
                      border: `1px solid ${exportProgress > (i + 1) * 33 ? "#c45d3a40" : "#eceae6"}`,
                    }}
                  >
                    {exportProgress > (i + 1) * 33 ? (
                      <CheckCircle2 className="w-2.5 h-2.5 text-wk-green" />
                    ) : (
                      <Download className="w-2.5 h-2.5 text-wk-meta-grey" />
                    )}
                  </div>
                  <span className="text-[10px] font-inter text-wk-meta-grey truncate flex-1">
                    {name}
                  </span>
                </div>
              ))}
            </div>
            <div className="h-2 rounded-full bg-wk-soft-grey overflow-hidden mb-3">
              <div
                className="h-full rounded-full bg-wk-green transition-all duration-200"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
            {exportDone ? (
              <button
                onClick={() => setShowExport(false)}
                className="w-full py-2 bg-wk-green text-wk-ink rounded-wkMd text-xs font-inter font-semibold hover:opacity-90 transition-opacity"
              >
                Done
              </button>
            ) : (
              <p className="text-[10px] font-inter text-wk-meta-grey text-center">
                Preparing {formatDef.label.toLowerCase()} export...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}