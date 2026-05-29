import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  History,
  Image,
  Layers,
  Palette,
  PenTool,
  Sparkles,
  Users,
} from "lucide-react";

const FEATURES = [
  {
    icon: <PenTool className="h-5 w-5" />,
    title: "AI Copy Generation",
    description:
      "Generate headlines, sublines, CTAs, and body copy with a single click. The AI understands your entity type, brand voice, and composition format.",
    bullets: ["Context-aware prompts", "Model routing support", "Bring your own API keys", "One-click acceptance"],
    demo: "AI copy",
  },
  {
    icon: <Sparkles className="h-5 w-5" />,
    title: "AI Strategy Panel",
    description:
      "Your built-in creative director. The Strategy Panel scores tone, length, and engagement potential, then suggests concrete rewrites.",
    bullets: ["Overall score", "Tone and voice rings", "Per-field issues", "One-click suggestions"],
    demo: "Strategy",
  },
  {
    icon: <Palette className="h-5 w-5" />,
    title: "Brand Configuration",
    description:
      "Lock your visual identity into the studio. Colors, typography, logos, and spacing rules persist across every asset.",
    bullets: ["Full color system", "Custom font loading", "Light and dark logos", "Organization-scoped settings"],
    demo: "Brand",
  },
  {
    icon: <Layers className="h-5 w-5" />,
    title: "Composition System",
    description:
      "Design once, publish everywhere. Switch between feed posts, stories, portrait cards, and print layouts without losing intent.",
    bullets: ["Feed and story formats", "Auto-reflow copy", "Face-aware centering", "Native export sizes"],
    demo: "Composition",
  },
  {
    icon: <Image className="h-5 w-5" />,
    title: "Smart Image Studio",
    description:
      "Upload once, crop intelligently per composition. Safe-zone guides and export-ready crops help images hold up everywhere.",
    bullets: ["Crop presets", "Safe-zone guides", "Face-aware centering", "PNG and JPEG export"],
    demo: "Image",
  },
  {
    icon: <BookOpen className="h-5 w-5" />,
    title: "Campaign Packs",
    description:
      "Organize assets into campaigns with default brand settings. Batch-edit, batch-export, and maintain coherence across launches.",
    bullets: ["Campaign grouping", "Default color modes", "Batch export", "Progress tracking"],
    demo: "Campaign",
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: "Team & Approvals",
    description:
      "Built-in review workflows for teams that ship at scale. Send assets for approval, collect feedback, and lock versions.",
    bullets: ["Shareable review links", "Comment threads", "Approve or reject", "Real-time notifications"],
    demo: "Approval",
  },
  {
    icon: <History className="h-5 w-5" />,
    title: "Version History & Compare",
    description:
      "Every save creates a version snapshot. Compare versions side-by-side and roll back when you need to pivot direction.",
    bullets: ["Automatic snapshots", "Side-by-side compare", "Restore previous versions", "Change summaries"],
    demo: "Version",
  },
];

function ScrollReveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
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
      className={`transition-all duration-700 ${visible ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function MiniDemo({ title, seed }: { title: string; seed: number }) {
  const rows = ["Headline", "Subline", "CTA", "Export"];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
      <div className="flex items-center gap-1.5 border-b border-[var(--easel-border)] bg-[var(--easel-bg-raised)] px-3 py-2">
        <div className="h-2.5 w-2.5 rounded-full bg-[var(--easel-danger)]" />
        <div className="h-2.5 w-2.5 rounded-full bg-[var(--easel-warning)]" />
        <div className="h-2.5 w-2.5 rounded-full bg-[var(--easel-accent)]" />
        <span className="ml-2 font-inter text-[9px] capitalize text-[var(--easel-text-muted)]">{title} preview</span>
      </div>

      <div className="flex h-[260px] items-center justify-center overflow-hidden bg-[var(--easel-bg)] p-4 md:h-[300px] md:p-5">
        <div className="w-full max-w-[280px] rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-inter text-[10px] font-semibold uppercase tracking-wider text-[var(--easel-accent-label)]">
              {title}
            </span>
            <span className="rounded-full bg-[var(--easel-accent-dim)] px-2 py-0.5 font-inter text-[9px] text-[var(--easel-accent-label)]">
              {82 + seed}%
            </span>
          </div>
          <div className="space-y-2">
            {rows.map((row, index) => (
              <div
                key={row}
                className="rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg-raised)] p-2.5"
                style={{ animation: `fade-slide-up 6s ease-in-out ${index * 0.4}s infinite`, animationFillMode: "both" }}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-inter text-[9px] text-[var(--easel-text-muted)]">{row}</span>
                  {index % 2 === 0 && <CheckCircle2 className="h-3 w-3 text-[var(--easel-accent-label)]" />}
                </div>
                <div className="h-1.5 rounded-full bg-[var(--easel-bg-overlay)]">
                  <div
                    className="h-1.5 rounded-full bg-[var(--easel-accent)]"
                    style={{ width: `${55 + index * 12}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureRow({ feature, index }: { feature: (typeof FEATURES)[0]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const reversed = index % 2 === 1;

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
    <div className={`flex flex-col justify-center transition-all duration-700 ${inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] text-[var(--easel-accent-label)]">
          {feature.icon}
        </div>
        <span className="font-inter text-[10px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>
      <h3 className="mb-4 font-garamond text-2xl font-semibold leading-tight text-[var(--easel-text)] md:text-3xl">
        {feature.title}
      </h3>
      <p className="mb-6 max-w-lg font-inter text-sm leading-relaxed text-[var(--easel-text-muted)] md:text-base">
        {feature.description}
      </p>
      <ul className="space-y-3">
        {feature.bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-3 font-inter text-sm text-[var(--easel-text-muted)]">
            <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--easel-accent-dim)]">
              <CheckCircle2 className="h-3 w-3 text-[var(--easel-accent-label)]" />
            </div>
            <span>{bullet}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const demoSide = (
    <div className={`transition-all delay-150 duration-700 ${inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}>
      <MiniDemo title={feature.demo} seed={index} />
    </div>
  );

  return (
    <div ref={ref} className="relative">
      <div className={`grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16 ${reversed ? "lg:grid-flow-dense" : ""}`}>
        <div className={reversed ? "lg:col-start-2" : ""}>{textSide}</div>
        <div className={reversed ? "lg:col-start-1" : ""}>{demoSide}</div>
      </div>
    </div>
  );
}

export default function FeatureDeepDive() {
  return (
    <section id="capabilities" className="relative bg-[var(--easel-bg)] py-24 md:py-32">
      <div className="relative mx-auto max-w-7xl px-4 md:px-6">
        {/* Section header */}
        <div className="mx-auto mb-16 max-w-2xl text-center md:mb-24">
          <ScrollReveal>
            <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] px-5 py-2.5">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--easel-accent-dim)]">
                <Sparkles className="h-3 w-3 text-[var(--easel-accent-label)]" />
              </div>
              <span className="font-inter text-sm font-medium text-[var(--easel-text-muted)]">Capabilities</span>
              <div className="h-4 w-px bg-[var(--easel-border)]" />
              <span className="font-inter text-sm font-medium text-[var(--easel-accent-label)]">8 tools</span>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={100}>
            <h2 className="mb-5 font-garamond text-4xl font-semibold leading-tight text-[var(--easel-text)] md:text-5xl">
              Everything you need to ship faster
            </h2>
          </ScrollReveal>

          <ScrollReveal delay={200}>
            <p className="mx-auto max-w-lg font-inter text-base leading-relaxed text-[var(--easel-text-muted)]">
              Eight core capabilities. Each one designed to remove the friction between having an idea and shipping it.
            </p>
          </ScrollReveal>
        </div>

        <div className="space-y-20 md:space-y-28">
          {FEATURES.map((feature, index) => (
            <FeatureRow key={feature.title} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}