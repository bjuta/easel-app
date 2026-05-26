import FeaturesNav from "./components/FeaturesNav";
import FeatureHero from "./components/FeatureHero";
import FeatureDeepDive from "./components/FeatureDeepDive";
import FeaturesCTAFooter from "./components/FeaturesCTAFooter";
import PlanCompare from "./components/PlanCompare";
import { Link } from "react-router-dom";
import {
  Search,
  Bell,
  Download,
  BarChart3,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";

/* ================================================================
   SCROLL REVEAL UTILITY
   ================================================================ */
function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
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
      className={`transition-all duration-700 ease-out ${className} ${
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

/* ================================================================
   SUPPLEMENTARY FEATURES
   ================================================================ */
const EXTRA_FEATURES = [
  {
    icon: <Search className="w-5 h-5" />,
    title: "Asset Library",
    description:
      "A central home for every asset your team creates. Search, filter by status or entity type, switch between grid and list views, and perform bulk actions on dozens of assets at once.",
  },
  {
    icon: <Bell className="w-5 h-5" />,
    title: "Real-time Notifications",
    description:
      "Stay in the loop without leaving the studio. Toast notifications slide in when approvals come in, comments are posted, or campaign activity happens.",
  },
  {
    icon: <Download className="w-5 h-5" />,
    title: "Export System",
    description:
      "Download every composition at the exact resolution each platform demands. No reformatting, no second-guessing — just clean, brand-consistent files ready to publish.",
  },
  {
    icon: <BarChart3 className="w-5 h-5" />,
    title: "Asset Analytics",
    description:
      "Track what your team creates, how fast you ship, and which compositions perform best. Dashboard stats give you instant visibility into drafts, approvals, and exports.",
  },
];

function SupplementaryFeatures() {
  return (
    <section className="bg-wk-paper dark:bg-[#2a1810] py-20 md:py-28">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
            <span className="wk-label mb-3 block">More capabilities</span>
            <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
              The full toolkit
            </h2>
            <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
              Four more features that keep your team organized, informed, and
              shipping faster.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {EXTRA_FEATURES.map((f, idx) => (
            <Reveal key={f.title} delay={idx * 80}>
              <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 hover:border-[#c45d3a]/15 hover:bg-white/80 dark:hover:bg-white/[0.03] transition-all duration-300 group h-full">
                <div className="w-10 h-10 rounded-xl bg-[#c45d3a]/8 border border-[#c45d3a]/10 flex items-center justify-center mb-4 text-[#c45d3a] group-hover:bg-[#c45d3a]/12 transition-colors">
                  {f.icon}
                </div>
                <h3 className="font-garamond text-lg font-semibold text-wk-ink dark:text-white mb-2">
                  {f.title}
                </h3>
                <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 leading-relaxed font-inter">
                  {f.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   INTERACTIVE COMPARISON TABLE
   ================================================================ */
function ComparisonSection() {
  const [expanded, setExpanded] = useState(false);

  const categories = [
    {
      name: "Content Creation",
      rows: [
        { feature: "AI Copy Generation", starter: true, creator: true, team: true },
        { feature: "AI Strategy Panel", starter: false, creator: true, team: true },
        { feature: "Smart Image Crops", starter: false, creator: true, team: true },
        { feature: "All Compositions", starter: false, creator: true, team: true },
        { feature: "Version History", starter: false, creator: true, team: true },
        { feature: "Export Watermark", starter: true, creator: false, team: false },
      ],
    },
    {
      name: "Collaboration",
      rows: [
        { feature: "Brand Configurations", starter: false, creator: true, team: true },
        { feature: "Team Approvals", starter: false, creator: false, team: true },
        { feature: "Real-time Notifications", starter: false, creator: false, team: true },
        { feature: "Campaign Packs", starter: false, creator: true, team: true },
      ],
    },
    {
      name: "Support & Limits",
      rows: [
        { feature: "Assets per month", starter: "5", creator: "Unlimited", team: "Unlimited" },
        { feature: "Team members", starter: "1", creator: "1", team: "Up to 5" },
        { feature: "Support level", starter: "Community", creator: "Priority", team: "Dedicated" },
      ],
    },
  ];

  const visibleCategories = expanded ? categories : categories.slice(0, 2);

  return (
    <section className="bg-wk-paper-warm dark:bg-[#1e1814] py-20 md:py-28 border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-5xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
            <span className="wk-label mb-3 block">Compare</span>
            <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-white leading-tight mb-4">
              Pick the right plan for your workflow
            </h2>
            <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
              Every feature at a glance. Upgrade when you need team
              collaboration and brand guardrails.
            </p>
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl overflow-hidden">
            {/* Table header */}
            <div className="grid grid-cols-[1fr_100px_100px_100px] md:grid-cols-[1fr_130px_130px_130px] border-b border-wk-line/60 dark:border-white/5 bg-white dark:bg-white/[0.02]">
              <div className="px-4 py-3.5 text-[11px] font-inter font-semibold text-wk-meta-grey/50 dark:text-white/20 uppercase tracking-wider">
                Feature
              </div>
              {["Starter", "Creator", "Team"].map((name, i) => (
                <div
                  key={name}
                  className={`px-3 py-3.5 text-center text-[11px] font-inter font-semibold uppercase tracking-wider ${
                    i === 1 ? "text-[#c45d3a]" : "text-wk-meta-grey/50 dark:text-white/20"
                  }`}
                >
                  {name}
                </div>
              ))}
            </div>

            {/* Categories */}
            {visibleCategories.map((cat) => (
              <div key={cat.name}>
                <div className="px-4 py-2 bg-white/50 dark:bg-white/[0.01] border-t border-wk-line/40 dark:border-white/3">
                  <span className="text-[10px] font-inter font-bold text-wk-meta-grey/40 dark:text-white/15 uppercase tracking-wider">
                    {cat.name}
                  </span>
                </div>
                {cat.rows.map((row, idx) => (
                  <div
                    key={row.feature}
                    className={`grid grid-cols-[1fr_100px_100px_100px] md:grid-cols-[1fr_130px_130px_130px] items-center ${
                      idx % 2 === 1 ? "bg-white/50 dark:bg-white/[0.01]" : ""
                    }`}
                  >
                    <div className="px-4 py-3 text-sm font-inter text-wk-meta-grey/70 dark:text-white/40 border-r border-wk-line/40 dark:border-white/3">
                      {row.feature}
                    </div>
                    {[row.starter, row.creator, row.team].map((val, i) => (
                      <div
                        key={i}
                        className="px-3 py-3 flex items-center justify-center"
                      >
                        {typeof val === "boolean" ? (
                          val ? (
                            <CheckCircle2 className="w-4 h-4 text-[#c45d3a]" />
                          ) : (
                            <X className="w-4 h-4 text-wk-line/70 dark:text-white/8" />
                          )
                        ) : (
                          <span
                            className={`text-sm font-inter ${
                              i === 1
                                ? "text-wk-ink/70 dark:text-white/60 font-medium"
                                : "text-wk-meta-grey/60 dark:text-white/25"
                            }`}
                          >
                            {val}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Reveal>

        <div className="mt-6 text-center">
          <button
            onClick={() => setExpanded(!expanded)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/[0.03] border border-wk-line/60 dark:border-white/5 rounded-lg text-sm font-inter text-wk-meta-grey/70 dark:text-white/30 hover:text-wk-ink/80 dark:hover:text-white/60 hover:bg-white/80 dark:hover:bg-white/[0.06] transition-all"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-4 h-4" />
                Show less
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                Show all categories
              </>
            )}
          </button>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/pricing"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            View full pricing
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-white/[0.05] border border-wk-line/70 dark:border-white/8 text-wk-ink dark:text-white rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
          >
            Start free trial
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   PAGE
   ================================================================ */
export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-wk-paper dark:bg-[#2a1810] font-inter animate-page-enter">
      <FeaturesNav />
      <FeatureHero />
      <FeatureDeepDive />
      <SupplementaryFeatures />
      <PlanCompare />
      <FeaturesCTAFooter />
    </div>
  );
}