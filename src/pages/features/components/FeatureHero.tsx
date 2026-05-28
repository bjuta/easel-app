import { useEffect, useRef, useState } from "react";
import { ArrowRight, Zap, Play, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";

/* ================================================================
   FEATURES HERO — Dark cinematic with live studio preview
   ================================================================ */
export default function FeatureHero() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className="relative min-h-[85vh] flex items-center overflow-hidden bg-wk-paper dark:bg-[#1D1D2C] pt-20"
    >
      {/* Background texture */}
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, #c45d3a 1px, transparent 0)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="absolute top-0 right-0 w-[60%] h-full opacity-10 pointer-events-none">
        <div className="absolute top-[10%] right-[15%] w-80 h-80 rounded-full bg-[#c45d3a]/20 blur-[140px]" />
        <div className="absolute bottom-[20%] right-[5%] w-72 h-72 rounded-full bg-[#d4a853]/15 blur-[100px]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 md:px-6 w-full py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          <div
            className={`max-w-xl transition-all duration-700 ${
              inView
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#c45d3a]/8 border border-[#c45d3a]/15 mb-6">
              <Zap className="w-3.5 h-3.5 text-[#c45d3a]" />
              <span className="text-xs font-inter font-medium text-[#c45d3a]/80 tracking-wide">
                12 capabilities. One studio.
              </span>
            </div>
            <h1 className="font-garamond text-4xl md:text-5xl lg:text-[64px] font-semibold text-wk-ink dark:text-white leading-[1.05] tracking-tight mb-6">
              Every tool your team needs.
              <br />
              <span className="text-[#c45d3a]">None of the noise.</span>
            </h1>
            <p className="text-base md:text-lg text-wk-meta-grey/80 dark:text-white/35 leading-relaxed mb-8 max-w-md font-inter">
              AI copy that actually sounds like you. Brand guardrails that don't let anything drift. Approvals that happen in one thread, not six apps. Here is everything Easel puts in one studio.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <Link
                to="/auth"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Zap className="w-4 h-4" />
                Start free trial
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={() => setDemoOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white dark:bg-white/[0.05] border border-wk-line dark:border-white/10 text-wk-ink dark:text-white rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Watch demo
              </button>
            </div>
          </div>

          <div
            className={`relative hidden lg:block transition-all duration-700 delay-200 ${
              inView
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-10"
            }`}
          >
            <HeroStudioPreview />
          </div>
        </div>
      </div>

      {/* Demo modal */}
      {demoOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDemoOpen(false);
          }}
        >
          <div
            className="absolute inset-0 bg-[#2a1810]/90 backdrop-blur-sm"
            style={{
              animation: "modal-backdrop-in 0.3s ease-out forwards",
            }}
          />
          <div
            className="relative w-full max-w-2xl bg-[#1e1814] border border-white/10 rounded-2xl p-8"
            style={{
              animation:
                "modal-content-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
            }}
          >
            <button
              onClick={() => setDemoOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-white/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-garamond text-2xl font-semibold text-white mb-3">
              Studio Walkthrough
            </h3>
            <p className="text-sm text-white/30 font-inter mb-6">
              Full video walkthrough coming soon. In the meantime, start a free
              trial to experience the studio firsthand.
            </p>
            <Link
              to="/auth"
              onClick={() => setDemoOpen(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity"
            >
              Start free trial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  HERO STUDIO PREVIEW — Interactive animated mockup                    */
/* ------------------------------------------------------------------ */
function HeroStudioPreview() {
  return (
    <div className="relative">
      <div className="relative rounded-2xl border border-white/10 bg-[#1e1814] shadow-[0_16px_48px_rgba(0,0,0,0.4)] overflow-hidden">
        {/* Window chrome */}
        <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/10 bg-[#1e1814]">
          <div className="w-2.5 h-2.5 rounded-full bg-[#b8522f]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#d4a853]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#c45d3a]" />
          <span className="ml-2 text-[10px] text-white/20 font-inter">
            Easel Content Studio
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            {["Feed", "Story", "Portrait"].map((f) => (
              <span
                key={f}
                className="text-[9px] font-inter text-white/20 px-1.5 py-0.5 rounded bg-white/[0.03]"
              >
                {f}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[140px_1fr_160px] h-[300px]">
          {/* Left sidebar */}
          <div className="border-r border-white/10 bg-[#1e1814] p-2.5 space-y-2 overflow-hidden">
            <div className="text-[9px] font-inter font-semibold text-white/20 uppercase tracking-wider mb-2">
              Templates
            </div>
            {["Brand", "Launch", "Essay"].map((label, i) => (
              <div
                key={label}
                className="rounded border p-2 transition-all border-white/5"
                style={{
                  animation: `highlight-cycle 8s ease-in-out ${i * 2.6}s infinite`,
                }}
              >
                <div
                  className={`w-full aspect-[4/3] rounded mb-1.5 flex items-center justify-center ${
                    i === 0
                      ? "bg-[#2a1810]"
                      : i === 1
                        ? "bg-[#b8522f]/15"
                        : "bg-[#3d4f5f]/15"
                  }`}
                >
                  <span className="text-[8px] font-inter text-white/30">
                    {label}
                  </span>
                </div>
                <div className="h-1.5 w-3/4 rounded-full bg-white/5" />
              </div>
            ))}
          </div>

          {/* Center canvas */}
          <div className="relative bg-[#1e1814] p-4 flex items-center justify-center overflow-hidden">
            <div
              className="w-full max-w-[220px] rounded-xl bg-[#2a1810] p-4 relative shadow-lg"
              style={{
                animation: "scale-in-out 8s ease-in-out infinite",
              }}
            >
              <span
                className="inline-block text-[8px] font-inter font-semibold uppercase tracking-wider text-[#c45d3a] mb-2"
                style={{
                  animation: "fade-slide-up 8s ease-in-out 0.5s infinite",
                  animationFillMode: "both",
                }}
              >
                Brand Profile
              </span>
              <div className="overflow-hidden mb-1.5">
                <h3
                  className="font-garamond text-lg font-semibold text-white leading-tight whitespace-nowrap"
                  style={{
                    animation: "typing 8s steps(12, end) infinite",
                  }}
                >
                  Nova Studio
                  <span
                    className="inline-block w-[2px] h-[16px] bg-[#c45d3a] ml-0.5 align-middle"
                    style={{
                      animation: "blink-cursor 0.8s step-end infinite",
                    }}
                  />
                </h3>
              </div>
              <p
                className="text-[9px] text-white/50 font-inter leading-relaxed"
                style={{
                  animation: "fade-slide-up 8s ease-in-out 2s infinite",
                  animationFillMode: "both",
                }}
              >
                Redefining modern brand storytelling at scale
              </p>
              <div
                className="mt-3 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#c45d3a]/8 border border-[#c45d3a]/15"
                style={{
                  animation: "fade-slide-up 8s ease-in-out 3s infinite",
                  animationFillMode: "both",
                }}
              >
                <span className="text-[8px] font-inter font-medium text-[#c45d3a]">
                  Read profile →
                </span>
              </div>
            </div>
            <div
              className="absolute inset-6 border-2 border-dashed border-[#c45d3a]/15 rounded-xl pointer-events-none"
              style={{
                animation: "scale-in-out 8s ease-in-out 0.3s infinite",
              }}
            />
          </div>

          {/* Right panel */}
          <div className="border-l border-white/10 bg-[#1e1814] p-2.5 overflow-hidden">
            <div className="text-[9px] font-inter font-semibold text-white/20 uppercase tracking-wider mb-2">
              AI Strategy
            </div>
            <div className="flex items-center gap-2 mb-3">
              <div className="relative w-10 h-10 shrink-0">
                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9"
                    fill="none"
                    stroke="rgba(255,255,255,0.05)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9"
                    fill="none"
                    stroke="#c45d3a"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray="100"
                    style={{
                      animation: "score-fill 8s ease-in-out 2s infinite",
                    }}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-inter font-bold text-white">
                  87
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[9px] font-inter font-medium text-white/50 mb-0.5">
                  Tone match
                </div>
                <div className="h-1 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#c45d3a]"
                    style={{
                      animation: "progress-bar 8s ease-in-out 2s infinite",
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="space-y-1.5 mb-3">
              <div
                className="text-[8px] font-inter text-white/25 leading-tight px-1.5 py-1 rounded bg-white/[0.02] border border-white/5"
                style={{
                  animation: "fade-slide-up 8s ease-in-out 4s infinite",
                  animationFillMode: "both",
                }}
              >
                <span className="text-[#c45d3a] font-medium">Try:</span>{" "}
                &quot;Brand storytelling that hits differently&quot;
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-inter text-white/20">
                  Length
                </span>
                <span className="text-[8px] font-inter text-[#c45d3a] font-medium">
                  Optimal
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-inter text-white/20">
                  Hashtags
                </span>
                <span className="text-[8px] font-inter text-[#c45d3a] font-medium">
                  3 found
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-3 py-2 border-t border-white/10 bg-[#1e1814]">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-inter text-white/15">
              Auto-save
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#c45d3a]" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-inter text-white/15">v7</span>
            <span className="text-[9px] font-inter font-medium text-white/30 bg-white/[0.03] border border-white/5 rounded px-2 py-0.5">
              Export
            </span>
          </div>
        </div>
      </div>

      {/* Toast notification */}
      <div
        className="absolute -top-2 -right-3 bg-[#1e1814] rounded-xl border border-white/8 shadow-lg px-3 py-2 flex items-center gap-2 z-10 max-w-[180px]"
        style={{
          animation: "toast-in 8s ease-in-out 5s infinite",
        }}
      >
        <div className="w-5 h-5 rounded-full bg-[#c45d3a]/10 flex items-center justify-center shrink-0">
          <svg
            className="w-3 h-3 text-[#c45d3a]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
            />
          </svg>
        </div>
        <div>
          <span className="text-[9px] font-inter font-medium text-white/60 block leading-tight">
            New comment
          </span>
          <span className="text-[8px] font-inter text-white/20 leading-tight">
            on Summer Campaign
          </span>
        </div>
      </div>
    </div>
  );
}