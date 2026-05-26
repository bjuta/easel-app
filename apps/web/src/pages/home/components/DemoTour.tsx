import { useState, useEffect } from "react";
import { ArrowRight, ArrowLeft, X, Sparkles, MousePointerClick } from "lucide-react";

const TOUR_STEPS = [
  {
    id: "generate",
    title: "Generate with AI",
    desc: "Click this button anytime to rewrite your copy with AI. Watch it type out live on the canvas.",
    position: "left-top",
  },
  {
    id: "entities",
    title: "Pick an Entity",
    desc: "Switch between Brand Profiles, Launches, Editorial Essays, and Ranked Drops — each has unique copy and style.",
    position: "left-mid",
  },
  {
    id: "formats",
    title: "Choose a Format",
    desc: "Feed, Story, Portrait, or Print — the canvas instantly reshapes to match the platform.",
    position: "left-bottom",
  },
  {
    id: "canvas",
    title: "Live Canvas Preview",
    desc: "Your asset renders in real time. Switch formats or apply AI suggestions and see changes instantly.",
    position: "center",
  },
  {
    id: "strategy",
    title: "AI Strategy Panel",
    desc: "Check your score, review metrics, and apply one-click rewrite suggestions to boost engagement.",
    position: "right-top",
  },
  {
    id: "colors",
    title: "Brand Color Picker",
    desc: "Click Olive, Gold, or Rust to change the accent color across your entire asset instantly.",
    position: "right-bottom",
  },
  {
    id: "export",
    title: "Export Your Work",
    desc: "When you're happy, hit Export to simulate downloading assets in every format at once.",
    position: "bottom-right",
  },
];

interface DemoTourProps {
  onComplete: () => void;
  onSkip: () => void;
}

export default function DemoTour({ onComplete, onSkip }: DemoTourProps) {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);

  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setStep((s) => s + 1);
    }
  };

  const handlePrev = () => {
    setStep((s) => Math.max(0, s - 1));
  };

  /* Position classes map each step to a region inside the modal */
  const positionClasses: Record<string, string> = {
    "left-top": "top-[88px] left-3 md:left-4 w-[180px] md:w-[200px]",
    "left-mid": "top-[220px] left-3 md:left-4 w-[180px] md:w-[200px]",
    "left-bottom": "bottom-[120px] left-3 md:left-4 w-[180px] md:w-[200px]",
    center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] md:w-[300px]",
    "right-top": "top-[160px] right-3 md:right-4 w-[190px] md:w-[210px]",
    "right-bottom": "bottom-[100px] right-3 md:right-4 w-[190px] md:w-[210px]",
    "bottom-right": "bottom-14 right-3 md:right-4 w-[200px] md:w-[220px]",
  };

  /* Spotlight glow regions that pulse behind the relevant panel */
  const spotlightClasses: Record<string, string> = {
    "left-top": "top-[76px] left-0 w-[210px] md:w-[230px] h-[50px] rounded-r-lg",
    "left-mid": "top-[190px] left-0 w-[210px] md:w-[230px] h-[160px] rounded-r-lg",
    "left-bottom": "bottom-[90px] left-0 w-[210px] md:w-[230px] h-[90px] rounded-r-lg",
    center: "top-[40px] left-[210px] md:left-[230px] right-[220px] md:right-[240px] bottom-[48px] rounded-lg",
    "right-top": "top-[120px] right-0 w-[220px] md:w-[240px] h-[200px] rounded-l-lg",
    "right-bottom": "bottom-[60px] right-0 w-[220px] md:w-[240px] h-[110px] rounded-l-lg",
    "bottom-right": "bottom-0 right-0 w-[220px] md:w-[240px] h-[56px] rounded-tl-lg",
  };

  return (
    <div
      className={`absolute inset-0 z-30 transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-wk-ink/50 backdrop-blur-[2px]" />

      {/* Spotlight glow on active region */}
      <div
        className={`absolute pointer-events-none transition-all duration-500 ${spotlightClasses[current.position]}`}
        style={{
          boxShadow: "inset 0 0 40px rgba(133,196,65,0.15), 0 0 0 1px rgba(133,196,65,0.25)",
          background: "rgba(133,196,65,0.04)",
        }}
      />

      {/* Pulsing ring at the target center */}
      <div
        className={`absolute pointer-events-none transition-all duration-500 ${spotlightClasses[current.position]}`}
      >
        <div className="absolute inset-0 rounded-[inherit] animate-pulse" style={{ boxShadow: "0 0 0 2px rgba(133,196,65,0.3)" }} />
      </div>

      {/* Tooltip card */}
      <div
        className={`absolute ${positionClasses[current.position]} transition-all duration-500`}
      >
        <div className="bg-white rounded-wkLg border border-wk-soft-grey shadow-wkMd p-4 relative">
          {/* Arrow indicator */}
          <div
            className="absolute w-2.5 h-2.5 bg-white border-l border-b border-wk-soft-grey rotate-45"
            style={{
              ...(current.position.startsWith("left")
                ? { right: "-5px", top: "18px" }
                : current.position.startsWith("right") || current.position === "bottom-right"
                  ? { left: "-5px", top: "18px" }
                  : { left: "50%", top: "-5px", marginLeft: "-5px", transform: "rotate(135deg)" }),
            }}
          />

          {/* Header */}
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-wk-green/10 flex items-center justify-center shrink-0">
              <span className="text-[10px] font-inter font-bold text-wk-green">{step + 1}</span>
            </div>
            <h4 className="text-xs font-inter font-semibold text-wk-ink">{current.title}</h4>
          </div>

          <p className="text-[11px] text-wk-meta-grey font-inter leading-relaxed mb-3">
            {current.desc}
          </p>

          {/* Progress dots */}
          <div className="flex items-center gap-1 mb-3">
            {TOUR_STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={`h-1 rounded-full transition-all ${
                  i === step ? "w-4 bg-wk-green" : "w-1.5 bg-wk-soft-grey hover:bg-wk-meta-grey"
                }`}
              />
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {step > 0 && (
                <button
                  onClick={handlePrev}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-wkSm border border-wk-soft-grey text-[10px] font-inter text-wk-meta-grey hover:text-wk-ink hover:border-wk-meta-grey transition-colors"
                >
                  <ArrowLeft className="w-3 h-3" />
                  Back
                </button>
              )}
              <button
                onClick={onSkip}
                className="px-2 py-1 text-[10px] font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
              >
                Skip tour
              </button>
            </div>
            <button
              onClick={handleNext}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-wk-ink text-white rounded-wkSm text-[11px] font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap"
            >
              {isLast ? (
                <>
                  <MousePointerClick className="w-3 h-3" />
                  Start playing
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="w-3 h-3" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Floating close X */}
      <button
        onClick={onSkip}
        className="absolute top-3 right-3 z-40 w-7 h-7 rounded-full bg-white/90 border border-wk-soft-grey flex items-center justify-center hover:bg-white transition-colors"
        aria-label="Skip tour"
      >
        <X className="w-3.5 h-3.5 text-wk-meta-grey" />
      </button>

      {/* Step counter badge */}
      <div className="absolute top-3 left-3 z-40 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 border border-wk-soft-grey">
        <Sparkles className="w-3 h-3 text-wk-green" />
        <span className="text-[10px] font-inter font-medium text-wk-ink">
          Tour {step + 1} of {TOUR_STEPS.length}
        </span>
      </div>
    </div>
  );
}