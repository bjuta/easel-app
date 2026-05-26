import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Zap, RotateCcw, Share2, CheckCircle2 } from "lucide-react";
import DemoEditor from "../home/components/DemoEditor";
import DemoTour from "../home/components/DemoTour";
import SiteLogo from "@/components/feature/SiteLogo";

const TOUR_SEEN_KEY = "easel-demo-tour-seen-fullscreen";

function getInitialStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const e = parseInt(params.get("e") ?? "0", 10);
  const f = params.get("f") ?? "feed";
  const c = params.get("c") ?? "green";
  return {
    entityIdx: Number.isNaN(e) ? 0 : Math.max(0, Math.min(3, e)),
    format: ["feed", "story", "portrait", "print"].includes(f) ? f : "feed",
    brandColor: ["green", "gold", "rust"].includes(c) ? c : "green",
  };
}

export default function DemoPage() {
  const [showTour, setShowTour] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [copied, setCopied] = useState(false);
  const [entered, setEntered] = useState(false);
  const currentStateRef = useRef(getInitialStateFromUrl());

  useEffect(() => {
    document.title = "Try Easel Studio — Interactive Demo";
    const seen = localStorage.getItem(TOUR_SEEN_KEY);
    // Entrance animation
    requestAnimationFrame(() => {
      setTimeout(() => setEntered(true), 60);
    });
    if (!seen) {
      const timer = setTimeout(() => setShowTour(true), 900);
      return () => clearTimeout(timer);
    }
    return () => {
      document.title = "Easel — Editorial Content Studio";
    };
  }, []);

  const handleStateChange = useCallback(
    (state: { entityIdx: number; format: string; brandColor: string }) => {
      currentStateRef.current = state;
      const params = new URLSearchParams();
      if (state.entityIdx !== 0) params.set("e", String(state.entityIdx));
      if (state.format !== "feed") params.set("f", state.format);
      if (state.brandColor !== "green") params.set("c", state.brandColor);
      const qs = params.toString();
      const newUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
      window.history.replaceState({}, "", newUrl);
    },
    []
  );

  const handleShare = useCallback(() => {
    const state = currentStateRef.current;
    const params = new URLSearchParams();
    params.set("e", String(state.entityIdx));
    params.set("f", state.format);
    params.set("c", state.brandColor);
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }, []);

  const initial = getInitialStateFromUrl();

  const handleTourComplete = () => {
    setShowTour(false);
    localStorage.setItem(TOUR_SEEN_KEY, "true");
  };

  const handleTourSkip = () => {
    setShowTour(false);
    localStorage.setItem(TOUR_SEEN_KEY, "true");
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden bg-wk-paper flex flex-col"
      style={{
        opacity: entered ? 1 : 0,
        transform: entered ? "translateY(0)" : "translateY(10px)",
        transition: "opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {/* Minimal floating header */}
      <div
        className={`shrink-0 flex items-center justify-between px-4 md:px-6 py-2.5 border-b border-wk-soft-grey bg-white/95 backdrop-blur-md transition-all duration-300 ${
          headerVisible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"
        }`}
      >
        <div className="flex items-center gap-2">
          <SiteLogo to="/" size="sm" />
          <span className="text-wk-soft-grey mx-1">|</span>
          <span className="text-[10px] font-inter text-wk-meta-grey hidden sm:inline">
            Interactive Studio Demo
          </span>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <button
            onClick={() => setShowTour(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-wkSm border border-wk-soft-grey text-[10px] font-inter text-wk-meta-grey hover:text-wk-ink hover:border-wk-meta-grey transition-all hover-scale cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Tour
          </button>
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-wkSm border border-wk-soft-grey text-[10px] font-inter text-wk-meta-grey hover:text-wk-ink hover:border-wk-meta-grey transition-all hover-scale cursor-pointer"
          >
            {copied ? (
              <>
                <CheckCircle2 className="w-3 h-3 text-wk-green" />
                Copied
              </>
            ) : (
              <>
                <Share2 className="w-3 h-3" />
                Share
              </>
            )}
          </button>
          <Link
            to="/auth"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-wk-ink text-white rounded-wkSm text-[11px] font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap hover-scale"
          >
            <Zap className="w-3 h-3" />
            Start free trial
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Collapse header toggle */}
      <button
        onClick={() => setHeaderVisible(!headerVisible)}
        className={`fixed top-0 right-1/2 translate-x-1/2 z-40 px-3 py-1 rounded-b-wkMd bg-white/90 backdrop-blur border border-t-0 border-wk-soft-grey text-[9px] font-inter text-wk-meta-grey hover:text-wk-ink transition-all ${
          headerVisible ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        Show header
      </button>

      {/* Toast for copied link */}
      <div
        className={`fixed top-14 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
          copied ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-3 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-2 px-4 py-2 rounded-wkLg bg-wk-ink text-white border border-white/10">
          <CheckCircle2 className="w-3.5 h-3.5 text-wk-green" />
          <span className="text-[11px] font-inter font-medium">
            Link copied — share this exact setup
          </span>
        </div>
      </div>

      {/* Full-screen editor */}
      <div className="flex-1 relative min-h-0">
        <DemoEditor
          initialEntityIdx={initial.entityIdx}
          initialFormat={initial.format}
          initialBrandColor={initial.brandColor}
          onStateChange={handleStateChange}
        />

        {showTour && (
          <DemoTour onComplete={handleTourComplete} onSkip={handleTourSkip} />
        )}
      </div>

      {/* Floating bottom CTA */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 transition-all duration-500 ${
          entered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
        }`}
        style={{ transitionDelay: "400ms" }}
      >
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-wk-ink/90 backdrop-blur border border-white/10">
          <span className="text-[11px] font-inter text-white/80">
            Like what you see?
          </span>
          <Link
            to="/auth"
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-wk-green text-wk-ink rounded-full text-[11px] font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap hover-scale"
          >
            Start free trial
            <ArrowRight className="w-3 h-3" />
          </Link>
          <span className="hidden sm:inline text-[10px] font-inter text-white/40">
            No card required
          </span>
        </div>
      </div>
    </div>
  );
}