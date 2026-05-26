import { useState, useEffect, useCallback } from "react";
import {
  PenTool,
  Target,
  Palette,
  Layers,
  Image,
  BookOpen,
  Users,
  GitCompare,
  Sparkles,
  CheckCircle2,
  MessageSquare,
  ThumbsUp,
  RotateCcw,
  Download,
  Wand2,
} from "lucide-react";

/* ================================================================
   1. AI COPY GENERATION DEMO
   ================================================================ */
function AICopyDemo({ color }: { color: string }) {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState("");
  const fullText = "Redefining modern brand storytelling at scale";

  useEffect(() => {
    const t = setInterval(() => {
      setStep((s) => (s + 1) % 4);
    }, 3500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setTyped("");
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setTyped(fullText.slice(0, i));
      if (i >= fullText.length) clearInterval(interval);
    }, 35);
    return () => clearInterval(interval);
  }, [step]);

  const entities = ["Brand Profile", "Launch", "Ranked Drop", "Essay"];
  const titles = ["Nova Studio", "Studio Pro", "#1 This Week", "The New Wave"];

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-3">
        {/* Entity selector */}
        <div className="flex gap-2 justify-center">
          {entities.map((e, i) => (
            <button
              key={e}
              className="px-2.5 py-1 rounded-lg text-[10px] font-inter font-medium border transition-all whitespace-nowrap"
              style={{
                borderColor: step === i ? `${color}50` : "rgba(255,255,255,0.08)",
                backgroundColor: step === i ? `${color}12` : "rgba(255,255,255,0.02)",
                color: step === i ? color : "rgba(255,255,255,0.3)",
              }}
            >
              {e}
            </button>
          ))}
        </div>

        {/* Generating card */}
        <div
          className="rounded-xl p-4 border transition-all duration-500"
          style={{
            borderColor: `${color}20`,
            backgroundColor: "rgba(255,255,255,0.02)",
          }}
        >
          <div className="flex items-center gap-2 mb-3">
            <div
              className="w-6 h-6 rounded-md flex items-center justify-center"
              style={{ backgroundColor: `${color}15` }}
            >
              <Sparkles className="w-3 h-3" style={{ color }} />
            </div>
            <span className="text-[10px] font-inter font-medium" style={{ color }}>
              AI generating copy...
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span
                className="text-[9px] font-inter font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded"
                style={{
                  color,
                  backgroundColor: `${color}12`,
                  border: `1px solid ${color}30`,
                }}
              >
                {entities[step]}
              </span>
            </div>
            <h4 className="font-garamond text-lg font-semibold text-white leading-tight">
              {titles[step]}
            </h4>
            <p className="text-xs font-inter text-white/50 leading-relaxed min-h-[20px]">
              {typed}
              <span
                className="inline-block w-[2px] h-3 ml-0.5 align-middle"
                style={{
                  backgroundColor: color,
                  animation: "blink-cursor 0.8s step-end infinite",
                }}
              />
            </p>
          </div>
        </div>

        {/* Suggestions row */}
        <div className="flex gap-2">
          {["Headline", "Subline", "CTA"].map((label, i) => (
            <div
              key={label}
              className="flex-1 rounded-lg p-2 border transition-all duration-500"
              style={{
                borderColor: i === (step % 3) ? `${color}30` : "rgba(255,255,255,0.05)",
                backgroundColor: i === (step % 3) ? `${color}08` : "rgba(255,255,255,0.015)",
              }}
            >
              <span className="text-[9px] font-inter text-white/20 block mb-1">{label}</span>
              <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: i === (step % 3) ? "100%" : "30%",
                    backgroundColor: color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   2. AI STRATEGY PANEL DEMO
   ================================================================ */
function AIStrategyDemo({ color }: { color: string }) {
  const [score, setScore] = useState(72);
  const [bars, setBars] = useState([65, 80, 55, 90]);
  const labels = ["Tone match", "Length", "Hashtags", "Engagement"];

  useEffect(() => {
    const interval = setInterval(() => {
      const newScore = 70 + Math.floor(Math.random() * 25);
      setScore(newScore);
      setBars([
        60 + Math.floor(Math.random() * 35),
        70 + Math.floor(Math.random() * 25),
        50 + Math.floor(Math.random() * 40),
        75 + Math.floor(Math.random() * 20),
      ]);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const circumference = 2 * Math.PI * 28;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="w-full h-full flex items-center justify-center p-6">
      <div className="w-full max-w-xs flex items-center gap-5">
        {/* Score ring */}
        <div className="relative w-20 h-20 shrink-0">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
            <circle
              cx="32" cy="32" r="28" fill="none" stroke={color} strokeWidth="4"
              strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 0.8s ease-out" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-garamond text-xl font-semibold text-white">{score}</span>
            <span className="text-[8px] font-inter text-white/25">score</span>
          </div>
        </div>

        {/* Bars */}
        <div className="flex-1 space-y-2.5">
          {bars.map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-[9px] font-inter text-white/30 w-16">{labels[i]}</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.05)" }}>
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${v}%`, backgroundColor: color }}
                />
              </div>
              <span className="text-[9px] font-inter text-white/30 w-6 text-right">{v}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   3. BRAND CONFIGURATION DEMO
   ================================================================ */
function BrandConfigDemo({ color }: { color: string }) {
  const [activeColor, setActiveColor] = useState(0);
  const [fontIdx, setFontIdx] = useState(0);
  const colors = ["#c45d3a", "#d4a853", "#b8522f", "#8b7355"];
  const fonts = ["Garamond", "Inter", "Playfair", "DM Sans"];

  useEffect(() => {
    const t = setInterval(() => {
      setActiveColor((c) => (c + 1) % colors.length);
      setFontIdx((f) => (f + 1) % fonts.length);
    }, 2500);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xs space-y-4">
        {/* Color swatches */}
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-inter text-white/30">Brand Colors</span>
          <div className="flex gap-2">
            {colors.map((c, i) => (
              <button
                key={c}
                className="w-6 h-6 rounded-full border-2 transition-all duration-300"
                style={{
                  backgroundColor: c,
                  borderColor: activeColor === i ? "rgba(255,255,255,0.5)" : "transparent",
                  transform: activeColor === i ? "scale(1.15)" : "scale(1)",
                }}
              />
            ))}
          </div>
        </div>

        {/* Typography */}
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-inter text-white/30">Typography</span>
          <div className="flex gap-1.5">
            {fonts.map((f, i) => (
              <span
                key={f}
                className="px-2 py-1 rounded-md text-[9px] font-inter border transition-all duration-300 whitespace-nowrap"
                style={{
                  borderColor: fontIdx === i ? `${color}40` : "rgba(255,255,255,0.06)",
                  backgroundColor: fontIdx === i ? `${color}10` : "rgba(255,255,255,0.02)",
                  color: fontIdx === i ? color : "rgba(255,255,255,0.25)",
                }}
              >
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Live preview card */}
        <div
          className="rounded-xl p-4 border transition-all duration-500"
          style={{
            borderColor: `${colors[activeColor]}25`,
            backgroundColor: "rgba(255,255,255,0.02)",
          }}
        >
          <span
            className="text-[9px] font-inter font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded mb-2 inline-block"
            style={{
              color: colors[activeColor],
              backgroundColor: `${colors[activeColor]}12`,
              border: `1px solid ${colors[activeColor]}30`,
            }}
          >
            Live Preview
          </span>
          <h4
            className="text-sm font-semibold text-white leading-tight mb-1 transition-all duration-500"
            style={{ fontFamily: fonts[fontIdx] === "Garamond" ? "'EB Garamond', serif" : "'Inter', sans-serif" }}
          >
            Brand Consistency
          </h4>
          <p className="text-[10px] font-inter text-white/30 leading-relaxed">
            Every asset automatically inherits your locked brand settings — colors, fonts, spacing, and tone.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: colors[activeColor] }} />
            <div className="w-16 h-1 rounded-full" style={{ backgroundColor: `${colors[activeColor]}40` }} />
            <div className="w-8 h-1 rounded-full" style={{ backgroundColor: `${colors[activeColor]}20` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   4. MULTI-FORMAT COMPOSITIONS DEMO
   ================================================================ */
function FormatCompositionsDemo({ color }: { color: string }) {
  const [fmt, setFmt] = useState(0);
  const formats = [
    { key: "feed", label: "Feed", w: "w-28", h: "h-28", rounded: "rounded-lg" },
    { key: "story", label: "Story", w: "w-16", h: "h-36", rounded: "rounded-lg" },
    { key: "portrait", label: "Portrait", w: "w-24", h: "h-32", rounded: "rounded-lg" },
    { key: "print", label: "Print", w: "w-24", h: "h-32", rounded: "rounded-sm" },
  ];

  useEffect(() => {
    const t = setInterval(() => setFmt((f) => (f + 1) % formats.length), 2200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6">
      <div className="flex gap-2 mb-4">
        {formats.map((f, i) => (
          <button
            key={f.key}
            className="px-2.5 py-1 rounded-md text-[9px] font-inter font-medium border transition-all whitespace-nowrap"
            style={{
              borderColor: fmt === i ? `${color}50` : "rgba(255,255,255,0.06)",
              backgroundColor: fmt === i ? `${color}12` : "rgba(255,255,255,0.02)",
              color: fmt === i ? color : "rgba(255,255,255,0.3)",
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="relative flex items-center justify-center" style={{ width: 140, height: 160 }}>
        <div
          className={`relative ${formats[fmt].rounded} overflow-hidden border transition-all duration-700 ease-in-out flex flex-col items-center justify-center`}
          style={{
            width: fmt === 1 ? 64 : fmt === 0 ? 112 : 96,
            height: fmt === 1 ? 144 : fmt === 0 ? 112 : 128,
            borderColor: `${color}30`,
            backgroundColor: "rgba(255,255,255,0.02)",
          }}
        >
          <span
            className="text-[8px] font-inter font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded mb-2"
            style={{
              color,
              backgroundColor: `${color}12`,
              border: `1px solid ${color}30`,
            }}
          >
            {formats[fmt].label}
          </span>
          <h4 className="font-garamond text-sm font-semibold text-white leading-tight text-center px-2">
            Nova Studio
          </h4>
          <p className="text-[9px] font-inter text-white/30 text-center px-2 mt-1 leading-snug">
            {fmt === 1 ? "Independent Brand" : "Redefining modern brand storytelling at scale"}
          </p>

          {/* Reflow indicator */}
          <div className="absolute bottom-2 flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-1 h-1 rounded-full transition-all duration-500"
                style={{
                  backgroundColor: i === (fmt % 3) ? color : "rgba(255,255,255,0.1)",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <p className="text-[10px] font-inter text-white/20 mt-3 text-center">
        Copy reflows automatically per format
      </p>
    </div>
  );
}

/* ================================================================
   5. SMART IMAGE STUDIO DEMO
   ================================================================ */
function ImageStudioDemo({ color }: { color: string }) {
  const [cropMode, setCropMode] = useState(0);
  const crops = ["Smart Crop", "Face Center", "Safe Zone", "Platform"];

  useEffect(() => {
    const t = setInterval(() => setCropMode((c) => (c + 1) % crops.length), 2000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6">
      <div className="relative w-40 h-40 rounded-xl overflow-hidden border" style={{ borderColor: `${color}25` }}>
        {/* Image placeholder */}
        <div className="absolute inset-0" style={{ backgroundColor: "#1a1a2e" }}>
          {/* Abstract photo shapes */}
          <div className="absolute top-4 left-6 w-20 h-20 rounded-full opacity-20" style={{ backgroundColor: color }} />
          <div className="absolute bottom-6 right-4 w-14 h-14 rounded-full opacity-15" style={{ backgroundColor: "#d4a853" }} />
          <div className="absolute top-10 right-8 w-8 h-8 rounded-full opacity-10" style={{ backgroundColor: "#b8522f" }} />
        </div>

        {/* Crop overlay animation */}
        <div
          className="absolute inset-0 border-2 transition-all duration-700"
          style={{
            borderColor: `${color}60`,
            margin: cropMode === 0 ? 8 : cropMode === 1 ? "12px 20px" : cropMode === 2 ? "16px 12px" : "4px 4px",
          }}
        >
          {/* Corner handles */}
          <div className="absolute -top-1 -left-1 w-2 h-2 border-t-2 border-l-2" style={{ borderColor: color }} />
          <div className="absolute -top-1 -right-1 w-2 h-2 border-t-2 border-r-2" style={{ borderColor: color }} />
          <div className="absolute -bottom-1 -left-1 w-2 h-2 border-b-2 border-l-2" style={{ borderColor: color }} />
          <div className="absolute -bottom-1 -right-1 w-2 h-2 border-b-2 border-r-2" style={{ borderColor: color }} />

          {/* Face dot */}
          {cropMode === 1 && (
            <div
              className="absolute w-3 h-3 rounded-full border-2 transition-all duration-500"
              style={{
                borderColor: color,
                top: "30%",
                left: "40%",
                backgroundColor: `${color}30`,
              }}
            />
          )}

          {/* Safe zone grid */}
          {cropMode === 2 && (
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="border" style={{ borderColor: `${color}15` }} />
              ))}
            </div>
          )}
        </div>

        {/* Mode badge */}
        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-inter font-medium"
          style={{
            color,
            backgroundColor: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(4px)",
          }}
        >
          {crops[cropMode]}
        </div>
      </div>

      <div className="flex gap-3 mt-3">
        {["1:1", "9:16", "3:4", "A4"].map((r, i) => (
          <div
            key={r}
            className="px-2 py-0.5 rounded text-[9px] font-inter border transition-all"
            style={{
              borderColor: cropMode === i ? `${color}40` : "rgba(255,255,255,0.06)",
              color: cropMode === i ? color : "rgba(255,255,255,0.25)",
            }}
          >
            {r}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================
   6. CAMPAIGN PACKS DEMO
   ================================================================ */
function CampaignPacksDemo({ color }: { color: string }) {
  const [selected, setSelected] = useState([true, false, true, false]);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setSelected((s) => s.map(() => Math.random() > 0.5));
    }, 3000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!selected.some(Boolean)) return;
    setExporting(true);
    setProgress(0);
    let p = 0;
    const interval = setInterval(() => {
      p += 8;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setTimeout(() => setExporting(false), 600);
      }
      setProgress(Math.min(p, 100));
    }, 150);
    return () => clearInterval(interval);
  }, [selected]);

  const assets = [
    { label: "Feed Post", color: "#c45d3a" },
    { label: "Story", color: "#d4a853" },
    { label: "Portrait", color: "#b8522f" },
    { label: "Print", color: "#8b7355" },
  ];

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-inter text-white/30">Summer Drop Pack</span>
          <span className="text-[9px] font-inter" style={{ color }}>
            {selected.filter(Boolean).length} selected
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-3">
          {assets.map((a, i) => (
            <button
              key={a.label}
              onClick={() => setSelected((s) => s.map((v, j) => (j === i ? !v : v)))}
              className="relative rounded-lg p-3 border transition-all duration-300 text-left"
              style={{
                borderColor: selected[i] ? `${a.color}40` : "rgba(255,255,255,0.06)",
                backgroundColor: selected[i] ? `${a.color}08` : "rgba(255,255,255,0.02)",
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-3 h-3 rounded-sm border transition-all duration-300 flex items-center justify-center"
                  style={{
                    borderColor: selected[i] ? a.color : "rgba(255,255,255,0.15)",
                    backgroundColor: selected[i] ? a.color : "transparent",
                  }}
                >
                  {selected[i] && <CheckCircle2 className="w-2.5 h-2.5 text-[#2a1810]" />}
                </div>
                <span className="text-[9px] font-inter" style={{ color: selected[i] ? a.color : "rgba(255,255,255,0.3)" }}>
                  {a.label}
                </span>
              </div>
              <div className="w-full h-8 rounded" style={{ backgroundColor: `${a.color}15` }} />
            </button>
          ))}
        </div>

        {exporting && (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-inter text-white/30">Exporting pack...</span>
              <span className="text-[9px] font-inter" style={{ color }}>{Math.round(progress)}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.05)" }}>
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{ width: `${progress}%`, backgroundColor: color }}
              />
            </div>
          </div>
        )}

        {!exporting && progress === 100 && (
          <div className="flex items-center gap-1.5 text-[9px] font-inter" style={{ color }}>
            <CheckCircle2 className="w-3 h-3" />
            Pack exported successfully
          </div>
        )}
      </div>
    </div>
  );
}

/* ================================================================
   7. TEAM APPROVALS DEMO
   ================================================================ */
function TeamApprovalsDemo({ color }: { color: string }) {
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [comment, setComment] = useState("");
  const fullComment = "Love the headline — maybe tighten the subline?";

  useEffect(() => {
    const t = setInterval(() => {
      setStatus("pending");
      setComment("");
      setTimeout(() => {
        let i = 0;
        const interval = setInterval(() => {
          i++;
          setComment(fullComment.slice(0, i));
          if (i >= fullComment.length) {
            clearInterval(interval);
            setTimeout(() => setStatus("approved"), 800);
          }
        }, 40);
      }, 500);
    }, 5000);

    // Initial trigger
    setTimeout(() => {
      let i = 0;
      const interval = setInterval(() => {
        i++;
        setComment(fullComment.slice(0, i));
        if (i >= fullComment.length) {
          clearInterval(interval);
          setTimeout(() => setStatus("approved"), 800);
        }
      }, 40);
    }, 800);

    return () => clearInterval(t);
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xs space-y-3">
        {/* Asset card */}
        <div className="rounded-xl p-3 border" style={{ borderColor: `${color}20`, backgroundColor: "rgba(255,255,255,0.02)" }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-inter font-semibold" style={{ backgroundColor: `${color}15`, color }}>
              AM
            </div>
            <div>
              <p className="text-[10px] font-inter font-medium text-white/60">Brand Launch — Feed Post</p>
              <p className="text-[9px] font-inter text-white/20">Sent for review</p>
            </div>
          </div>
          <div className="w-full h-12 rounded-lg mb-2" style={{ backgroundColor: `${color}10` }} />
          <div className="flex items-center gap-1.5">
            <span
              className="px-1.5 py-0.5 rounded text-[8px] font-inter font-medium uppercase"
              style={{
                color: status === "approved" ? "#c45d3a" : status === "rejected" ? "#b8522f" : color,
                backgroundColor: status === "approved" ? "#c45d3a12" : status === "rejected" ? "#b8522f12" : `${color}12`,
              }}
            >
              {status}
            </span>
          </div>
        </div>

        {/* Comment */}
        <div className="flex gap-2">
          <div className="w-6 h-6 rounded-full bg-white/[0.05] flex items-center justify-center text-[9px] font-inter text-white/40 shrink-0">
            JD
          </div>
          <div className="flex-1 rounded-xl p-2.5 border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.015)" }}>
            <p className="text-[10px] font-inter text-white/40 leading-relaxed min-h-[16px]">
              {comment}
              {comment.length < fullComment.length && comment.length > 0 && (
                <span className="inline-block w-[2px] h-3 ml-0.5 align-middle" style={{ backgroundColor: color, animation: "blink-cursor 0.8s step-end infinite" }} />
              )}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={() => setStatus("approved")}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[9px] font-inter font-medium transition-all"
                style={{
                  backgroundColor: status === "approved" ? "#c45d3a20" : "rgba(255,255,255,0.03)",
                  color: status === "approved" ? "#c45d3a" : "rgba(255,255,255,0.3)",
                }}
              >
                <ThumbsUp className="w-3 h-3" /> Approve
              </button>
              <button
                onClick={() => setStatus("rejected")}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[9px] font-inter font-medium transition-all"
                style={{
                  backgroundColor: status === "rejected" ? "#b8522f20" : "rgba(255,255,255,0.03)",
                  color: status === "rejected" ? "#b8522f" : "rgba(255,255,255,0.3)",
                }}
              >
                <MessageSquare className="w-3 h-3" /> Request changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   8. VERSION HISTORY DEMO
   ================================================================ */
function VersionHistoryDemo({ color }: { color: string }) {
  const [version, setVersion] = useState(0);
  const versions = ["v2 — Current", "v1 — Original"];

  useEffect(() => {
    const t = setInterval(() => setVersion((v) => (v + 1) % 2), 3000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xs flex gap-3">
        {/* Version A */}
        <div className="flex-1 rounded-xl p-3 border transition-all duration-500"
          style={{
            borderColor: version === 0 ? `${color}30` : "rgba(255,255,255,0.06)",
            backgroundColor: version === 0 ? `${color}05` : "rgba(255,255,255,0.015)",
          }}
        >
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[9px] font-inter font-medium" style={{ color }}>{versions[0]}</span>
            {version === 0 && <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />}
          </div>
          <div className="space-y-1.5">
            <div className="h-2 rounded" style={{ backgroundColor: `${color}25`, width: "80%" }} />
            <div className="h-2 rounded" style={{ backgroundColor: `${color}15`, width: "60%" }} />
            <div className="h-2 rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)", width: "90%" }} />
            <div className="h-2 rounded" style={{ backgroundColor: `${color}20`, width: "70%" }} />
          </div>
        </div>

        {/* Version B */}
        <div className="flex-1 rounded-xl p-3 border transition-all duration-500"
          style={{
            borderColor: version === 1 ? `${color}30` : "rgba(255,255,255,0.06)",
            backgroundColor: version === 1 ? `${color}05` : "rgba(255,255,255,0.015)",
          }}
        >
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[9px] font-inter font-medium text-white/30">{versions[1]}</span>
            {version === 1 && <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />}
          </div>
          <div className="space-y-1.5">
            <div className="h-2 rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)", width: "80%" }} />
            <div className="h-2 rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)", width: "60%" }} />
            <div className="h-2 rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)", width: "90%" }} />
            <div className="h-2 rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)", width: "50%" }} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-4">
        <button
          onClick={() => setVersion(0)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[9px] font-inter font-medium border transition-all"
          style={{
            borderColor: version === 0 ? `${color}40` : "rgba(255,255,255,0.06)",
            color: version === 0 ? color : "rgba(255,255,255,0.3)",
          }}
        >
          <GitCompare className="w-3 h-3" /> Compare
        </button>
        <button
          onClick={() => setVersion((v) => (v + 1) % 2)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[9px] font-inter font-medium border transition-all"
          style={{
            borderColor: "rgba(255,255,255,0.06)",
            color: "rgba(255,255,255,0.3)",
          }}
        >
          <RotateCcw className="w-3 h-3" /> Rollback
        </button>
      </div>
    </div>
  );
}

/* ================================================================
   MAIN VIEWER — dispatches to the right demo
   ================================================================ */
const DEMO_COMPONENTS = [
  AICopyDemo,
  AIStrategyDemo,
  BrandConfigDemo,
  FormatCompositionsDemo,
  ImageStudioDemo,
  CampaignPacksDemo,
  TeamApprovalsDemo,
  VersionHistoryDemo,
];

export default function FeatureDemoViewer({
  activeIndex,
  color,
}: {
  activeIndex: number;
  color: string;
}) {
  const Demo = DEMO_COMPONENTS[activeIndex] ?? AICopyDemo;
  return <Demo color={color} />;
}