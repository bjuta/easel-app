import { useState, useEffect, useCallback } from "react";
import { useSiteLogo } from "@/hooks/useCMS";
import { DEFAULT_LOGO_LIGHT } from "@/contexts/BrandConfigContext";

const STEPS = [
  {
    num: "01",
    title: "Create with AI",
    desc: "Pick an entity type and let AI generate headlines, sublines, and CTAs.",
  },
  {
    num: "02",
    title: "Refine in the Editor",
    desc: "Switch between formats. Lock fields. Let the Strategy Panel score every line.",
  },
  {
    num: "03",
    title: "Review as a Team",
    desc: "Send shareable links. Collect comments. Approve or reject — all in one thread.",
  },
  {
    num: "04",
    title: "Export Everywhere",
    desc: "Download PNG, JPEG, or PDF at platform-native resolutions. Ready to post.",
  },
];

export default function DemoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [activeStep, setActiveStep] = useState(0);
  const { logoUrl, brandName } = useSiteLogo();
  const activeLogo = logoUrl || DEFAULT_LOGO_LIGHT;

  // Auto-advance step
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [open]);

  // Reset on open
  useEffect(() => {
    if (open) setActiveStep(0);
  }, [open]);

  // Escape to close
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (open) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, handleKeyDown]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ animation: "modal-backdrop-in 0.3s ease-out forwards" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-wk-ink/80 backdrop-blur-sm" />

      {/* Modal content */}
      <div
        className="relative w-full max-w-4xl bg-white rounded-wkXl shadow-wkXl overflow-hidden"
        style={{ animation: "modal-content-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-wk-paper border border-wk-soft-grey flex items-center justify-center hover:bg-wk-soft-grey transition-colors"
          aria-label="Close demo"
        >
          <svg className="w-4 h-4 text-wk-meta-grey" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <div className="px-6 pt-5 pb-3 border-b border-wk-soft-grey bg-wk-paper/50">
          <div className="flex items-center gap-2 mb-1">
            {activeLogo ? (
              <img src={activeLogo} alt={brandName || "Easel"} className="h-5 w-auto" />
            ) : (
              <span className="font-garamond text-sm font-semibold text-wk-ink tracking-tight">{brandName || "Easel"}</span>
            )}
          </div>
          <h3 className="font-garamond text-xl font-semibold text-wk-ink">
            Studio Walkthrough
          </h3>
        </div>

        {/* Large animated preview */}
        <div className="p-6 bg-wk-paper">
          <div className="rounded-wkLg border border-wk-soft-grey bg-white shadow-wkSm overflow-hidden">
            {/* Window chrome */}
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-wk-soft-grey bg-wk-paper/80">
              <div className="w-2.5 h-2.5 rounded-full bg-wk-rust" />
              <div className="w-2.5 h-2.5 rounded-full bg-wk-gold" />
              <div className="w-2.5 h-2.5 rounded-full bg-wk-green" />
              <span className="ml-2 text-[10px] text-wk-meta-grey font-inter">
                EASEL Content Studio — Step {STEPS[activeStep].num}
              </span>

              {/* Step pills in chrome */}
              <div className="ml-auto flex items-center gap-1">
                {STEPS.map((s, i) => (
                  <button
                    key={s.num}
                    onClick={() => setActiveStep(i)}
                    className={`text-[9px] font-inter font-medium px-2 py-0.5 rounded-wkSm transition-all ${
                      i === activeStep
                        ? "bg-wk-ink text-white"
                        : "bg-wk-soft-grey text-wk-meta-grey hover:text-wk-ink"
                    }`}
                  >
                    {s.num}
                  </button>
                ))}
              </div>
            </div>

            {/* Editor body — 3 panels, responsive */}
            <div className="grid grid-cols-[160px_1fr_200px] md:grid-cols-[180px_1fr_220px] h-[340px] md:h-[380px]">
              {/* LEFT PANEL */}
              <div className="border-r border-wk-soft-grey/50 bg-wk-paper/50 p-3 space-y-2.5 overflow-hidden">
                <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mb-2">
                  Templates
                </div>
                {["Brand Profile", "Launch", "Editorial Essay", "Ranked Drop"].map((label, i) => (
                  <div
                    key={label}
                    className={`rounded-wkSm border p-2 transition-all ${
                      i === activeStep ? "border-wk-green/30 bg-wk-green/5" : "border-wk-soft-grey bg-white"
                    }`}
                  >
                    <div className={`w-full aspect-[4/3] rounded-wkSm mb-1.5 flex items-center justify-center ${
                      i === 0 ? "bg-wk-plum" : i === 1 ? "bg-wk-rust/20" : i === 2 ? "bg-wk-blue/15" : "bg-wk-gold/15"
                    }`}>
                      <span className="text-[8px] text-wk-meta-grey font-inter">{label.split(" ")[0]}</span>
                    </div>
                    <div className="h-1.5 w-3/4 rounded-full bg-wk-soft-grey" />
                  </div>
                ))}
              </div>

              {/* CENTER PANEL — Step-specific content */}
              <div className="relative bg-wk-paper p-4 md:p-6 flex items-center justify-center overflow-hidden">
                {activeStep === 0 && (
                  <div className="w-full max-w-[280px] rounded-wkLg bg-wk-plum p-5 relative shadow-wkMd" style={{ animation: "scale-in-out 4s ease-in-out infinite" }}>
                    <span className="text-[9px] font-inter font-semibold uppercase tracking-wider text-wk-green mb-2 block" style={{ animation: "fade-slide-up 4s ease-in-out 0.3s infinite", animationFillMode: "both" }}>
                      Brand Profile
                    </span>
                    <div className="overflow-hidden mb-1.5">
                      <h3 className="font-garamond text-xl font-semibold text-white leading-tight whitespace-nowrap" style={{ animation: "typing 4s steps(12, end) infinite" }}>
                        Nova Studio
                        <span className="inline-block w-[2px] h-[18px] bg-wk-green ml-0.5 align-middle" style={{ animation: "blink-cursor 0.8s step-end infinite" }} />
                      </h3>
                    </div>
                    <p className="text-[10px] text-white/70 font-inter leading-relaxed" style={{ animation: "fade-slide-up 4s ease-in-out 1.2s infinite", animationFillMode: "both" }}>
                      Redefining modern brand storytelling at scale
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-wkSm bg-wk-green/15 border border-wk-green/30" style={{ animation: "fade-slide-up 4s ease-in-out 1.8s infinite", animationFillMode: "both" }}>
                      <span className="text-[9px] font-inter font-medium text-wk-green">Read profile →</span>
                    </div>
                  </div>
                )}

                {activeStep === 1 && (
                  <div className="w-full max-w-[280px] flex flex-col gap-2">
                    <div className="flex gap-1">
                      {["Feed", "Story", "Portrait", "Print"].map((f, i) => (
                        <span key={f} className={`text-[9px] font-inter font-medium px-2 py-0.5 rounded-wkSm flex-1 text-center transition-all ${
                          i === 1 ? "bg-wk-ink text-white" : "bg-white text-wk-meta-grey border border-wk-soft-grey"
                        }`} style={i === 2 ? { animation: "highlight-cycle 4s ease-in-out 1s infinite" } : undefined}>
                          {f}
                        </span>
                      ))}
                    </div>
                    <div className="flex-1 rounded-wkLg bg-wk-plum relative overflow-hidden flex flex-col justify-end p-4" style={{ animation: "scale-in-out 4s ease-in-out infinite" }}>
                      <span className="text-[9px] font-inter font-semibold uppercase tracking-wider text-wk-green mb-1 block">Brand Profile</span>
                      <h3 className="font-garamond text-lg font-semibold text-white leading-tight mb-1">Nova Studio</h3>
                      <p className="text-[10px] text-white/70 font-inter leading-relaxed">Brand storytelling that hits differently</p>
                      <div className="absolute inset-3 border-2 border-dashed border-wk-green/30 rounded-wkSm pointer-events-none" style={{ animation: "scale-in-out 4s ease-in-out 0.5s infinite" }} />
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="w-full max-w-[280px] flex flex-col gap-2">
                    <div className="h-20 rounded-wkLg bg-wk-plum flex items-center justify-center relative overflow-hidden">
                      <span className="text-sm font-garamond text-white/80">Nova Studio</span>
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-wkSm bg-wk-green/15 border border-wk-green/25">
                        <span className="text-[8px] font-inter font-semibold text-wk-green">Pending Review</span>
                      </div>
                    </div>
                    <div className="bg-white rounded-wkLg border border-wk-soft-grey p-3 flex flex-col gap-2">
                      <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider">Comments</div>
                      <div className="flex items-start gap-2" style={{ animation: "fade-slide-up 4s ease-in-out 0.5s infinite", animationFillMode: "both" }}>
                        <div className="w-6 h-6 rounded-full bg-wk-rust/15 flex items-center justify-center shrink-0"><span className="text-[7px] font-inter font-bold text-wk-rust">AO</span></div>
                        <div className="min-w-0"><span className="text-[10px] font-inter font-medium text-wk-ink block">Jordan Chen</span><p className="text-[9px] text-wk-meta-grey font-inter truncate">Love the headline. Ship it.</p></div>
                      </div>
                      <div className="flex items-start gap-2" style={{ animation: "fade-slide-up 4s ease-in-out 1.2s infinite", animationFillMode: "both" }}>
                        <div className="w-6 h-6 rounded-full bg-wk-blue/15 flex items-center justify-center shrink-0"><span className="text-[7px] font-inter font-bold text-wk-blue">DM</span></div>
                        <div className="min-w-0"><span className="text-[10px] font-inter font-medium text-wk-ink block">Sam Rivera</span><p className="text-[9px] text-wk-meta-grey font-inter truncate">Can we try a softer tone?</p></div>
                      </div>
                      <div className="flex items-center gap-2 mt-1" style={{ animation: "fade-slide-up 4s ease-in-out 2s infinite", animationFillMode: "both" }}>
                        <span className="flex-1 text-center text-[9px] font-inter font-medium text-wk-green bg-wk-green/10 py-1 rounded-wkSm border border-wk-green/20">Approve</span>
                        <span className="flex-1 text-center text-[9px] font-inter font-medium text-wk-rust bg-wk-rust/10 py-1 rounded-wkSm border border-wk-rust/20">Reject</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeStep === 3 && (
                  <div className="w-full max-w-[280px] flex flex-col gap-2">
                    <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider">Export Format</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {["PNG", "JPEG", "PDF"].map((f, i) => (
                        <div key={f} className={`rounded-wkSm border p-2 text-center ${i === 0 ? "bg-wk-ink text-white border-wk-ink" : "bg-white text-wk-meta-grey border-wk-soft-grey"}`} style={i === 1 ? { animation: "highlight-cycle 4s ease-in-out 1.5s infinite" } : undefined}>
                          <span className="text-[10px] font-inter font-medium">{f}</span>
                        </div>
                      ))}
                    </div>
                    <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mt-1">Resolution</div>
                    <div className="flex gap-1.5">
                      <span className="flex-1 text-center text-[9px] font-inter font-medium text-wk-ink bg-white border border-wk-soft-grey py-1 rounded-wkSm">1080×1080</span>
                      <span className="flex-1 text-center text-[9px] font-inter font-medium text-wk-ink bg-white border border-wk-soft-grey py-1 rounded-wkSm">1080×1920</span>
                    </div>
                    <div className="mt-auto bg-white rounded-wkLg border border-wk-soft-grey p-3 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-inter text-wk-meta-grey">maya-amolo-feed.png</span>
                        <span className="text-[9px] font-inter font-medium text-wk-green" style={{ animation: "fade-slide-up 4s ease-in-out 2s infinite", animationFillMode: "both" }}>Ready</span>
                      </div>
                      <div className="h-1 rounded-full bg-wk-soft-grey overflow-hidden">
                        <div className="h-full rounded-full bg-wk-green" style={{ animation: "progress-bar 4s ease-in-out 0.8s infinite" }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT PANEL */}
              <div className="border-l border-wk-soft-grey/50 bg-white p-3 overflow-hidden">
                <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mb-2">
                  AI Strategy
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="relative w-10 h-10 shrink-0">
                    <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="15.9" fill="none" stroke="#eceae6" strokeWidth="3" />
                      <circle cx="18" cy="18" r="15.9" fill="none" stroke="#c45d3a" strokeWidth="3" strokeLinecap="round" strokeDasharray="100" style={{ animation: "score-fill 4s ease-in-out infinite" }} />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-inter font-bold text-wk-ink">87</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] font-inter font-medium text-wk-ink mb-0.5">Tone match</div>
                    <div className="h-1 rounded-full bg-wk-soft-grey overflow-hidden">
                      <div className="h-full rounded-full bg-wk-green" style={{ animation: "progress-bar 4s ease-in-out infinite" }} />
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[8px] font-inter text-wk-meta-grey leading-tight px-2 py-1.5 rounded-wkSm bg-wk-paper border border-wk-soft-grey" style={{ animation: "fade-slide-up 4s ease-in-out 1.5s infinite", animationFillMode: "both" }}>
                    <span className="text-wk-green font-medium">Try:</span> "Brand storytelling that hits differently"
                  </div>
                  <div className="text-[8px] font-inter text-wk-meta-grey leading-tight px-2 py-1.5 rounded-wkSm bg-wk-paper border border-wk-soft-grey" style={{ animation: "fade-slide-up 4s ease-in-out 1.9s infinite", animationFillMode: "both" }}>
                    <span className="text-wk-green font-medium">Try:</span> "softer, more editorial tone"
                  </div>
                </div>
                <button className="w-full mt-2 text-[9px] font-inter font-medium text-white bg-wk-ink rounded-wkSm py-1.5" style={{ animation: "fade-slide-up 4s ease-in-out 2.3s infinite", animationFillMode: "both" }}>
                  Rewrite with AI
                </button>
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between"><span className="text-[8px] font-inter text-wk-meta-grey">Length</span><span className="text-[8px] font-inter text-wk-green font-medium">Optimal</span></div>
                  <div className="flex items-center justify-between"><span className="text-[8px] font-inter text-wk-meta-grey">Hashtags</span><span className="text-[8px] font-inter text-wk-green font-medium">3 found</span></div>
                  <div className="flex items-center justify-between"><span className="text-[8px] font-inter text-wk-meta-grey">Engagement</span><span className="text-[8px] font-inter text-wk-green font-medium">High</span></div>
                </div>
              </div>
            </div>

            {/* Bottom bar */}
            <div className="flex items-center justify-between px-3 py-2 border-t border-wk-soft-grey bg-wk-paper/80">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-inter text-wk-meta-grey">Auto-save</span>
                <span className="w-1.5 h-1.5 rounded-full bg-wk-green" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-inter text-wk-meta-grey">v7</span>
                <span className="text-[9px] font-inter font-medium text-wk-ink bg-white border border-wk-soft-grey rounded-wkSm px-2 py-0.5">Export</span>
              </div>
            </div>
          </div>

          {/* Step description below preview */}
          <div className="mt-4 flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              {STEPS.map((s, i) => (
                <button
                  key={s.num}
                  onClick={() => setActiveStep(i)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    i === activeStep ? "bg-wk-green w-6" : "bg-wk-soft-grey hover:bg-wk-meta-grey"
                  }`}
                />
              ))}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[10px] font-inter font-semibold text-wk-green uppercase tracking-wider">
                  Step {STEPS[activeStep].num}
                </span>
                <span className="text-xs font-garamond font-semibold text-wk-ink">
                  {STEPS[activeStep].title}
                </span>
              </div>
              <p className="text-[11px] text-wk-meta-grey font-inter leading-relaxed">
                {STEPS[activeStep].desc}
              </p>
            </div>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-wk-ink text-white rounded-wkMd text-xs font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap shrink-0"
            >
              Start free trial
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}