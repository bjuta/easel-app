import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { Check, X, Star, Zap, ArrowRight, HelpCircle, ChevronDown, Menu, Sun, Moon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from "@/lib/supabase";
import ScrollReveal from "@/components/feature/ScrollReveal";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";

/* ================================================================
   PRICING PAGE — Dark premium with interactive ROI calculator
   ================================================================ */

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? (
        <Sun className="w-4 h-4 text-white/50 hover:text-white transition-colors" />
      ) : (
        <Moon className="w-4 h-4 text-wk-meta-grey hover:text-wk-ink transition-colors" />
      )}
    </button>
  );
}

/* ────────────────────────────────────────────────────────────────
   TYPES
   ──────────────────────────────────────────────────────────────── */
type CellValue = boolean | string;

interface CompareRow {
  feature: string;
  s: CellValue;
  c: CellValue;
  t: CellValue;
  emphasis?: boolean;
}

interface CompareGroup {
  name: string;
  rows: CompareRow[];
}

const COMPARE_GROUPS: CompareGroup[] = [
  {
    name: "Content Creation",
    rows: [
      { feature: "Assets per month", s: "5", c: "Unlimited", t: "Unlimited", emphasis: true },
      { feature: "All compositions", s: false, c: true, t: true },
      { feature: "AI Copy Generation", s: false, c: true, t: true },
      { feature: "AI Strategy Panel", s: false, c: true, t: true },
      { feature: "Smart Image Crops", s: false, c: true, t: true },
      { feature: "Version History & Compare", s: false, c: true, t: true },
      { feature: "Export without watermark", s: false, c: true, t: true },
    ],
  },
  {
    name: "Brand & Campaigns",
    rows: [
      { feature: "Brand Configurations", s: false, c: true, t: true },
      { feature: "Campaign Packs", s: false, c: true, t: true },
      { feature: "Custom AI API keys", s: false, c: false, t: true },
    ],
  },
  {
    name: "Team & Collaboration",
    rows: [
      { feature: "Team members", s: "1", c: "1", t: "Up to 5", emphasis: true },
      { feature: "Team Approvals", s: false, c: false, t: true },
      { feature: "Shared Asset Library", s: false, c: false, t: true },
      { feature: "Real-time Notifications", s: false, c: false, t: true },
    ],
  },
  {
    name: "Support",
    rows: [
      { feature: "Support level", s: "Community", c: "Priority", t: "Dedicated", emphasis: true },
    ],
  },
];

function CompareCell({ val, highlight }: { val: CellValue; highlight?: boolean }) {
  if (typeof val === "boolean") {
    return val ? (
      <Check className="w-4 h-4 text-[#c45d3a] mx-auto" />
    ) : (
      <X className="w-3.5 h-3.5 text-wk-line/50 dark:text-white/10 mx-auto" />
    );
  }
  return (
    <span className={`text-sm font-inter font-medium ${highlight ? "text-[#c45d3a]" : "text-wk-meta-grey/80 dark:text-white/50"}`}>
      {val}
    </span>
  );
}

/* Mobile tab comparison */
function MobileCompareTable({ billing, tiers }: { billing: "monthly" | "annual"; tiers: typeof PRICING_TIERS }) {
  const [activePlan, setActivePlan] = useState(0);
  const [user, setUser] = useState<unknown>(null);
  const paidTiers = tiers.slice(1);
  const plan = paidTiers[activePlan];
  const colKeys: Array<"c" | "t"> = ["c", "t"];
  const colKey = colKeys[activePlan];

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });
  }, []);

  function planCheckoutUrl(tierIdx: number) {
    const tierMap = ["starter", "creator", "team"];
    const tier = tierMap[tierIdx + 1];
    return user ? `/studio/checkout?plan=${tier}&billing=${billing}` : `/auth?redirect=/studio/checkout?plan=${tier}&billing=${billing}`;
  }

  return (
    <div className="md:hidden">
      <div className="flex gap-1 mb-6 bg-wk-paper dark:bg-white/[0.03] border border-wk-line/40 dark:border-white/6 rounded-xl p-1">
        {paidTiers.map((t, i) => (
          <button
            key={t.name}
            onClick={() => setActivePlan(i)}
            className={`flex-1 py-2.5 rounded-lg text-xs font-inter font-semibold transition-all whitespace-nowrap ${
              activePlan === i
                ? t.highlight
                  ? "bg-[#c45d3a] text-[#2a1810]"
                  : "bg-wk-ink dark:bg-white text-white dark:text-[#2a1810]"
                : "text-wk-meta-grey/60 dark:text-white/30"
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>

      <div className={`rounded-2xl border p-6 mb-8 ${plan.highlight ? "border-[#c45d3a]/20 bg-gradient-to-b from-[#c45d3a]/[0.04] to-transparent" : "border-wk-line/40 dark:border-white/6 bg-white/40 dark:bg-white/[0.02]"}`}>
        <div className="flex items-start justify-between mb-5">
          <div>
            <h3 className="font-garamond text-xl font-semibold text-wk-ink dark:text-white">{plan.name}</h3>
            <p className="text-xs text-wk-meta-grey/60 dark:text-white/30 font-inter mt-1">{plan.description}</p>
          </div>
          <div className="text-right">
            <span className="font-garamond text-2xl font-semibold text-wk-ink dark:text-white">{plan.price}</span>
            {plan.period && <span className="text-xs text-wk-meta-grey/50 dark:text-white/25 font-inter ml-0.5">{plan.period}</span>}
          </div>
        </div>
        <Link to={planCheckoutUrl(activePlan)} className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-inter font-semibold transition-all whitespace-nowrap ${plan.highlight ? "bg-[#c45d3a] text-[#2a1810] hover:opacity-90" : "bg-white dark:bg-white/[0.04] border border-wk-line/40 dark:border-white/8 text-wk-ink dark:text-white"}`}>
          {plan.cta}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="space-y-4">
        {COMPARE_GROUPS.map((group) => (
          <div key={group.name} className="rounded-2xl border border-wk-line/30 dark:border-white/5 bg-white/40 dark:bg-white/[0.02] overflow-hidden">
            <div className="px-5 py-3 bg-wk-paper/60 dark:bg-white/[0.03] border-b border-wk-line/20 dark:border-white/4">
              <span className="text-[10px] font-inter font-bold text-wk-meta-grey/40 dark:text-white/20 uppercase tracking-widest">{group.name}</span>
            </div>
            <div>
              {group.rows.map((row) => {
                const val = row[colKey];
                return (
                  <div key={row.feature} className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-wk-line/10 dark:border-white/2 last:border-0">
                    <span className={`text-sm font-inter ${row.emphasis ? "font-medium text-wk-ink/80 dark:text-white/70" : "text-wk-meta-grey/60 dark:text-white/40"}`}>
                      {row.feature}
                    </span>
                    <div className="shrink-0">
                      {typeof val === "boolean" ? (
                        val ? <Check className="w-4 h-4 text-[#c45d3a]" /> : <span className="block w-4 h-4 rounded-full border border-wk-line/30 dark:border-white/10" />
                      ) : (
                        <span className="text-sm font-inter font-medium text-[#c45d3a]">{val}</span>
                      )}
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

function DesktopCompareTable({ billing, tiers }: { billing: "monthly" | "annual"; tiers: typeof PRICING_TIERS }) {
  const [user, setUser] = useState<unknown>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });
  }, []);

  function planCheckoutUrl(tierIdx: number) {
    const tierMap = ["starter", "creator", "team"];
    const tier = tierMap[tierIdx];
    if (!tier || tier === "starter") return "/auth";
    return user ? `/studio/checkout?plan=${tier}&billing=${billing}` : `/auth?redirect=/studio/checkout?plan=${tier}&billing=${billing}`;
  }

  const paidTiers = tiers.slice(1);

  return (
    <div className="hidden md:block">
      {/* Plan highlight cards */}
      <div className="grid grid-cols-2 gap-6 mb-14">
        {paidTiers.map((tier, i) => {
          const actualIdx = i + 1;
          return (
            <ScrollReveal key={tier.name} delay={i * 100}>
              <div
                className={`relative rounded-2xl border p-8 h-full flex flex-col ${
                  tier.highlight
                    ? "border-[#c45d3a]/20 bg-gradient-to-b from-[#c45d3a]/[0.04] to-transparent"
                    : "border-wk-line/40 dark:border-white/6 bg-white/40 dark:bg-white/[0.02]"
                }`}
              >
                {tier.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#c45d3a] text-[#2a1810] text-[11px] font-inter font-semibold rounded-full whitespace-nowrap">
                      <Star className="w-3 h-3" />
                      Most popular
                    </span>
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="font-garamond text-2xl font-semibold text-wk-ink dark:text-white mb-2">{tier.name}</h3>
                  <p className="text-sm text-wk-meta-grey/60 dark:text-white/30 font-inter leading-relaxed">{tier.description}</p>
                </div>
                <div className="flex items-baseline gap-1 mb-7">
                  <span className="font-garamond text-4xl font-semibold text-wk-ink dark:text-white">{tier.price}</span>
                  {tier.period && <span className="text-sm text-wk-meta-grey/50 dark:text-white/25 font-inter">{tier.period}</span>}
                </div>
                <Link
                  to={planCheckoutUrl(actualIdx)}
                  className={`mt-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-inter font-semibold transition-all whitespace-nowrap ${
                    tier.highlight
                      ? "bg-[#c45d3a] text-[#2a1810] hover:opacity-90"
                      : "bg-white dark:bg-white/[0.04] border border-wk-line/40 dark:border-white/8 text-wk-ink dark:text-white hover:bg-wk-soft-grey dark:hover:bg-white/[0.06]"
                  }`}
                >
                  {tier.cta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </ScrollReveal>
          );
        })}
      </div>

      {/* Feature comparison — elegant list cards, no spreadsheet vibes */}
      <div className="space-y-10">
        {COMPARE_GROUPS.map((group, gi) => (
          <ScrollReveal key={group.name} delay={gi * 80}>
            <div>
              <div className="flex items-center gap-4 mb-5">
                <h3 className="font-garamond text-xl font-semibold text-wk-ink dark:text-white whitespace-nowrap">{group.name}</h3>
                <div className="flex-1 h-px bg-gradient-to-r from-wk-line/40 to-transparent dark:from-white/10 dark:to-transparent" />
                <div className="flex items-center gap-10">
                  <span className="text-[10px] font-inter font-semibold text-wk-meta-grey/30 dark:text-white/15 uppercase tracking-widest w-16 text-center">Creator</span>
                  <span className="text-[10px] font-inter font-semibold text-wk-meta-grey/30 dark:text-white/15 uppercase tracking-widest w-16 text-center">Team</span>
                </div>
              </div>
              <div className="rounded-2xl border border-wk-line/30 dark:border-white/5 bg-white/40 dark:bg-white/[0.02] overflow-hidden">
                {group.rows.map((row, ri) => (
                  <div
                    key={row.feature}
                    className={`flex items-center px-6 py-4 transition-colors hover:bg-wk-paper/50 dark:hover:bg-white/[0.02] ${
                      ri < group.rows.length - 1 ? "border-b border-wk-line/15 dark:border-white/3" : ""
                    } ${ri % 2 === 0 ? "" : "bg-wk-paper/30 dark:bg-white/[0.01]"}`}
                  >
                    <span className={`flex-1 text-sm font-inter ${row.emphasis ? "font-medium text-wk-ink/80 dark:text-white/70" : "text-wk-meta-grey/70 dark:text-white/40"}`}>
                      {row.feature}
                    </span>
                    <div className="flex items-center gap-10">
                      <div className="w-16 flex justify-center">
                        {typeof row.c === "boolean" ? (
                          row.c ? (
                            <Check className="w-4 h-4 text-[#c45d3a]" />
                          ) : (
                            <span className="block w-4 h-4 rounded-full border border-wk-line/30 dark:border-white/10" />
                          )
                        ) : (
                          <span className="text-sm font-inter font-medium text-[#c45d3a]">{row.c}</span>
                        )}
                      </div>
                      <div className="w-16 flex justify-center">
                        {typeof row.t === "boolean" ? (
                          row.t ? (
                            <Check className="w-4 h-4 text-[#c45d3a]" />
                          ) : (
                            <span className="block w-4 h-4 rounded-full border border-wk-line/30 dark:border-white/10" />
                          )
                        ) : (
                          <span className="text-sm font-inter font-medium text-wk-ink/70 dark:text-white/50">{row.t}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* Bottom CTAs */}
      <div className="grid grid-cols-2 gap-6 mt-12">
        {paidTiers.map((tier, i) => {
          const actualIdx = i + 1;
          return (
            <Link
              key={tier.name}
              to={planCheckoutUrl(actualIdx)}
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-inter font-semibold transition-all whitespace-nowrap ${
                tier.highlight
                  ? "bg-[#c45d3a] text-[#2a1810] hover:opacity-90"
                  : "bg-white dark:bg-white/[0.04] border border-wk-line/40 dark:border-white/8 text-wk-ink dark:text-white hover:bg-wk-soft-grey dark:hover:bg-white/[0.06]"
              }`}
            >
              {tier.cta}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const PRICING_TIERS = [
  {
    name: "Starter",
    price: "Free",
    period: "",
    description: "For solo creators exploring the platform.",
    features: [
      "5 assets per month",
      "Basic compositions (Feed, Story)",
      "Watermark on exports",
      "Community support",
    ],
    unavailable: [
      "AI copy generation",
      "Brand configurations",
      "Team approvals",
      "Campaign packs",
    ],
    cta: "Get started free",
    highlight: false,
    popular: false,
  },
  {
    name: "Creator",
    price: "",
    period: "",
    description: "Unlimited assets, full AI, all formats. Built for individual creators who ship daily.",
    features: [
      "Unlimited assets",
      "All compositions (Feed, Story, Portrait, Print)",
      "AI copy generation",
      "AI Strategy Panel",
      "Brand configurations",
      "Version history & compare",
      "Export PNG, JPEG, PDF — no watermark",
      "Priority support",
    ],
    unavailable: ["Team approvals", "Campaign packs", "Shared library"],
    cta: "Start 14-day free trial",
    highlight: true,
    popular: true,
  },
  {
    name: "Team",
    price: "",
    period: "",
    description: "5 team members, shared library, approval workflows, and dedicated support.",
    features: [
      "Everything in Creator",
      "Up to 5 team members",
      "Team approval workflows",
      "Shared asset library",
      "Campaign packs",
      "Real-time notifications",
      "Dedicated support",
      "Custom AI API keys",
    ],
    unavailable: [],
    cta: "Start 14-day free trial",
    highlight: false,
    popular: false,
  },
];

export default function PricingPage() {
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const [assetsPerWeek, setAssetsPerWeek] = useState(8);
  const [hourlyRate, setHourlyRate] = useState(45);
  const [user, setUser] = useState<unknown>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });
  }, []);

  function planCheckoutUrl(tierName: string) {
    const tier = tierName.toLowerCase();
    if (tier === "starter") return "/auth";
    return user ? `/studio/checkout?plan=${tier}&billing=${billing}` : `/auth?redirect=/studio/checkout?plan=${tier}&billing=${billing}`;
  }

  const monthlyHours = assetsPerWeek * 0.75 * 4;
  const monthlyCost = monthlyHours * hourlyRate;
  const annualCost = monthlyCost * 12;

  const creatorMonthly = 14.99;
  const creatorAnnual = 11.99;
  const teamMonthly = 49.99;
  const teamAnnual = 39.99;

  const planCost = billing === "annual" ? creatorAnnual * 12 : creatorMonthly * 12;
  const savings = annualCost - planCost;

  const tiers = PRICING_TIERS.map((t) => {
    if (t.name === "Creator") {
      return {
        ...t,
        price: billing === "annual" ? `$${creatorAnnual}` : `$${creatorMonthly}`,
        period: "/mo",
      };
    }
    if (t.name === "Team") {
      return {
        ...t,
        price: billing === "annual" ? `$${teamAnnual}` : `$${teamMonthly}`,
        period: "/mo",
      };
    }
    return t;
  });

  const faqs = [
    {
      q: "Can I switch between monthly and annual billing?",
      a: "Yes. You can switch at any time from your billing settings. When switching to annual, you save around 20% on your subscription.",
    },
    {
      q: "What happens when I hit the Starter plan limit?",
      a: "You'll be prompted to upgrade. Your existing assets remain accessible, but new exports will have a watermark until you upgrade.",
    },
    {
      q: "Do I need a credit card for the free trial?",
      a: "No. The 14-day trial is completely free and does not require a credit card. Upgrade only when you're ready.",
    },
    {
      q: "Can I use my own OpenAI or Anthropic API keys?",
      a: "Yes. Team plans can add custom API keys in brand settings. Your keys are encrypted and never leave your workspace.",
    },
    {
      q: "What export formats and resolutions are supported?",
      a: "PNG, JPEG, and PDF at platform-native resolutions. Feed (1080×1080), Story (1080×1920), Portrait (1080×1350), and Print A4 (2480×3508).",
    },
  ];

  return (
    <>
      <SiteMeta pageTitle="Pricing" pageDescription="Simple pricing for the Easel content studio. Start free, upgrade when you're ready. 14-day free trial on all paid plans." />
    <div className="min-h-screen bg-wk-paper dark:bg-[#1D1D2C] font-inter animate-page-enter">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 dark:bg-[#1D1D2C]/90 backdrop-blur-xl border-b border-wk-line dark:border-white/5">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-16 md:h-20">
            <SiteLogo dark />
            <div className="hidden md:flex items-center gap-8">
              <Link to="/features" className="text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors">Features</Link>
              <Link to="/about" className="text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors">About</Link>
              <Link to="/blog" className="text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors">Blog</Link>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <ThemeToggle />
              <Link to="/auth?mode=login" className="text-sm font-inter font-medium text-wk-ink/70 dark:text-white/60 hover:text-wk-ink dark:hover:text-white transition-colors">Sign in</Link>
              <Link to="/auth" className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap">
                Start free trial <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <button className="md:hidden w-9 h-9 flex items-center justify-center text-wk-ink dark:text-white">
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 md:pt-40 pb-12 md:pb-20 bg-wk-paper dark:bg-[#1D1D2C]">
        <div className="max-w-4xl mx-auto px-4 md:px-6 text-center">
          <ScrollReveal>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#c45d3a]/8 border border-[#c45d3a]/15 mb-6">
              <Zap className="w-3.5 h-3.5 text-[#c45d3a]" />
              <span className="text-xs font-inter font-medium text-[#c45d3a]/80">14-day free trial on all paid plans</span>
            </div>
            <h1 className="font-garamond text-4xl md:text-5xl lg:text-[64px] font-semibold text-wk-ink dark:text-white leading-[1.05] tracking-tight mb-6">
              Simple pricing.<br />
              <span className="text-[#c45d3a]">Serious value.</span>
            </h1>
            <p className="text-base md:text-lg text-wk-meta-grey/80 dark:text-white/35 leading-relaxed max-w-xl mx-auto mb-10 font-inter">
              Start free, upgrade when you're ready. Every paid plan includes a 14-day trial — no credit card required. If you're spending more time managing tools than making things, Easel pays for itself in the first week.
            </p>

            {/* Billing toggle */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-wk-white/60 dark:bg-white/[0.03] border border-wk-line dark:border-white/5 mb-12">
              <button
                onClick={() => setBilling("monthly")}
                className={`px-4 py-2 rounded-lg text-sm font-inter font-medium transition-all whitespace-nowrap ${billing === "monthly" ? "bg-[#c45d3a] text-[#2a1810]" : "text-wk-meta-grey/70 dark:text-white/40 hover:text-wk-ink dark:hover:text-white"}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBilling("annual")}
                className={`px-4 py-2 rounded-lg text-sm font-inter font-medium transition-all whitespace-nowrap ${billing === "annual" ? "bg-[#c45d3a] text-[#2a1810]" : "text-wk-meta-grey/70 dark:text-white/40 hover:text-wk-ink dark:hover:text-white"}`}
              >
                Annual <span className="text-[11px] opacity-70">(save ~20%)</span>
              </button>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ROI Calculator */}
      <section className="bg-wk-paper-warm dark:bg-[#1D1D2C] border-y border-wk-line/60 dark:border-white/5 py-12 md:py-16">
        <div className="max-w-5xl mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <ScrollReveal delay={100}>
              <div>
                <span className="wk-label mb-3 block">ROI Calculator</span>
                <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
                  See how much you will save
                </h2>
                <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter mb-6">
                  Adjust the sliders to match your current workflow. Most creators spend 45 minutes per asset when doing everything manually.
                </p>
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-inter text-wk-ink/70 dark:text-white/60">Assets per week</span>
                      <span className="text-sm font-inter font-medium text-[#c45d3a]">{assetsPerWeek}</span>
                    </div>
                    <input type="range" min={1} max={50} value={assetsPerWeek} onChange={(e) => setAssetsPerWeek(Number(e.target.value))} className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-wk-line/50 dark:bg-white/10 accent-[#c45d3a]" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-inter text-wk-ink/70 dark:text-white/60">Your hourly rate</span>
                      <span className="text-sm font-inter font-medium text-[#c45d3a]">${hourlyRate}</span>
                    </div>
                    <input type="range" min={15} max={200} step={5} value={hourlyRate} onChange={(e) => setHourlyRate(Number(e.target.value))} className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-wk-line/50 dark:bg-white/10 accent-[#c45d3a]" />
                  </div>
                </div>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={200}>
              <div className="bg-white dark:bg-white/[0.02] border border-wk-line dark:border-white/5 rounded-2xl p-6 md:p-8">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-4 border-b border-wk-line/40 dark:border-white/5">
                    <span className="text-sm font-inter text-wk-meta-grey/70 dark:text-white/40">Current monthly cost</span>
                    <span className="font-garamond text-xl font-semibold text-wk-ink dark:text-white">${Math.round(monthlyCost).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between pb-4 border-b border-wk-line/40 dark:border-white/5">
                    <span className="text-sm font-inter text-wk-meta-grey/70 dark:text-white/40">Annual cost (manual)</span>
                    <span className="font-garamond text-xl font-semibold text-wk-ink dark:text-white">${Math.round(annualCost).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between pb-4 border-b border-wk-line/40 dark:border-white/5">
                    <span className="text-sm font-inter text-wk-meta-grey/70 dark:text-white/40">Creator plan (annual)</span>
                    <span className="font-garamond text-xl font-semibold text-[#c45d3a]">${Math.round(planCost).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-inter font-medium text-[#c45d3a]">Estimated annual savings</span>
                    <span className="font-garamond text-2xl font-semibold text-[#c45d3a]">${Math.round(savings).toLocaleString()}</span>
                  </div>
                </div>
                <p className="text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter mt-4 leading-relaxed">
                  Based on 45 min per asset manually vs. 3 min with Easel. Actual savings vary by workflow complexity.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="bg-wk-paper dark:bg-[#1D1D2C] py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            {tiers.map((tier, idx) => (
              <ScrollReveal key={tier.name} delay={idx * 100}>
                <div
                  className={`relative rounded-2xl border p-6 md:p-7 flex flex-col transition-all duration-300 hover-lift-glow ${
                    tier.highlight
                      ? "border-[#c45d3a]/25 bg-[#c45d3a]/[0.02]"
                      : "border-wk-line/60 dark:border-white/5 bg-white/50 dark:bg-white/[0.01]"
                  }`}
                >
                  {tier.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#c45d3a] text-[#2a1810] text-[11px] font-inter font-semibold rounded-full">
                        <Star className="w-3 h-3" />
                        Most popular
                      </span>
                    </div>
                  )}
                  <h3 className="font-garamond text-xl font-semibold text-wk-ink dark:text-white mb-1">{tier.name}</h3>
                  <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 font-inter mb-5">{tier.description}</p>
                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="font-garamond text-3xl font-semibold text-wk-ink dark:text-white">{tier.price}</span>
                    {tier.period && <span className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter">{tier.period}</span>}
                  </div>
                  <div className="space-y-3 mb-8 flex-1">
                    {tier.features.map((f) => (
                      <div key={f} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#c45d3a] shrink-0 mt-0.5" />
                        <span className="text-sm font-inter text-wk-meta-grey/80 dark:text-white/50">{f}</span>
                      </div>
                    ))}
                    {tier.unavailable.map((f) => (
                      <div key={f} className="flex items-start gap-2.5 opacity-40">
                        <X className="w-4 h-4 text-wk-meta-grey/50 dark:text-white/20 shrink-0 mt-0.5" />
                        <span className="text-sm font-inter text-wk-meta-grey/50 dark:text-white/20">{f}</span>
                      </div>
                    ))}
                  </div>
                  <Link
                    to={planCheckoutUrl(tier.name)}
                    className={`mt-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-inter font-medium transition-all whitespace-nowrap ${
                      tier.highlight
                        ? "bg-[#c45d3a] text-[#2a1810] hover:opacity-90"
                        : "bg-white dark:bg-white/[0.03] border border-wk-line/60 dark:border-white/5 text-wk-ink dark:text-white hover:bg-wk-soft-grey dark:hover:bg-white/[0.06]"
                    }`}
                  >
                    {tier.cta}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </ScrollReveal>
            ))}
          </div>
          <p className="text-center text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter mt-6">
            {billing === "annual" ? "Prices shown for annual billing." : "Switch to annual to save ~20%."}
          </p>
        </div>
      </section>

      {/* Comparison table */}
      <section className="bg-wk-paper-warm dark:bg-[#1D1D2C] border-t border-wk-line/60 dark:border-white/5 py-16 md:py-24">
        <div className="max-w-5xl mx-auto px-4 md:px-6">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
              <span className="wk-label mb-3 block">Compare</span>
              <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
                Every feature at a glance
              </h2>
              <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
                See exactly what you get with each plan. Upgrade or downgrade at any time.
              </p>
            </div>
          </ScrollReveal>

          <MobileCompareTable billing={billing} tiers={tiers} />
          <DesktopCompareTable billing={billing} tiers={tiers} />
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-wk-paper dark:bg-[#1D1D2C] py-16 md:py-24">
        <div className="max-w-3xl mx-auto px-4 md:px-6">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="wk-label mb-3 block">FAQ</span>
              <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight">
                Questions? Answered.
              </h2>
            </div>
          </ScrollReveal>
          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <ScrollReveal key={idx} delay={idx * 60}>
                <details
                  className="bg-white/50 dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-xl overflow-hidden group"
                >
                  <summary className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer list-none">
                    <span className="text-sm font-inter font-medium text-wk-ink/70 dark:text-white/60">{faq.q}</span>
                    <ChevronDown className="w-4 h-4 text-wk-meta-grey/50 dark:text-white/20 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="px-5 pb-4">
                    <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 font-inter leading-relaxed">{faq.a}</p>
                  </div>
                </details>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-wk-paper-warm dark:bg-[#1D1D2C] border-t border-wk-line/60 dark:border-white/5 py-10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter">
            &copy; {new Date().getFullYear()} Easel. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/features" className="text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter hover:text-wk-ink dark:hover:text-white transition-colors">Features</Link>
            <Link to="/pricing" className="text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter hover:text-wk-ink dark:hover:text-white transition-colors">Pricing</Link>
            <Link to="/support" className="text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter hover:text-wk-ink dark:hover:text-white transition-colors">Support</Link>
          </div>
        </div>
      </footer>
    </div>
    </>
  );
}