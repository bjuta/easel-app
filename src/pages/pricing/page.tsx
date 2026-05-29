import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronDown, Menu, Moon, Star, Sun, X, Zap } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from "@/lib/supabase";
import ScrollReveal from "@/components/feature/ScrollReveal";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";

type CellValue = boolean | string;
type Billing = "monthly" | "annual";

interface CompareRow {
  feature: string;
  starter: CellValue;
  creator: CellValue;
  team: CellValue;
  emphasis?: boolean;
}

interface Tier {
  name: "Starter" | "Creator" | "Team";
  price: string;
  period: string;
  description: string;
  features: string[];
  unavailable: string[];
  cta: string;
  highlight: boolean;
  popular: boolean;
}

const BASE_TIERS: Tier[] = [
  {
    name: "Starter",
    price: "Free",
    period: "",
    description: "For solo creators exploring the platform.",
    features: ["5 assets per month", "Basic compositions", "Watermarked exports", "Community support"],
    unavailable: ["AI copy generation", "Brand configurations", "Team approvals", "Campaign packs"],
    cta: "Get started free",
    highlight: false,
    popular: false,
  },
  {
    name: "Creator",
    price: "",
    period: "/mo",
    description: "Unlimited assets, full AI, all formats. Built for creators who ship daily.",
    features: [
      "Unlimited assets",
      "All compositions",
      "AI copy generation",
      "AI Strategy Panel",
      "Brand configurations",
      "Version history",
      "Export without watermark",
      "Priority support",
    ],
    unavailable: ["Team approvals", "Shared library"],
    cta: "Start 14-day free trial",
    highlight: true,
    popular: true,
  },
  {
    name: "Team",
    price: "",
    period: "/mo",
    description: "Shared library, approval workflows, and dedicated support for small teams.",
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

const COMPARE_ROWS: CompareRow[] = [
  { feature: "Assets per month", starter: "5", creator: "Unlimited", team: "Unlimited", emphasis: true },
  { feature: "AI Copy Generation", starter: false, creator: true, team: true },
  { feature: "AI Strategy Panel", starter: false, creator: true, team: true },
  { feature: "Brand Configurations", starter: false, creator: true, team: true },
  { feature: "Campaign Packs", starter: false, creator: true, team: true },
  { feature: "Team Approvals", starter: false, creator: false, team: true },
  { feature: "Shared Asset Library", starter: false, creator: false, team: true },
  { feature: "Support level", starter: "Community", creator: "Priority", team: "Dedicated", emphasis: true },
];

const FAQS = [
  {
    q: "Can I switch between monthly and annual billing?",
    a: "Yes. You can switch from billing settings. Annual billing saves around 20% on your subscription.",
  },
  {
    q: "What happens when I hit the Starter plan limit?",
    a: "Your existing assets remain accessible, but new exports require an upgrade once the limit is reached.",
  },
  {
    q: "Do I need a credit card for the free trial?",
    a: "No. The 14-day trial is free and does not require a credit card.",
  },
  {
    q: "Can I use my own AI API keys?",
    a: "Team plans can add custom API keys in brand settings. Your keys are encrypted and kept inside your workspace.",
  },
];

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--easel-text-muted)] transition-colors hover:bg-[var(--easel-bg-raised)] hover:text-[var(--easel-text)]"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

function BooleanCell({ value }: { value: CellValue }) {
  if (typeof value === "boolean") {
    return value ? (
      <Check className="mx-auto h-4 w-4 text-[var(--easel-accent-label)]" />
    ) : (
      <X className="mx-auto h-4 w-4 text-[var(--easel-text-faint)]" />
    );
  }

  return <span className="text-sm font-medium text-[var(--easel-accent-label)]">{value}</span>;
}

export default function PricingPage() {
  const [billing, setBilling] = useState<Billing>("annual");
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
    return user
      ? `/studio/checkout?plan=${tier}&billing=${billing}`
      : `/auth?redirect=/studio/checkout?plan=${tier}&billing=${billing}`;
  }

  const creatorMonthly = 14.99;
  const creatorAnnual = 11.99;
  const teamMonthly = 49.99;
  const teamAnnual = 39.99;

  const tiers = BASE_TIERS.map((tier) => {
    if (tier.name === "Creator") {
      return { ...tier, price: billing === "annual" ? `$${creatorAnnual}` : `$${creatorMonthly}` };
    }
    if (tier.name === "Team") {
      return { ...tier, price: billing === "annual" ? `$${teamAnnual}` : `$${teamMonthly}` };
    }
    return tier;
  });

  const monthlyHours = assetsPerWeek * 0.75 * 4;
  const monthlyCost = monthlyHours * hourlyRate;
  const annualCost = monthlyCost * 12;
  const planCost = billing === "annual" ? creatorAnnual * 12 : creatorMonthly * 12;
  const savings = annualCost - planCost;

  return (
    <>
      <SiteMeta
        pageTitle="Pricing"
        pageDescription="Simple pricing for the Easel content studio. Start free, upgrade when you're ready."
      />
      <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)] animate-page-enter">
        <nav className="fixed left-0 right-0 top-0 z-50 border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/90 backdrop-blur-xl">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="flex h-16 items-center justify-between md:h-20">
              <SiteLogo dark />
              <div className="hidden items-center gap-8 md:flex">
                <Link to="/features" className="text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Features</Link>
                <Link to="/about" className="text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">About</Link>
                <Link to="/blog" className="text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Blog</Link>
              </div>
              <div className="hidden items-center gap-3 md:flex">
                <ThemeToggle />
                <Link to="/auth?mode=login" className="text-sm font-medium text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Sign in</Link>
                <Link to="/auth" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]">
                  Start free trial <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <button className="flex h-9 w-9 items-center justify-center text-[var(--easel-text)] md:hidden">
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>
        </nav>

        <section className="relative bg-[var(--easel-bg)] px-4 pb-12 pt-32 text-center md:pb-20 md:pt-40">
          <ScrollReveal>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] px-3 py-1.5">
              <Zap className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" />
              <span className="text-xs font-medium text-[var(--easel-accent-label)]">14-day free trial on all paid plans</span>
            </div>
            <h1 className="mx-auto mb-6 max-w-4xl font-garamond text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl lg:text-[64px]">
              Simple pricing.<br />
              <span className="text-[var(--easel-accent-label)]">Serious value.</span>
            </h1>
            <p className="mx-auto mb-10 max-w-xl text-base leading-relaxed text-[var(--easel-text-muted)] md:text-lg">
              Start free, upgrade when you're ready. Every paid plan includes a 14-day trial — no credit card required.
            </p>
            <div className="mb-12 inline-flex items-center gap-1 rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-1">
              {(["monthly", "annual"] as Billing[]).map((value) => (
                <button
                  key={value}
                  onClick={() => setBilling(value)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition-all ${
                    billing === value
                      ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)]"
                      : "text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"
                  }`}
                >
                  {value}{value === "annual" && <span className="ml-1 text-[11px] opacity-70">(save ~20%)</span>}
                </button>
              ))}
            </div>
          </ScrollReveal>
        </section>

        <section className="border-y border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-12 md:py-16">
          <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-8 px-4 md:grid-cols-2 md:px-6">
            <ScrollReveal delay={100}>
              <span className="wk-label mb-3 block">ROI Calculator</span>
              <h2 className="mb-4 font-garamond text-2xl font-semibold leading-tight md:text-3xl">See how much you will save</h2>
              <p className="mb-6 text-sm leading-relaxed text-[var(--easel-text-muted)]">
                Adjust the sliders to match your current workflow. Most creators spend 45 minutes per asset manually.
              </p>
              <div className="space-y-6">
                <label className="block">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-[var(--easel-text-muted)]">Assets per week</span>
                    <span className="text-sm font-medium text-[var(--easel-accent-label)]">{assetsPerWeek}</span>
                  </div>
                  <input type="range" min={1} max={50} value={assetsPerWeek} onChange={(e) => setAssetsPerWeek(Number(e.target.value))} className="w-full accent-[var(--easel-accent)]" />
                </label>
                <label className="block">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-[var(--easel-text-muted)]">Your hourly rate</span>
                    <span className="text-sm font-medium text-[var(--easel-accent-label)]">${hourlyRate}</span>
                  </div>
                  <input type="range" min={15} max={200} step={5} value={hourlyRate} onChange={(e) => setHourlyRate(Number(e.target.value))} className="w-full accent-[var(--easel-accent)]" />
                </label>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={200}>
              <div className="rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg)] p-6 md:p-8">
                <div className="space-y-4">
                  {[
                    ["Current monthly cost", `$${Math.round(monthlyCost).toLocaleString()}`],
                    ["Annual cost manually", `$${Math.round(annualCost).toLocaleString()}`],
                    ["Creator plan", `$${Math.round(planCost).toLocaleString()}`],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between border-b border-[var(--easel-border)] pb-4">
                      <span className="text-sm text-[var(--easel-text-muted)]">{label}</span>
                      <span className="font-garamond text-xl font-semibold">{value}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2 text-[var(--easel-accent-label)]">
                    <span className="text-sm font-medium">Estimated annual savings</span>
                    <span className="font-garamond text-2xl font-semibold">${Math.round(savings).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        <section className="bg-[var(--easel-bg)] py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
              {tiers.map((tier, idx) => (
                <ScrollReveal key={tier.name} delay={idx * 100}>
                  <div className={`relative flex h-full flex-col rounded-2xl border p-6 transition-all duration-300 hover-lift-glow md:p-7 ${tier.highlight ? "border-[rgba(142,228,186,0.32)] bg-[var(--easel-accent-dim)]" : "border-[var(--easel-border)] bg-[var(--easel-bg-surface)]"}`}>
                    {tier.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--easel-accent)] px-3 py-1 text-[11px] font-semibold text-[var(--easel-accent-on)]">
                          <Star className="h-3 w-3" /> Most popular
                        </span>
                      </div>
                    )}
                    <h3 className="mb-1 font-garamond text-xl font-semibold">{tier.name}</h3>
                    <p className="mb-5 text-sm text-[var(--easel-text-muted)]">{tier.description}</p>
                    <div className="mb-6 flex items-baseline gap-1">
                      <span className="font-garamond text-3xl font-semibold">{tier.price}</span>
                      {tier.period && <span className="text-sm text-[var(--easel-text-muted)]">{tier.period}</span>}
                    </div>
                    <div className="mb-8 flex-1 space-y-3">
                      {tier.features.map((feature) => (
                        <div key={feature} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--easel-accent-label)]" />
                          <span className="text-sm text-[var(--easel-text-muted)]">{feature}</span>
                        </div>
                      ))}
                      {tier.unavailable.map((feature) => (
                        <div key={feature} className="flex items-start gap-2.5 opacity-45">
                          <X className="mt-0.5 h-4 w-4 shrink-0 text-[var(--easel-text-faint)]" />
                          <span className="text-sm text-[var(--easel-text-muted)]">{feature}</span>
                        </div>
                      ))}
                    </div>
                    <Link to={planCheckoutUrl(tier.name)} className={`mt-auto inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-medium transition-colors ${tier.highlight ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]" : "border border-[var(--easel-border)] bg-[var(--easel-bg)] text-[var(--easel-text)] hover:bg-[var(--easel-bg-raised)]"}`}>
                      {tier.cta}<ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-16 md:py-24">
          <div className="mx-auto max-w-5xl px-4 md:px-6">
            <ScrollReveal>
              <div className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
                <span className="wk-label mb-3 block">Compare</span>
                <h2 className="mb-4 font-garamond text-3xl font-semibold leading-tight md:text-4xl">Every feature at a glance</h2>
                <p className="text-base leading-relaxed text-[var(--easel-text-muted)]">See exactly what you get with each plan.</p>
              </div>
            </ScrollReveal>
            <div className="overflow-hidden rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg)]">
              <div className="grid grid-cols-[1fr_90px_90px_90px] border-b border-[var(--easel-border)] bg-[var(--easel-bg-raised)] md:grid-cols-[1fr_130px_130px_130px]">
                <div className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">Feature</div>
                {["Starter", "Creator", "Team"].map((name) => (
                  <div key={name} className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">{name}</div>
                ))}
              </div>
              {COMPARE_ROWS.map((row) => (
                <div key={row.feature} className="grid grid-cols-[1fr_90px_90px_90px] items-center border-b border-[var(--easel-border)] last:border-b-0 md:grid-cols-[1fr_130px_130px_130px]">
                  <div className={`px-4 py-3 text-sm ${row.emphasis ? "font-medium text-[var(--easel-text)]" : "text-[var(--easel-text-muted)]"}`}>{row.feature}</div>
                  <div className="px-3 py-3 text-center"><BooleanCell value={row.starter} /></div>
                  <div className="px-3 py-3 text-center"><BooleanCell value={row.creator} /></div>
                  <div className="px-3 py-3 text-center"><BooleanCell value={row.team} /></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[var(--easel-bg)] py-16 md:py-24">
          <div className="mx-auto max-w-3xl px-4 md:px-6">
            <ScrollReveal>
              <div className="mb-12 text-center">
                <span className="wk-label mb-3 block">FAQ</span>
                <h2 className="font-garamond text-3xl font-semibold leading-tight md:text-4xl">Questions? Answered.</h2>
              </div>
            </ScrollReveal>
            <div className="space-y-3">
              {FAQS.map((faq, idx) => (
                <ScrollReveal key={faq.q} delay={idx * 60}>
                  <details className="group overflow-hidden rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left">
                      <span className="text-sm font-medium text-[var(--easel-text)]">{faq.q}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--easel-text-muted)] transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="px-5 pb-4">
                      <p className="text-sm leading-relaxed text-[var(--easel-text-muted)]">{faq.a}</p>
                    </div>
                  </details>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        <footer className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 md:px-6 sm:flex-row">
            <p className="text-xs text-[var(--easel-text-muted)]">&copy; {new Date().getFullYear()} Easel. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <Link to="/features" className="text-xs text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Features</Link>
              <Link to="/pricing" className="text-xs text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Pricing</Link>
              <Link to="/support" className="text-xs text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Support</Link>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
