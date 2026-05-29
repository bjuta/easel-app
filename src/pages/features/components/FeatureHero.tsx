import { useEffect, useRef, useState } from "react";
import { ArrowRight, Play, X, Zap } from "lucide-react";
import { Link } from "react-router-dom";

/* ================================================================
   FEATURES HERO — tokenized Easel public hero with live studio preview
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
      className="relative min-h-[85vh] flex items-center overflow-hidden bg-[var(--easel-bg)] pt-20"
    >
      {/* Background texture */}
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, var(--easel-accent) 1px, transparent 0)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="absolute top-0 right-0 w-[60%] h-full opacity-100 pointer-events-none">
        <div className="absolute top-[10%] right-[15%] w-80 h-80 rounded-full bg-[var(--easel-accent-glow)] blur-[140px]" />
        <div className="absolute bottom-[20%] right-[5%] w-72 h-72 rounded-full bg-[var(--easel-accent-dim)] blur-[100px]" />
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
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--easel-accent-dim)] border border-[rgba(142,228,186,0.22)] mb-6">
              <Zap className="w-3.5 h-3.5 text-[var(--easel-accent-label)]" />
              <span className="text-xs font-inter font-medium text-[var(--easel-accent-label)] tracking-wide">
                12 capabilities. One studio.
              </span>
            </div>
            <h1 className="font-garamond text-4xl md:text-5xl lg:text-[64px] font-semibold text-[var(--easel-text)] leading-[1.05] tracking-tight mb-6">
              Every tool your team needs.
              <br />
              <span className="text-[var(--easel-accent-label)]">None of the noise.</span>
            </h1>
            <p className="text-base md:text-lg text-[var(--easel-text-muted)] leading-relaxed mb-8 max-w-md font-inter">
              AI copy that actually sounds like you. Brand guardrails that don't let anything drift. Approvals that happen in one thread, not six apps. Here is everything Easel puts in one studio.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <Link
                to="/auth"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[var(--easel-accent)] text-[var(--easel-accent-on)] rounded-lg text-sm font-inter font-semibold hover:bg-[var(--easel-accent-hover)] transition-colors whitespace-nowrap"
              >
                <Zap className="w-4 h-4" />
                Start free trial
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={() => setDemoOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[var(--easel-bg-surface)] border border-[var(--easel-border-strong)] text-[var(--easel-text)] rounded-lg text-sm font-inter font-medium hover:bg-[var(--easel-bg-raised)] transition-colors whitespace-nowrap cursor-pointer"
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
            className="absolute inset-0 bg-[var(--easel-bg)]/90 backdrop-blur-sm"
            style={{
              animation: "modal-backdrop-in 0.3s ease-out forwards",
            }}
          />
          <div
            className="relative w-full max-w-2xl bg-[var(--easel-bg-surface)] border border-[var(--easel-border-strong)] rounded-2xl p-8 shadow-[var(--easel-shadow-lg)]"
            style={{
              animation:
                "modal-content-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
            }}
          >
            <button
              onClick={() => setDemoOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-[var(--easel-bg-raised)] border border-[var(--easel-border)] flex items-center justify-center text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-garamond text-2xl font-semibold text-[var(--easel-text)] mb-3">
              Studio Walkthrough
            </h3>
            <p className="text-sm text-[var(--easel-text-muted)] font-inter mb-6">
              Full video walkthrough coming soon. In the meantime, start a free
              trial to experience the studio firsthand.
            </p>
            <Link
              to="/auth"
              onClick={() => setDemoOpen(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--easel-accent)] text-[var(--easel-accent-on)] rounded-lg text-sm font-inter font-semibold hover:bg-[var(--easel-accent-hover)] transition-colors"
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
/*  HERO STUDIO PREVIEW — Interactive animated mockup                  */
/* ------------------------------------------------------------------ */
function HeroStudioPreview() {
  return (
    <div className="relative">
      <div className="relative rounded-2xl border border-[var(--easel-border-strong)] bg-[var(--easel-bg-surface)] shadow-[var(--easel-shadow-lg)] overflow-hidden">
        {/* Window chrome */}
        <div className="flex items-center gap-1.5 px-3 py-2 border-b border-[var(--easel-border)] bg-[var(--easel-bg-raised)]">
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--easel-danger)]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--easel-warning)]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--easel-accent)]" />
          <span className="ml-2 text-[10px] text-[var(--easel-text-muted)] font-inter">
            Easel Content Studio
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            {["Feed", "Story", "Portrait"].map((f) => (
              <span
                key={f}
                className="text-[9px] font-inter text-[var(--easel-text-muted)] px-1.5 py-0.5 rounded bg-[var(--easel-bg-surface)] border border-[var(--easel-border)]"
              >
                {f}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[140px_1fr_160px] h-[300px]">
          {/* Left sidebar */}
          <div className="border-r border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-2.5 space-y-2 overflow-hidden">
            <div className="text-[9px] font-inter font-semibold text-[var(--easel-text-muted)] uppercase tracking-wider mb-2">
              Templates
            </div>
            {["Brand", "Launch", "Essay"].map((label, i) => (
              <div
                key={label}
                className="rounded border p-2 transition-all border-[var(--easel-border)] bg-[var(--easel-bg-raised)]"
                style={{
                  animation: `highlight-cycle 8s ease-in-out ${i * 2.6}s infinite`,
                }}
              >
                <div className="w-full aspect-[4/3] rounded mb-1.5 flex items-center justify-center bg-[var(--easel-bg-surface)] border border-[var(--easel-border)]">
                  <span className="text-[8px] font-inter text-[var(--easel-text-muted)]">
                    {label}
                  </span>
                </div>
                <div className="h-1.5 w-3/4 rounded-full bg-[var(--easel-bg-overlay)]" />
              </div>
            ))}
          </div>

          {/* Center canvas */}
          <div className="relative bg-[var(--easel-bg)] p-4 flex items-center justify-center overflow-hidden">
            <div
              className="w-full max-w-[220px] rounded-xl bg-[var(--easel-bg-surface)] border border-[var(--easel-border)] p-4 relative shadow-lg"
              style={{
                animation: "scale-in-out 8s ease-in-out infinite",
              }}
            >
              <span
                className="inline-block text-[8px] font-inter font-semibold uppercase tracking-wider text-[var(--easel-accent-label)] mb-2"
                style={{
                  animation: "fade-slide-up 8s ease-in-out 0.5s infinite",
                  animationFillMode: "both",
                }}
              >
                Brand Profile
              </span>
              <div className="overflow-hidden mb-1.5">
                <h3
                  className="font-garamond text-lg font-semibold text-[var(--easel-text)] leading-tight whitespace-nowrap"
                  style={{
                    animation: "typing 8s steps(12, end) infinite",
                  }}
                >
                  Nova Studio
                  <span
                    className="inline-block w-[2px] h-[16px] bg-[var(--easel-accent)] ml-0.5 align-middle"
                    style={{
                      animation: "blink-cursor 0.8s step-end infinite",
                    }}
                  />
                </h3>
              </div>
              <p
                className="text-[9px] text-[var(--easel-text-muted)] font-inter leading-relaxed"
                style={{
                  animation: "fade-slide-up 8s ease-in-out 2s infinite",
                  animationFillMode: "both",
                }}
              >
                Redefining modern brand storytelling at scale
              </p>
              <div
                className="mt-3 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--easel-accent-dim)] border border-[rgba(142,228,186,0.22)]"
                style={{
                  animation: "fade-slide-up 8s ease-in-out 3s infinite",
                  animationFillMode: "both",
                }}
              >
                <span className="text-[8px] font-inter font-medium text-[var(--easel-accent-label)]">
                  Read profile →
                </span>
              </div>
            </div>
            <div
              className="absolute inset-6 border-2 border-dashed border-[rgba(142,228,186,0.22)] rounded-xl pointer-events-none"
              style={{
                animation: "scale-in-out 8s ease-in-out 0.3s infinite",
              }}
            />
          </div>

          {/* Right panel */}
          <div className="border-l border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-2.5 overflow-hidden">
            <div className="text-[9px] font-inter font-semibold text-[var(--easel-text-muted)] uppercase tracking-wider mb-2">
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
                    stroke="var(--easel-border-strong)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9"
                    fill="none"
                    stroke="var(--easel-accent)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray="100"
                    style={{
                      animation: "score-fill 8s ease-in-out 2s infinite",
                    }}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-inter font-bold text-[var(--easel-text)]">
                  87
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[9px] font-inter font-medium text-[var(--easel-text-muted)] mb-0.5">
                  Tone match
                </div>
                <div className="h-1 rounded-full bg-[var(--easel-bg-raised)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--easel-accent)]"
                    style={{
                      animation: "progress-bar 8s ease-in-out 2s infinite",
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="space-y-1.5 mb-3">
              <div
                className="text-[8px] font-inter text-[var(--easel-text-muted)] leading-tight px-1.5 py-1 rounded bg-[var(--easel-bg-raised)] border border-[var(--easel-border)]"
                style={{
                  animation: "fade-slide-up 8s ease-in-out 4s infinite",
                  animationFillMode: "both",
                }}
              >
                <span className="text-[var(--easel-accent-label)] font-medium">Try:</span>{" "}
                &quot;Brand storytelling that hits differently&quot;
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-inter text-[var(--easel-text-muted)]">
                  Length
                </span>
                <span className="text-[8px] font-inter text-[var(--easel-accent-label)] font-medium">
                  Optimal
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-inter text-[var(--easel-text-muted)]">
                  Hashtags
                </span>
                <span className="text-[8px] font-inter text-[var(--easel-accent-label)] font-medium">
                  3 found
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-3 py-2 border-t border-[var(--easel-border)] bg-[var(--easel-bg-raised)]">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-inter text-[var(--easel-text-muted)]">
              Auto-save
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--easel-accent)]" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-inter text-[var(--easel-text-muted)]">v7</span>
            <span className="text-[9px] font-inter font-medium text-[var(--easel-text)] bg-[var(--easel-bg-surface)] border border-[var(--easel-border)] rounded px-2 py-0.5">
              Export
            </span>
          </div>
        </div>
      </div>

      {/* Toast notification */}
      <div
        className="absolute -top-2 -right-3 bg-[var(--easel-bg-surface)] rounded-xl border border-[var(--easel-border)] shadow-lg px-3 py-2 flex items-center gap-2 z-10 max-w-[180px]"
        style={{
          animation: "toast-in 8s ease-in-out 5s infinite",
        }}
      >
        <div className="w-5 h-5 rounded-full bg-[var(--easel-accent-dim)] flex items-center justify-center shrink-0">
          <svg
            className="w-3 h-3 text-[var(--easel-accent-label)]"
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
          <span className="text-[9px] font-inter font-medium text-[var(--easel-text)] block leading-tight">
            New comment
          </span>
          <span className="text-[8px] font-inter text-[var(--easel-text-muted)] leading-tight">
            on Summer Campaign
          </span>
        </div>
      </div>
    </div>
  );
}
