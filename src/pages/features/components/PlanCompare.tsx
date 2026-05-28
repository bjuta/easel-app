import { CheckCircle2, X, ArrowRight, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";

/* ================================================================
   PLAN COMPARE — Fully redesigned, mobile-first
   ================================================================ */

const PLANS = [
  {
    name: "Starter",
    price: "Free",
    period: "forever",
    description: "For solo creators exploring the platform.",
    color: "text-wk-meta-grey/70 dark:text-white/40",
    accentBg: "",
    badge: "",
    cta: "Get started free",
    ctaStyle: "bg-white dark:bg-white/[0.05] border border-wk-line dark:border-white/10 text-wk-ink dark:text-white hover:bg-wk-soft-grey dark:hover:bg-white/[0.08]",
  },
  {
    name: "Creator",
    price: "$19",
    period: "/month",
    description: "Unlimited assets, full AI, and all formats.",
    color: "text-[#c45d3a]",
    accentBg: "ring-2 ring-[#c45d3a]/30 bg-[#c45d3a]/[0.02]",
    badge: "Most popular",
    cta: "Start 14-day trial",
    ctaStyle: "bg-[#c45d3a] text-[#2a1810] hover:opacity-90",
  },
  {
    name: "Team",
    price: "$39",
    period: "/month",
    description: "5 seats, approvals, and shared library.",
    color: "text-wk-meta-grey/70 dark:text-white/40",
    accentBg: "",
    badge: "",
    cta: "Start 14-day trial",
    ctaStyle: "bg-white dark:bg-white/[0.05] border border-wk-line dark:border-white/10 text-wk-ink dark:text-white hover:bg-wk-soft-grey dark:hover:bg-white/[0.08]",
  },
];

type CellValue = boolean | string;

interface FeatureRow {
  label: string;
  starter: CellValue;
  creator: CellValue;
  team: CellValue;
  emphasis?: boolean;
}

interface FeatureGroup {
  group: string;
  rows: FeatureRow[];
}

const FEATURE_GROUPS: FeatureGroup[] = [
  {
    group: "Content Creation",
    rows: [
      { label: "Assets per month", starter: "5", creator: "Unlimited", team: "Unlimited", emphasis: true },
      { label: "All compositions (Feed, Story, Portrait, Print)", starter: false, creator: true, team: true },
      { label: "AI Copy Generation", starter: false, creator: true, team: true },
      { label: "AI Strategy Panel", starter: false, creator: true, team: true },
      { label: "Smart Image Crops", starter: false, creator: true, team: true },
      { label: "Version History & Compare", starter: false, creator: true, team: true },
      { label: "Export without watermark", starter: false, creator: true, team: true },
    ],
  },
  {
    group: "Brand & Campaigns",
    rows: [
      { label: "Brand Configurations", starter: false, creator: true, team: true },
      { label: "Campaign Packs", starter: false, creator: true, team: true },
      { label: "Custom AI API keys", starter: false, creator: false, team: true },
    ],
  },
  {
    group: "Team & Collaboration",
    rows: [
      { label: "Team members", starter: "1", creator: "1", team: "Up to 5", emphasis: true },
      { label: "Team Approvals", starter: false, creator: false, team: true },
      { label: "Shared Asset Library", starter: false, creator: false, team: true },
      { label: "Real-time Notifications", starter: false, creator: false, team: true },
    ],
  },
  {
    group: "Support",
    rows: [
      { label: "Support level", starter: "Community", creator: "Priority", team: "Dedicated", emphasis: true },
    ],
  },
];

function CellValue({ val, planIdx }: { val: CellValue; planIdx: number }) {
  if (typeof val === "boolean") {
    return val ? (
      <CheckCircle2 className="w-4 h-4 text-[#c45d3a] mx-auto" />
    ) : (
      <X className="w-3.5 h-3.5 text-wk-line/60 dark:text-white/10 mx-auto" />
    );
  }
  return (
    <span
      className={`text-[13px] font-inter font-medium ${
        planIdx === 1
          ? "text-[#c45d3a]"
          : "text-wk-meta-grey/80 dark:text-white/50"
      }`}
    >
      {val}
    </span>
  );
}

/* ── MOBILE: tab per plan ── */
function MobileCompare() {
  const [activePlan, setActivePlan] = useState(1);
  const plan = PLANS[activePlan];

  return (
    <div className="md:hidden">
      {/* Plan tabs */}
      <div className="flex gap-1.5 mb-4 bg-wk-paper dark:bg-white/[0.03] border border-wk-line/60 dark:border-white/8 rounded-xl p-1">
        {PLANS.map((p, i) => (
          <button
            key={p.name}
            onClick={() => setActivePlan(i)}
            className={`flex-1 py-2 px-2 rounded-lg text-xs font-inter font-medium transition-all whitespace-nowrap ${
              activePlan === i
                ? i === 1
                  ? "bg-[#c45d3a] text-[#2a1810]"
                  : "bg-wk-ink dark:bg-white text-white dark:text-[#2a1810]"
                : "text-wk-meta-grey/60 dark:text-white/30 hover:text-wk-ink dark:hover:text-white"
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Active plan header */}
      <div
        className={`rounded-xl border p-4 mb-4 ${
          activePlan === 1
            ? "border-[#c45d3a]/25 bg-[#c45d3a]/[0.03]"
            : "border-wk-line/60 dark:border-white/8 bg-white dark:bg-white/[0.02]"
        }`}
      >
        <div className="flex items-start justify-between mb-2">
          <div>
            <h3 className="font-garamond text-lg font-semibold text-wk-ink dark:text-white">
              {plan.name}
            </h3>
            <p className="text-xs text-wk-meta-grey/60 dark:text-white/30 font-inter mt-0.5">
              {plan.description}
            </p>
          </div>
          <div className="text-right">
            <span className="font-garamond text-2xl font-semibold text-wk-ink dark:text-white">
              {plan.price}
            </span>
            <span className="text-xs text-wk-meta-grey/50 dark:text-white/25 font-inter ml-0.5">
              {plan.period}
            </span>
          </div>
        </div>
        <Link
          to="/auth"
          className={`mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-inter font-semibold transition-all whitespace-nowrap ${plan.ctaStyle}`}
        >
          {plan.cta}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Feature list for active plan */}
      <div className="space-y-3">
        {FEATURE_GROUPS.map((group) => (
          <div key={group.group} className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/6 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-wk-paper-warm/60 dark:bg-white/[0.03] border-b border-wk-line/40 dark:border-white/5">
              <span className="text-[10px] font-inter font-bold text-wk-meta-grey/50 dark:text-white/25 uppercase tracking-widest">
                {group.group}
              </span>
            </div>
            <div className="divide-y divide-wk-line/30 dark:divide-white/4">
              {group.rows.map((row) => {
                const val = activePlan === 0 ? row.starter : activePlan === 1 ? row.creator : row.team;
                return (
                  <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="text-sm font-inter text-wk-meta-grey/70 dark:text-white/50">
                      {row.label}
                    </span>
                    <div className="shrink-0">
                      <CellValue val={val} planIdx={activePlan} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── DESKTOP: sticky header + grouped rows ── */
function DesktopCompare() {
  return (
    <div className="hidden md:block">
      <div className="rounded-2xl border border-wk-line/60 dark:border-white/8 overflow-hidden bg-white dark:bg-white/[0.02]">
        {/* Header row — plan names + prices */}
        <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr] bg-wk-paper-warm/60 dark:bg-[#1D1D2C] border-b border-wk-line/60 dark:border-white/8">
          <div className="px-6 py-5" />
          {PLANS.map((p, i) => (
            <div
              key={p.name}
              className={`px-4 py-5 text-center ${i === 1 ? "bg-[#c45d3a]/[0.04] border-l border-r border-[#c45d3a]/15 relative" : ""}`}
            >
              {p.badge && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-1 bg-[#c45d3a] text-[#2a1810] text-[10px] font-inter font-semibold rounded-full whitespace-nowrap">
                  <Star className="w-2.5 h-2.5" />
                  {p.badge}
                </span>
              )}
              <p className={`text-sm font-inter font-semibold mb-1 ${p.color}`}>
                {p.name}
              </p>
              <div className="flex items-baseline justify-center gap-0.5 mb-1">
                <span className="font-garamond text-2xl font-semibold text-wk-ink dark:text-white">
                  {p.price}
                </span>
                <span className="text-xs text-wk-meta-grey/50 dark:text-white/25 font-inter">
                  {p.period}
                </span>
              </div>
              <p className="text-[11px] text-wk-meta-grey/50 dark:text-white/25 font-inter leading-snug mb-3 px-1">
                {p.description}
              </p>
              <Link
                to="/auth"
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-inter font-semibold transition-all whitespace-nowrap w-full ${p.ctaStyle}`}
              >
                {p.cta}
              </Link>
            </div>
          ))}
        </div>

        {/* Feature groups */}
        {FEATURE_GROUPS.map((group, gi) => (
          <div key={group.group}>
            {/* Group header */}
            <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr] border-t border-wk-line/50 dark:border-white/6 bg-wk-paper-warm/40 dark:bg-white/[0.02]">
              <div className="px-6 py-2.5 col-span-1">
                <span className="text-[10px] font-inter font-bold text-wk-meta-grey/50 dark:text-white/20 uppercase tracking-widest">
                  {group.group}
                </span>
              </div>
              <div className="bg-[#c45d3a]/[0.03] border-l border-r border-[#c45d3a]/10" />
              <div />
            </div>

            {/* Rows */}
            {group.rows.map((row, ri) => (
              <div
                key={row.label}
                className={`grid grid-cols-[1.8fr_1fr_1fr_1fr] items-center border-t border-wk-line/30 dark:border-white/4 ${
                  ri % 2 === 0 ? "" : "bg-wk-paper/40 dark:bg-white/[0.01]"
                } hover:bg-wk-paper-warm/40 dark:hover:bg-white/[0.03] transition-colors`}
              >
                <div className="px-6 py-3.5">
                  <span className={`text-sm font-inter ${row.emphasis ? "font-medium text-wk-ink/80 dark:text-white/70" : "text-wk-meta-grey/70 dark:text-white/40"}`}>
                    {row.label}
                  </span>
                </div>
                {[row.starter, row.creator, row.team].map((val, pi) => (
                  <div
                    key={pi}
                    className={`px-4 py-3.5 flex items-center justify-center ${
                      pi === 1 ? "bg-[#c45d3a]/[0.03] border-l border-r border-[#c45d3a]/10" : ""
                    }`}
                  >
                    <CellValue val={val} planIdx={pi} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}

        {/* Footer row */}
        <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr] border-t border-wk-line/60 dark:border-white/8 bg-wk-paper-warm/40 dark:bg-[#1D1D2C]">
          <div className="px-6 py-5" />
          {PLANS.map((p, i) => (
            <div
              key={p.name}
              className={`px-4 py-5 flex items-center justify-center ${i === 1 ? "bg-[#c45d3a]/[0.04] border-l border-r border-[#c45d3a]/15" : ""}`}
            >
              <Link
                to="/auth"
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-inter font-semibold transition-all whitespace-nowrap w-full ${p.ctaStyle}`}
              >
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PlanCompare() {
  return (
    <section className="bg-wk-paper-warm dark:bg-[#1D1D2C] py-20 md:py-28 border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-5xl mx-auto px-4 md:px-6">
        {/* Section header */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <span className="wk-label mb-3 block">Compare plans</span>
          <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
            Pick the right plan for your workflow
          </h2>
          <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
            Every feature, side by side. Upgrade or downgrade anytime — no long-term commitment.
          </p>
        </div>

        <MobileCompare />
        <DesktopCompare />

        <div className="mt-8 text-center">
          <p className="text-sm text-wk-meta-grey/50 dark:text-white/25 font-inter">
            All paid plans include a 14-day free trial.{" "}
            <Link to="/pricing" className="text-[#c45d3a] hover:opacity-80 transition-opacity font-medium">
              View detailed pricing →
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}