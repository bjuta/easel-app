import { useState, useEffect, useCallback } from "react";
import { X, Sparkles, ArrowRight, RotateCcw } from "lucide-react";
import DemoEditor from "./DemoEditor";
import DemoTour from "./DemoTour";
import { useSiteLogo } from "@/hooks/useCMS";
import { DEFAULT_LOGO_LIGHT } from "@/contexts/BrandConfigContext";

const TOUR_SEEN_KEY = "easel-demo-tour-seen";

export default function InteractiveDemoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [showTour, setShowTour] = useState(false);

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
      // Check if user has seen the tour
      const seen = localStorage.getItem(TOUR_SEEN_KEY);
      if (!seen) {
        // Small delay so the modal entrance animation finishes first
        const timer = setTimeout(() => setShowTour(true), 600);
        return () => clearTimeout(timer);
      }
    } else {
      document.body.style.overflow = "";
      setShowTour(false);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, handleKeyDown]);

  const handleTourComplete = () => {
    setShowTour(false);
    localStorage.setItem(TOUR_SEEN_KEY, "true");
  };

  const handleTourSkip = () => {
    setShowTour(false);
    localStorage.setItem(TOUR_SEEN_KEY, "true");
  };

  const restartTour = () => {
    setShowTour(true);
  };

  const { logoUrl, brandName } = useSiteLogo();
  const activeLogo = logoUrl || DEFAULT_LOGO_LIGHT;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 md:p-6"
      style={{ animation: "modal-backdrop-in 0.3s ease-out forwards" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-wk-ink/85 backdrop-blur-sm" />

      {/* Modal content */}
      <div
        className="relative w-full max-w-5xl bg-white rounded-wkXl shadow-wkXl overflow-hidden flex flex-col"
        style={{
          animation: "modal-content-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          maxHeight: "calc(100vh - 48px)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-wk-soft-grey bg-wk-paper/50 shrink-0">
          <div className="flex items-center gap-2">
            {activeLogo ? (
              <img src={activeLogo} alt={brandName || "Easel"} className="h-5 w-auto" />
            ) : (
              <span className="font-garamond text-sm font-semibold text-wk-ink tracking-tight">{brandName || "Easel"}</span>
            )}
            <span className="text-wk-soft-grey mx-1">|</span>
            <span className="text-[11px] font-inter text-wk-meta-grey">
              Interactive Studio Demo
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={restartTour}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-wkSm border border-wk-soft-grey text-[10px] font-inter text-wk-meta-grey hover:text-wk-ink hover:border-wk-meta-grey transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Restart tour
            </button>
            <span className="text-[10px] font-inter text-wk-meta-grey hidden sm:block">
              Try it free — no signup needed
            </span>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white border border-wk-soft-grey flex items-center justify-center hover:bg-wk-soft-grey transition-colors"
              aria-label="Close demo"
            >
              <X className="w-3.5 h-3.5 text-wk-meta-grey" />
            </button>
          </div>
        </div>

        {/* Editor */}
        <div className="relative flex-1 overflow-hidden">
          <DemoEditor />
          {showTour && (
            <DemoTour onComplete={handleTourComplete} onSkip={handleTourSkip} />
          )}
        </div>

        {/* Footer hint */}
        <div className="px-5 py-2.5 border-t border-wk-soft-grey bg-wk-paper/50 shrink-0 flex items-center justify-between">
          <p className="text-[10px] font-inter text-wk-meta-grey">
            This is a preview. Sign up for the full studio experience.
          </p>
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-wk-ink text-white rounded-wkMd text-[11px] font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap"
          >
            Start free trial
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}