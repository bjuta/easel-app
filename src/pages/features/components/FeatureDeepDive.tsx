import { useEffect, useRef, useState } from "react";
import {
  PenTool,
  Sparkles,
  Palette,
  Layers,
  Image,
  BookOpen,
  Users,
  History,
  CheckCircle2,
} from "lucide-react";

/* ================================================================
   FEATURE DEEP DIVE — Interactive animated showcases
   ================================================================ */

const FEATURES = [
  {
    icon: <PenTool className="w-5 h-5 text-[#c45d3a]" />,
    label: "01",
    title: "AI Copy Generation",
    description:
      "Generate headlines, sublines, CTAs, and body copy with a single click. The AI understands your entity type, brand voice, and composition format — so every suggestion feels editorial, not robotic.",
    bullets: [
      "Context-aware prompts based on entity type",
      "OpenAI GPT-4o and Claude 3 Haiku support",
      "Bring your own API keys for full control",
      "One-click acceptance into any field",
    ],
    demo: "ai-copy",
  },
  {
    icon: <Sparkles className="w-5 h-5 text-[#d4a853]" />,
    label: "02",
    title: "AI Strategy Panel",
    description:
      "Your built-in creative director. The Strategy Panel scores your copy on tone, length, and engagement potential — then suggests concrete rewrites with explanations you can apply instantly.",
    bullets: [
      "Overall score with status messaging",
      "Tone & Voice, Length, Engagement rings",
      "Per-field issues and suggested rewrites",
      "One-click apply for any suggestion",
    ],
    demo: "strategy",
  },
  {
    icon: <Palette className="w-5 h-5 text-[#b8522f]" />,
    label: "03",
    title: "Brand Configuration",
    description:
      "Lock your entire visual identity into the studio. Colors, typography, logos, and spacing rules persist across every asset and every team member.",
    bullets: [
      "Full color system with live preview",
      "Custom font loading via woff2 URLs",
      "Light and dark logo variants",
      "Organization-scoped settings",
    ],
    demo: "brand",
  },
  {
    icon: <Layers className="w-5 h-5 text-[#c45d3a]" />,
    label: "04",
    title: "Composition System",
    description:
      "Design once, publish everywhere. Switch between feed posts, stories, portrait cards, and print layouts without losing copy, crops, or brand settings.",
    bullets: [
      "Feed, Story, Portrait, and Print A4",
      "Auto-reflow copy on composition switch",
      "Face-aware image centering",
      "Platform-native export resolutions",
    ],
    demo: "composition",
  },
  {
    icon: <Image className="w-5 h-5 text-[#c45d3a]" />,
    label: "05",
    title: "Smart Image Studio",
    description:
      "Upload once, crop intelligently per composition. Safe-zone guides, face detection, and export-ready crops mean your images look right on every platform.",
    bullets: [
      "Per-composition crop presets",
      "Safe-zone and bleed guides",
      "Face-aware centering",
      "PNG, JPEG, and PDF export",
    ],
    demo: "image",
  },
  {
    icon: <BookOpen className="w-5 h-5 text-[#d4a853]" />,
    label: "06",
    title: "Campaign Packs",
    description:
      "Organize assets into campaigns with default brand settings. Batch-edit, batch-export, and maintain visual coherence across every launch, product drop, or seasonal campaign.",
    bullets: [
      "Campaign-level asset grouping",
      "Default color mode & typography per campaign",
      "Batch export with consistent naming",
      "Progress tracking per campaign",
    ],
    demo: "campaign",
  },
  {
    icon: <Users className="w-5 h-5 text-[#b8522f]" />,
    label: "07",
    title: "Team & Approvals",
    description:
      "Built-in review workflows for teams that ship at scale. Send assets for approval via shareable links, collect threaded feedback, and lock versions before anything goes live.",
    bullets: [
      "Shareable review links — no account needed",
      "Comment threads per asset",
      "Approve, reject, or request changes",
      "Real-time notification toasts for decisions",
    ],
    demo: "approval",
  },
  {
    icon: <History className="w-5 h-5 text-[#c45d3a]" />,
    label: "08",
    title: "Version History & Compare",
    description:
      "Every save creates a version snapshot. Compare any two versions side-by-side, see exactly what changed, and roll back instantly when you need to pivot direction.",
    bullets: [
      "Automatic snapshot on every save",
      "Side-by-side comparison mode",
      "Restore any previous version in one click",
      "Change summaries per version",
    ],
    demo: "version",
  },
];

export default function FeatureDeepDive() {
  return (
    <section id="capabilities" className="bg-wk-paper dark:bg-[#1D1D2C] py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
            <span className="wk-label mb-3 block">Capabilities</span>
            <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
              Explore every tool inside the studio
            </h2>
            <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
              Eight core capabilities. Each one designed to remove the friction between having an idea and shipping it.
            </p>
          </div>
        </ScrollReveal>

        <div className="space-y-20 md:space-y-28">
          {FEATURES.map((f, idx) => (
            <FeatureRow
              key={f.title}
              feature={f}
              reversed={idx % 2 === 1}
              index={idx}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function ScrollReveal({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${
        visible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-8"
      }`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function FeatureRow({
  feature,
  reversed,
  index,
}: {
  feature: (typeof FEATURES)[0];
  reversed: boolean;
  index: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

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
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const textSide = (
    <div
      className={`flex flex-col justify-center transition-all duration-700 ${
        inView
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-6"
      }`}
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-[#c45d3a]/8 border border-[#c45d3a]/15 flex items-center justify-center">
          {feature.icon}
        </div>
        <span className="text-[10px] font-inter font-semibold text-wk-meta-grey/50 dark:text-white/20 uppercase tracking-wider">
          {feature.label}
        </span>
      </div>
      <h3 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
        {feature.title}
      </h3>
      <p className="text-sm md:text-base text-wk-meta-grey/80 dark:text-white/35 leading-relaxed font-inter mb-6 max-w-lg">
        {feature.description}
      </p>
      <ul className="space-y-2.5">
        {feature.bullets.map((b) => (
          <li
            key={b}
            className="flex items-start gap-2.5 text-sm text-wk-meta-grey/70 dark:text-white/50 font-inter"
          >
            <CheckCircle2 className="w-4 h-4 text-[#c45d3a]/70 shrink-0 mt-0.5" />
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const demoSide = (
    <div
      className={`transition-all duration-700 delay-150 ${
        inView
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-6"
      }`}
    >
      <MiniDemo type={feature.demo} seed={index} />
    </div>
  );

  return (
    <div
      ref={ref}
      className={`grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center ${
        reversed ? "lg:grid-flow-dense" : ""
      }`}
    >
      <div className={reversed ? "lg:col-start-2" : ""}>{textSide}</div>
      <div className={reversed ? "lg:col-start-1" : ""}>{demoSide}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  MINI DEMOS — Animated CSS showcases                                  */
/* ------------------------------------------------------------------ */
function MiniDemo({ type, seed }: { type: string; seed: number }) {
  return (
    <div className="relative rounded-2xl border border-white/10 bg-[#1e1814] shadow-[0_8px_30px_rgba(0,0,0,0.3)] overflow-hidden">
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/10 bg-[#1e1814]">
        <div className="w-2.5 h-2.5 rounded-full bg-[#b8522f]" />
        <div className="w-2.5 h-2.5 rounded-full bg-[#d4a853]" />
        <div className="w-2.5 h-2.5 rounded-full bg-[#c45d3a]" />
        <span className="ml-2 text-[9px] text-white/30 font-inter capitalize">
          {type.replace("-", " ")} preview
        </span>
      </div>

      <div className="p-4 md:p-5 bg-[#2a1810] h-[260px] md:h-[300px] flex items-center justify-center overflow-hidden">
        {type === "ai-copy" && <DemoAICopy />}
        {type === "strategy" && <DemoStrategy />}
        {type === "brand" && <DemoBrand />}
        {type === "composition" && <DemoComposition />}
        {type === "image" && <DemoImage />}
        {type === "campaign" && <DemoCampaign />}
        {type === "approval" && <DemoApproval />}
        {type === "version" && <DemoVersion />}
      </div>
    </div>
  );
}

/* ============ DEMO COMPONENTS ============ */

function DemoAICopy() {
  return (
    <div className="w-full max-w-[260px]">
      <div className="text-[9px] font-inter font-semibold text-white/20 uppercase tracking-wider mb-2">
        Generated copy
      </div>
      <div className="space-y-2">
        {[
          { text: "Nova Studio", delay: 0 },
          { text: "Redefining modern brand storytelling", delay: 0.8 },
          { text: "Read the full profile →", delay: 1.6, cta: true },
        ].map((line) => (
          <div
            key={line.text}
            className={`rounded border p-2.5 transition-all ${
              line.cta
                ? "bg-[#c45d3a]/5 border-[#c45d3a]/10"
                : "bg-white/[0.02] border-white/5"
            }`}
            style={{
              animation: `fade-slide-up 6s ease-in-out ${line.delay}s infinite`,
              animationFillMode: "both",
            }}
          >
            <span
              className={`text-[10px] font-inter ${
                line.cta
                  ? "text-[#c45d3a] font-medium"
                  : "text-white/60"
              }`}
            >
              {line.text}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <span className="text-[8px] font-inter text-white/15">Entity:</span>
        <span className="text-[8px] font-inter font-medium text-white/40 bg-white/[0.02] border border-white/5 rounded px-1.5 py-0.5">
          Brand Profile
        </span>
      </div>
    </div>
  );
}

function DemoStrategy() {
  return (
    <div className="w-full max-w-[260px] space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative w-12 h-12 shrink-0">
          <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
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
              style={{ animation: "score-fill 6s ease-in-out infinite" }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xs font-inter font-bold text-white">
            92
          </span>
        </div>
        <div className="flex-1">
          <div className="text-[10px] font-inter font-medium text-white/50 mb-0.5">
            Overall Score
          </div>
          <div className="text-[9px] font-inter text-[#c45d3a] font-medium">
            Strong
          </div>
        </div>
      </div>

      {[
        { label: "Tone match", pct: "92%", w: "92%", delay: 0.5 },
        { label: "Length", pct: "Optimal", w: "78%", delay: 1.0 },
        { label: "Engagement", pct: "High", w: "85%", delay: 1.5 },
      ].map((row) => (
        <div key={row.label}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-inter text-white/20">
              {row.label}
            </span>
            <span className="text-[9px] font-inter font-medium text-white/50">
              {row.pct}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#c45d3a]"
              style={{
                width: row.w,
                animation: `progress-bar 6s ease-in-out ${row.delay}s infinite`,
              }}
            />
          </div>
        </div>
      ))}

      <div
        className="mt-2 rounded border bg-white/[0.02] border-white/5 p-2"
        style={{
          animation: "fade-slide-up 6s ease-in-out 2s infinite",
          animationFillMode: "both",
        }}
      >
        <span className="text-[9px] font-inter text-[#c45d3a] font-medium">
          Suggestion:
        </span>
        <span className="text-[9px] font-inter text-white/25 ml-1">
          Try a softer CTA verb
        </span>
      </div>
    </div>
  );
}

function DemoBrand() {
  const swatches = [
    { color: "#c45d3a", name: "Olive" },
    { color: "#b8522f", name: "Rust" },
    { color: "#d4a853", name: "Gold" },
    { color: "#2a1810", name: "Plum" },
  ];
  return (
    <div className="w-full max-w-[260px]">
      <div className="text-[9px] font-inter font-semibold text-white/20 uppercase tracking-wider mb-3">
        Brand Colors
      </div>
      <div className="grid grid-cols-4 gap-2 mb-4">
        {swatches.map((s, i) => (
          <div
            key={s.name}
            className="text-center"
            style={{
              animation: `fade-slide-up 6s ease-in-out ${i * 0.3}s infinite`,
              animationFillMode: "both",
            }}
          >
            <div
              className="w-10 h-10 rounded-xl mx-auto mb-1 border border-white/5"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-[8px] font-inter text-white/15">
              {s.name}
            </span>
          </div>
        ))}
      </div>
      <div className="text-[9px] font-inter font-semibold text-white/20 uppercase tracking-wider mb-2">
        Typography
      </div>
      <div className="bg-white/[0.02] border border-white/5 rounded p-2 mb-2">
        <span className="font-garamond text-xs text-white/50 block mb-0.5">
          EB Garamond
        </span>
        <span className="text-[8px] font-inter text-white/15">
          Headlines &amp; display
        </span>
      </div>
      <div className="bg-white/[0.02] border border-white/5 rounded p-2">
        <span className="font-inter text-xs text-white/50 block mb-0.5">
          Inter
        </span>
        <span className="text-[8px] font-inter text-white/15">
          Body &amp; UI
        </span>
      </div>
    </div>
  );
}

function DemoComposition() {
  const tabs = ["Feed", "Story", "Portrait", "Print"];
  return (
    <div className="w-full max-w-[260px]">
      <div className="flex gap-1 mb-3">
        {tabs.map((t, i) => (
          <span
            key={t}
            className={`flex-1 text-center text-[9px] font-inter font-medium py-1 rounded transition-all ${
              i === 1
                ? "bg-white/10 text-white"
                : "bg-white/[0.02] text-white/20 border border-white/5"
            }`}
            style={
              i === 2
                ? {
                    animation: "highlight-cycle 6s ease-in-out 1.5s infinite",
                  }
                : undefined
            }
          >
            {t}
          </span>
        ))}
      </div>
      <div
        className="relative rounded-xl bg-[#2a1810] p-4 h-[160px] flex flex-col justify-end overflow-hidden"
        style={{
          animation: "scale-in-out 6s ease-in-out infinite",
        }}
      >
        <span className="text-[9px] font-inter font-semibold uppercase tracking-wider text-[#c45d3a] mb-1 block">
          Brand Profile
        </span>
        <h4 className="font-garamond text-lg font-semibold text-white leading-tight mb-0.5">
          Nova Studio
        </h4>
        <p className="text-[9px] text-white/40 font-inter">
          Redefining modern brand storytelling
        </p>
        <div
          className="absolute inset-3 border-2 border-dashed border-[#c45d3a]/20 rounded pointer-events-none"
          style={{
            animation: "scale-in-out 6s ease-in-out 0.5s infinite",
          }}
        />
      </div>
    </div>
  );
}

function DemoImage() {
  return (
    <div className="w-full max-w-[260px] relative">
      <div className="relative rounded-xl bg-[#2a1810] h-[180px] flex items-center justify-center overflow-hidden">
        <span className="text-[10px] font-inter text-white/30">
          Portrait upload
        </span>
        {/* Crop overlay */}
        <div
          className="absolute inset-4 border-2 border-dashed border-[#c45d3a]/25 rounded"
          style={{
            animation: "scale-in-out 6s ease-in-out infinite",
          }}
        >
          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#c45d3a] rounded-full" />
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#c45d3a] rounded-full" />
          <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-3 bg-[#c45d3a] rounded-full" />
          <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-3 bg-[#c45d3a] rounded-full" />
        </div>
        {/* Safe zone */}
        <div
          className="absolute inset-8 border border-[#b8522f]/20 rounded"
          style={{
            animation: "scale-in-out 6s ease-in-out 0.8s infinite",
          }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-[9px] font-inter text-white/15">
        <span>Safe zone</span>
        <span className="text-[#c45d3a] font-medium">Face detected</span>
      </div>
    </div>
  );
}

function DemoCampaign() {
  const campaigns = [
    { name: "Q3 Product Launches", count: 12 },
    { name: "Emerging Brands", count: 8 },
    { name: "Seasonal Campaign", count: 24 },
  ];
  return (
    <div className="w-full max-w-[260px]">
      <div className="text-[9px] font-inter font-semibold text-white/20 uppercase tracking-wider mb-2">
        Active Campaigns
      </div>
      <div className="space-y-1.5">
        {campaigns.map((c, i) => (
          <div
            key={c.name}
            className="flex items-center justify-between bg-white/[0.02] border border-white/5 rounded p-2.5"
            style={{
              animation: `fade-slide-up 6s ease-in-out ${i * 0.4}s infinite`,
              animationFillMode: "both",
            }}
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-[#c45d3a]/8 flex items-center justify-center">
                <BookOpen className="w-3 h-3 text-[#c45d3a]" />
              </div>
              <span className="text-[10px] font-inter font-medium text-white/40">
                {c.name}
              </span>
            </div>
            <span className="text-[9px] font-inter font-medium text-white/20 bg-white/[0.02] px-1.5 py-0.5 rounded">
              {c.count} assets
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <span className="text-[8px] font-inter text-white/15">
          Default brand:
        </span>
        <span className="text-[8px] font-inter font-medium text-white/40 bg-white/[0.02] border border-white/5 rounded px-1.5 py-0.5">
          Field &amp; Frame
        </span>
      </div>
    </div>
  );
}

function DemoApproval() {
  return (
    <div className="w-full max-w-[260px]">
      <div className="rounded-xl bg-[#2a1810] h-[90px] flex items-center justify-center mb-2">
        <span className="text-[10px] font-garamond text-white/40">
          Nova Studio
        </span>
      </div>
      <div className="bg-white/[0.02] border border-white/5 rounded-xl p-2.5 space-y-2">
        <div className="text-[9px] font-inter font-semibold text-white/20 uppercase tracking-wider">
          Comments
        </div>
        <div
          className="flex items-start gap-2"
          style={{
            animation: "fade-slide-up 6s ease-in-out 0.5s infinite",
            animationFillMode: "both",
          }}
        >
          <div className="w-6 h-6 rounded-full bg-[#b8522f]/10 flex items-center justify-center shrink-0">
            <span className="text-[7px] font-inter font-bold text-[#b8522f]">
              JC
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-inter font-medium text-white/40 block">
              Jordan Chen
            </span>
            <p className="text-[9px] font-inter text-white/20 truncate">
              Love the headline. Ship it.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 pt-1">
          <span
            className="flex-1 text-center text-[9px] font-inter font-medium text-[#c45d3a] bg-[#c45d3a]/5 py-1 rounded border border-[#c45d3a]/10"
            style={{
              animation: "fade-slide-up 6s ease-in-out 1.2s infinite",
              animationFillMode: "both",
            }}
          >
            Approve
          </span>
          <span
            className="flex-1 text-center text-[9px] font-inter font-medium text-[#b8522f] bg-[#b8522f]/5 py-1 rounded border border-[#b8522f]/10"
            style={{
              animation: "fade-slide-up 6s ease-in-out 1.4s infinite",
              animationFillMode: "both",
            }}
          >
            Request changes
          </span>
        </div>
      </div>
    </div>
  );
}

function DemoVersion() {
  return (
    <div className="w-full max-w-[260px]">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[9px] font-inter font-medium text-white/50 bg-[#c45d3a]/5 px-1.5 py-0.5 rounded border border-[#c45d3a]/10">
          v7 Current
        </span>
        <span className="text-[9px] font-inter text-white/15">v3</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div
          className="rounded border border-white/5 bg-white/[0.01] p-2"
          style={{
            animation: "scale-in-out 6s ease-in-out infinite",
          }}
        >
          <div className="h-16 rounded bg-[#3d4f5f]/80 mb-1.5 flex items-center justify-center">
            <span className="text-[8px] font-garamond text-white/25">v3</span>
          </div>
          <span className="text-[8px] font-inter text-white/15 block">
            Original headline
          </span>
        </div>
        <div
          className="rounded border border-[#c45d3a]/10 bg-[#c45d3a]/[0.02] p-2"
          style={{
            animation: "scale-in-out 6s ease-in-out 0.5s infinite",
          }}
        >
          <div className="h-16 rounded bg-[#3d4f5f]/80 mb-1.5 flex items-center justify-center relative overflow-hidden">
            <span className="text-[8px] font-garamond text-white/25">v7</span>
            <div
              className="absolute inset-0 bg-[#c45d3a]/5"
              style={{
                animation: "highlight-cycle 6s ease-in-out 1s infinite",
              }}
            />
          </div>
          <span className="text-[8px] font-inter text-[#c45d3a] font-medium block">
            Updated copy
          </span>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[8px] font-inter text-white/15">
          2 changes detected
        </span>
        <span className="text-[8px] font-inter font-medium text-white/30 bg-white/[0.02] border border-white/5 rounded px-1.5 py-0.5">
          Rollback
        </span>
      </div>
    </div>
  );
}