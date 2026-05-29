import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Search,
  X,
} from "lucide-react";
import FeaturesNav from "./components/FeaturesNav";
import FeatureHero from "./components/FeatureHero";
import FeatureDeepDive from "./components/FeatureDeepDive";
import FeaturesCTAFooter from "./components/FeaturesCTAFooter";
import PlanCompare from "./components/PlanCompare";

function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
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
      className={`transition-all duration-700 ease-out ${className} ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

const EXTRA_FEATURES = [
  {
    icon: <Search className="h-5 w-5" />,
    title: "Asset Library",
    description: "A central home for every asset your team creates. Search, filter by status, and perform bulk actions.",
  },
  {
    icon: <Bell className="h-5 w-5" />,
    title: "Real-time Notifications",
    description: "Stay in the loop when approvals come in, comments are posted, or campaign activity happens.",
  },
  {
    icon: <Download className="h-5 w-5" />,
    title: "Export System",
    description: "Download every composition at the exact resolution each platform demands.",
  },
  {
    icon: <BarChart3 className="h-5 w-5" />,
    title: "Asset Analytics",
    description: "Track what your team creates, how fast you ship, and which compositions perform best.",
  },
];

const COMPARE_ROWS = [
  { feature: "AI copy generation", starter: true, creator: true, team: true },
  { feature: "AI Strategy Panel", starter: false, creator: true, team: true },
  { feature: "Smart Image Crops", starter: false, creator: true, team: true },
  { feature: "Brand Configurations", starter: false, creator: true, team: true },
  { feature: "Team Approvals", starter: false, creator: false, team: true },
  { feature: "Shared Asset Library", starter: false, creator: false, team: true },
];

function CapabilityCell({ value }: { value: boolean }) {
  return value ? (
    <CheckCircle2 className="h-4 w-4 text-[var(--easel-accent-label)]" />
  ) : (
    <X className="h-4 w-4 text-[var(--easel-text-faint)]" />
  );
}

function SupplementaryFeatures() {
  return (
    <section className="bg-[var(--easel-bg)] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <Reveal>
          <div className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
            <span className="wk-label mb-3 block">More capabilities</span>
            <h2 className="mb-4 font-garamond text-3xl font-semibold leading-tight text-[var(--easel-text)] md:text-4xl">
              The full toolkit
            </h2>
            <p className="font-inter text-base leading-relaxed text-[var(--easel-text-muted)]">
              Four more features that keep your team organized, informed, and shipping faster.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-5">
          {EXTRA_FEATURES.map((feature, idx) => (
            <Reveal key={feature.title} delay={idx * 80}>
              <div className="group h-full rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-6 transition-all duration-300 hover:border-[rgba(142,228,186,0.28)] hover:bg-[var(--easel-bg-raised)]">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] text-[var(--easel-accent-label)] transition-colors">
                  {feature.icon}
                </div>
                <h3 className="mb-2 font-garamond text-lg font-semibold text-[var(--easel-text)]">
                  {feature.title}
                </h3>
                <p className="font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">
                  {feature.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ComparisonSection() {
  const [expanded, setExpanded] = useState(false);
  const rows = expanded ? COMPARE_ROWS : COMPARE_ROWS.slice(0, 4);

  return (
    <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-20 md:py-28">
      <div className="mx-auto max-w-5xl px-4 md:px-6">
        <Reveal>
          <div className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
            <span className="wk-label mb-3 block">Compare</span>
            <h2 className="mb-4 font-garamond text-3xl font-semibold leading-tight text-[var(--easel-text)] md:text-4xl">
              Pick the right plan for your workflow
            </h2>
            <p className="font-inter text-base leading-relaxed text-[var(--easel-text-muted)]">
              Every feature at a glance. Upgrade when you need team collaboration and brand guardrails.
            </p>
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="overflow-hidden rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg)]">
            <div className="grid grid-cols-[1fr_90px_90px_90px] border-b border-[var(--easel-border)] bg-[var(--easel-bg-raised)] md:grid-cols-[1fr_130px_130px_130px]">
              <div className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">Feature</div>
              {["Starter", "Creator", "Team"].map((name) => (
                <div key={name} className="px-3 py-3.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">
                  {name}
                </div>
              ))}
            </div>
            {rows.map((row) => (
              <div key={row.feature} className="grid grid-cols-[1fr_90px_90px_90px] items-center border-b border-[var(--easel-border)] last:border-b-0 md:grid-cols-[1fr_130px_130px_130px]">
                <div className="px-4 py-3 text-sm text-[var(--easel-text-muted)]">{row.feature}</div>
                <div className="flex justify-center px-3 py-3"><CapabilityCell value={row.starter} /></div>
                <div className="flex justify-center px-3 py-3"><CapabilityCell value={row.creator} /></div>
                <div className="flex justify-center px-3 py-3"><CapabilityCell value={row.team} /></div>
              </div>
            ))}
          </div>
        </Reveal>

        <div className="mt-6 text-center">
          <button
            onClick={() => setExpanded(!expanded)}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg)] px-4 py-2.5 font-inter text-sm text-[var(--easel-text-muted)] transition-colors hover:bg-[var(--easel-bg-raised)] hover:text-[var(--easel-text)]"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {expanded ? "Show less" : "Show all categories"}
          </button>
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/pricing"
            className="inline-flex items-center justify-center rounded-lg bg-[var(--easel-accent)] px-6 py-3 font-inter text-sm font-semibold text-[var(--easel-accent-on)] transition-colors hover:bg-[var(--easel-accent-hover)]"
          >
            View full pricing
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg)] px-6 py-3 font-inter text-sm font-medium text-[var(--easel-text)] transition-colors hover:bg-[var(--easel-bg-raised)]"
          >
            Start free trial
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)] animate-page-enter">
      <FeaturesNav />
      <FeatureHero />
      <FeatureDeepDive />
      <SupplementaryFeatures />
      <PlanCompare />
      <ComparisonSection />
      <FeaturesCTAFooter />
    </div>
  );
}
