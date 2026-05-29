import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, RotateCcw, Share2, Zap } from "lucide-react";
import DemoEditor from "../home/components/DemoEditor";
import DemoTour from "../home/components/DemoTour";
import SiteLogo from "@/components/feature/SiteLogo";
import ThemeToggle from "@/components/feature/ThemeToggle";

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
    requestAnimationFrame(() => setTimeout(() => setEntered(true), 60));
    if (!seen) {
      const timer = setTimeout(() => setShowTour(true), 900);
      return () => clearTimeout(timer);
    }
    return () => {
      document.title = "Easel — Editorial Content Studio";
    };
  }, []);

  const handleStateChange = useCallback((state: { entityIdx: number; format: string; brandColor: string }) => {
    currentStateRef.current = state;
    const params = new URLSearchParams();
    if (state.entityIdx !== 0) params.set("e", String(state.entityIdx));
    if (state.format !== "feed") params.set("f", state.format);
    if (state.brandColor !== "green") params.set("c", state.brandColor);
    const qs = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, []);

  const handleShare = useCallback(() => {
    const state = currentStateRef.current;
    const params = new URLSearchParams();
    params.set("e", String(state.entityIdx));
    params.set("f", state.format);
    params.set("c", state.brandColor);
    navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?${params.toString()}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }, []);

  const initial = getInitialStateFromUrl();

  const handleTourComplete = () => {
    setShowTour(false);
    localStorage.setItem(TOUR_SEEN_KEY, "true");
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--easel-bg)] text-[var(--easel-text)]" style={{ opacity: entered ? 1 : 0, transform: entered ? "translateY(0)" : "translateY(10px)", transition: "opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)" }}>
      <div className={`shrink-0 flex items-center justify-between border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/95 px-4 py-2.5 backdrop-blur-md transition-all duration-300 md:px-6 ${headerVisible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"}`}>
        <div className="flex items-center gap-2"><SiteLogo to="/" size="sm" /><span className="mx-1 text-[var(--easel-border-strong)]">|</span><span className="hidden font-inter text-[10px] text-[var(--easel-text-muted)] sm:inline">Interactive Studio Demo</span></div>
        <div className="flex items-center gap-2 md:gap-3">
          <ThemeToggle />
          <button onClick={() => setShowTour(true)} className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--easel-border)] px-2.5 py-1.5 font-inter text-[10px] text-[var(--easel-text-muted)] transition-all hover:border-[var(--easel-border-strong)] hover:text-[var(--easel-text)] sm:inline-flex"><RotateCcw className="h-3 w-3" />Tour</button>
          <button onClick={handleShare} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--easel-border)] px-2.5 py-1.5 font-inter text-[10px] text-[var(--easel-text-muted)] transition-all hover:border-[var(--easel-border-strong)] hover:text-[var(--easel-text)]">{copied ? <><CheckCircle2 className="h-3 w-3 text-[var(--easel-accent-label)]" />Copied</> : <><Share2 className="h-3 w-3" />Share</>}</button>
          <Link to="/auth" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-3 py-1.5 font-inter text-[11px] font-semibold text-[var(--easel-accent-on)] transition-colors hover:bg-[var(--easel-accent-hover)] whitespace-nowrap"><Zap className="h-3 w-3" />Start free trial<ArrowRight className="h-3 w-3" /></Link>
        </div>
      </div>
      <button onClick={() => setHeaderVisible(!headerVisible)} className={`fixed right-1/2 top-0 z-40 translate-x-1/2 rounded-b-lg border border-t-0 border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/90 px-3 py-1 font-inter text-[9px] text-[var(--easel-text-muted)] backdrop-blur transition-all hover:text-[var(--easel-text)] ${headerVisible ? "pointer-events-none opacity-0" : "opacity-100"}`}>Show header</button>
      <div className={`fixed left-1/2 top-14 z-50 -translate-x-1/2 transition-all duration-300 ${copied ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"}`}><div className="flex items-center gap-2 rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] px-4 py-2"><CheckCircle2 className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" /><span className="font-inter text-[11px] font-medium">Link copied — share this exact setup</span></div></div>
      <div className="relative min-h-0 flex-1"><DemoEditor initialEntityIdx={initial.entityIdx} initialFormat={initial.format} initialBrandColor={initial.brandColor} onStateChange={handleStateChange} />{showTour && <DemoTour onComplete={handleTourComplete} onSkip={handleTourComplete} />}</div>
      <div className={`fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 transition-all duration-500 ${entered ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`} style={{ transitionDelay: "400ms" }}><div className="flex items-center gap-2 rounded-full border border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/95 px-4 py-2.5 backdrop-blur"><span className="font-inter text-[11px] text-[var(--easel-text-muted)]">Like what you see?</span><Link to="/auth" className="inline-flex items-center gap-1 rounded-full bg-[var(--easel-accent)] px-3 py-1.5 font-inter text-[11px] font-semibold text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)] whitespace-nowrap">Start free trial<ArrowRight className="h-3 w-3" /></Link><span className="hidden font-inter text-[10px] text-[var(--easel-text-faint)] sm:inline">No card required</span></div></div>
    </div>
  );
}
