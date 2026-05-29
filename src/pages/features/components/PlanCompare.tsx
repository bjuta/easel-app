import { CheckCircle2, X, ArrowRight, Star, Zap, Palette, Users, HeadphonesIcon, Filter } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";

type CellValue = boolean | string;
type BillingMode = "monthly" | "annual";

const PLANS = [
  { name: "Starter", price: "Free", period: "forever", description: "For solo creators exploring the platform.", cta: "Get started free" },
  { name: "Creator", price: "$19", period: "/month", description: "Unlimited assets, full AI, and all formats.", cta: "Start 14-day trial", popular: true },
  { name: "Team", price: "$39", period: "/month", description: "5 seats, approvals, and shared library.", cta: "Start 14-day trial" },
];

function getPlanPrice(plan: typeof PLANS[0], mode: BillingMode) {
  if (plan.name === "Starter") return { price: "Free", period: "forever" };
  if (mode === "monthly") return { price: plan.price, period: plan.period };
  const numeric = parseInt(plan.price.replace("$", ""), 10);
  return { price: `$${numeric * 10}`, period: "/year" };
}

function rowHasDiff(row: { starter: CellValue; creator: CellValue; team: CellValue }) {
  return row.starter !== row.creator || row.creator !== row.team;
}

const FEATURE_GROUPS = [
  {
    group: "Content Creation",
    icon: Zap,
    rows: [
      { label: "Assets per month", starter: "5", creator: "Unlimited", team: "Unlimited" },
      { label: "All compositions", starter: false, creator: true, team: true },
      { label: "AI Copy Generation", starter: false, creator: true, team: true },
      { label: "AI Strategy Panel", starter: false, creator: true, team: true },
      { label: "Smart Image Crops", starter: false, creator: true, team: true },
      { label: "Version History & Compare", starter: false, creator: true, team: true },
      { label: "Export without watermark", starter: false, creator: true, team: true },
    ],
  },
  {
    group: "Brand & Campaigns",
    icon: Palette,
    rows: [
      { label: "Brand Configurations", starter: false, creator: true, team: true },
      { label: "Campaign Packs", starter: false, creator: true, team: true },
      { label: "Custom AI API keys", starter: false, creator: false, team: true },
    ],
  },
  {
    group: "Team & Collaboration",
    icon: Users,
    rows: [
      { label: "Team members", starter: "1", creator: "1", team: "Up to 5" },
      { label: "Team Approvals", starter: false, creator: false, team: true },
      { label: "Shared Asset Library", starter: false, creator: false, team: true },
      { label: "Real-time Notifications", starter: false, creator: false, team: true },
    ],
  },
  {
    group: "Support",
    icon: HeadphonesIcon,
    rows: [{ label: "Support level", starter: "Community", creator: "Priority", team: "Dedicated" }],
  },
];

function CellValueView({ value, featured = false }: { value: CellValue; featured?: boolean }) {
  if (typeof value === "boolean") {
    return value ? (
      <CheckCircle2 className={`h-4 w-4 ${featured ? "text-[var(--easel-accent)]" : "text-[var(--easel-accent-label)]"}`} />
    ) : (
      <X className="h-4 w-4 text-[var(--easel-text-faint)]" />
    );
  }
  return (
    <span className={`font-inter text-sm font-medium ${featured ? "text-[var(--easel-accent)]" : "text-[var(--easel-text-muted)]"}`}>
      {value}
    </span>
  );
}

function planCtaClass(featured?: boolean) {
  return featured
    ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]"
    : "border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] text-[var(--easel-text)] hover:bg-[var(--easel-bg-raised)]";
}

function BillingToggle({ mode, onChange }: { mode: BillingMode; onChange: (m: BillingMode) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-[var(--easel-border)] bg-[var(--easel-bg)] p-1">
      <button
        onClick={() => onChange("monthly")}
        className={`rounded-full px-4 py-1.5 font-inter text-sm font-medium transition-colors whitespace-nowrap ${mode === "monthly" ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)]" : "text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"}`}
      >
        Monthly
      </button>
      <button
        onClick={() => onChange("annual")}
        className={`relative rounded-full px-4 py-1.5 font-inter text-sm font-medium transition-colors whitespace-nowrap ${mode === "annual" ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)]" : "text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"}`}
      >
        Annual
        {mode === "monthly" && (
          <span className="absolute -right-2 -top-2 rounded-full bg-[var(--easel-accent)] px-1.5 py-0.5 font-inter text-[9px] font-semibold text-[var(--easel-accent-on)] whitespace-nowrap">
            Save 17%
          </span>
        )}
      </button>
    </div>
  );
}

function HighlightDiffToggle({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-inter text-sm font-medium transition-colors whitespace-nowrap ${enabled ? "border-[var(--easel-accent)]/40 bg-[var(--easel-accent-dim)] text-[var(--easel-accent-label)]" : "border-[var(--easel-border)] text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"}`}
    >
      <Filter className="h-3.5 w-3.5" />
      {enabled ? "Show all" : "Highlight differences"}
    </button>
  );
}

function MobileCompare({
  isAnnual,
  onBillingChange,
  showOnlyDiffs,
  onDiffToggle,
}: {
  isAnnual: BillingMode;
  onBillingChange: (m: BillingMode) => void;
  showOnlyDiffs: boolean;
  onDiffToggle: () => void;
}) {
  const [activePlan, setActivePlan] = useState(1);
  const plan = PLANS[activePlan];
  const priceInfo = getPlanPrice(plan, isAnnual);

  return (
    <div className="md:hidden">
      <div className="mb-6 flex justify-center">
        <BillingToggle mode={isAnnual} onChange={onBillingChange} />
      </div>

      <div className="mb-6 flex gap-1.5 rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg)] p-1">
        {PLANS.map((item, index) => (
          <button
            key={item.name}
            onClick={() => setActivePlan(index)}
            className={`flex-1 rounded-lg px-2 py-2.5 font-inter text-xs font-medium transition-all whitespace-nowrap ${activePlan === index ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)]" : "text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"}`}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className={`mb-8 rounded-2xl border p-5 ${plan.popular ? "border-[var(--easel-accent)]/40 bg-[var(--easel-accent-dim)]" : "border-[var(--easel-border)] bg-[var(--easel-bg-surface)]"}`}>
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="font-garamond text-lg font-semibold text-[var(--easel-text)]">{plan.name}</h3>
            <p className="mt-0.5 font-inter text-xs text-[var(--easel-text-muted)]">{plan.description}</p>
          </div>
          <div className="text-right">
            <span className="font-garamond text-2xl font-semibold text-[var(--easel-text)]">{priceInfo.price}</span>
            <span className="ml-0.5 font-inter text-xs text-[var(--easel-text-muted)]">{priceInfo.period}</span>
          </div>
        </div>
        <Link
          to="/auth"
          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-inter text-sm font-semibold transition-colors whitespace-nowrap ${planCtaClass(plan.popular)}`}
        >
          {plan.cta}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <span className="font-inter text-xs font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">
          Features
        </span>
        <HighlightDiffToggle enabled={showOnlyDiffs} onChange={onDiffToggle} />
      </div>

      <div className="space-y-6">
        {FEATURE_GROUPS.map((group) => {
          const GroupIcon = group.icon;
          const visibleRows = showOnlyDiffs ? group.rows.filter(rowHasDiff) : group.rows;
          if (visibleRows.length === 0) return null;
          return (
            <div key={group.group}>
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--easel-bg-raised)]">
                  <GroupIcon className="h-3.5 w-3.5 text-[var(--easel-text-muted)]" />
                </div>
                <span className="font-inter text-xs font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">{group.group}</span>
              </div>
              <div className="space-y-0 rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] overflow-hidden">
                {visibleRows.map((row, index) => {
                  const value = activePlan === 0 ? row.starter : activePlan === 1 ? row.creator : row.team;
                  return (
                    <div
                      key={row.label}
                      className={`flex items-center justify-between gap-3 px-4 py-3.5 ${index !== 0 ? "border-t border-[var(--easel-border)]" : ""}`}
                    >
                      <span className="font-inter text-sm text-[var(--easel-text)]">{row.label}</span>
                      <div className="shrink-0">
                        <CellValueView value={value} featured={activePlan === 1} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DesktopCompare({
  isAnnual,
  onBillingChange,
  showOnlyDiffs,
  onDiffToggle,
}: {
  isAnnual: BillingMode;
  onBillingChange: (m: BillingMode) => void;
  showOnlyDiffs: boolean;
  onDiffToggle: () => void;
}) {
  return (
    <div className="hidden md:block">
      {/* Billing toggle */}
      <div className="mb-8 flex justify-center">
        <BillingToggle mode={isAnnual} onChange={onBillingChange} />
      </div>

      {/* Plan cards header */}
      <div className="mb-12 grid grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const priceInfo = getPlanPrice(plan, isAnnual);
          return (
            <div key={plan.name} className="relative">
              {/* Radial glow behind popular plan */}
              {plan.popular && (
                <div className="absolute -inset-4 rounded-[2rem] bg-[var(--easel-accent)]/10 blur-2xl" />
              )}
              <div
                className={`relative rounded-2xl border p-6 transition-shadow hover:shadow-lg ${
                  plan.popular
                    ? "border-[var(--easel-accent)]/40 bg-[var(--easel-accent-dim)] shadow-sm"
                    : "border-[var(--easel-border)] bg-[var(--easel-bg-surface)]"
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-[var(--easel-accent)] px-3 py-1 font-inter text-[10px] font-semibold text-[var(--easel-accent-on)] whitespace-nowrap">
                    <Star className="h-2.5 w-2.5" />
                    Most popular
                  </span>
                )}
                <div className="mb-4">
                  <p className={`mb-1 font-inter text-sm font-semibold ${plan.popular ? "text-[var(--easel-accent)]" : "text-[var(--easel-text-muted)]"}`}>
                    {plan.name}
                  </p>
                  <div className="flex items-baseline gap-1">
                    <span className="font-garamond text-3xl font-semibold text-[var(--easel-text)]">{priceInfo.price}</span>
                    <span className="font-inter text-sm text-[var(--easel-text-muted)]">{priceInfo.period}</span>
                  </div>
                  <p className="mt-2 font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">{plan.description}</p>
                </div>
                <Link
                  to="/auth"
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-3 font-inter text-sm font-semibold transition-colors whitespace-nowrap ${planCtaClass(plan.popular)}`}
                >
                  {plan.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Feature comparison */}
      <div className="space-y-10">
        <div className="flex items-center justify-between">
          <span className="font-inter text-sm font-semibold text-[var(--easel-text)]">Feature comparison</span>
          <HighlightDiffToggle enabled={showOnlyDiffs} onChange={onDiffToggle} />
        </div>
        {FEATURE_GROUPS.map((group) => {
          const GroupIcon = group.icon;
          const visibleRows = showOnlyDiffs ? group.rows.filter(rowHasDiff) : group.rows;
          if (visibleRows.length === 0) return null;
          return (
            <div key={group.group}>
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--easel-bg-raised)]">
                  <GroupIcon className="h-4 w-4 text-[var(--easel-text-muted)]" />
                </div>
                <span className="font-inter text-sm font-semibold text-[var(--easel-text)]">{group.group}</span>
                <div className="h-px flex-1 bg-[var(--easel-border)]" />
              </div>
              <div className="grid grid-cols-4 gap-0">
                {/* Column headers */}
                <div className="px-4 py-3 font-inter text-xs font-medium text-[var(--easel-text-faint)] uppercase tracking-wider">
                  Feature
                </div>
                {PLANS.map((plan) => (
                  <div key={plan.name} className="px-4 py-3 text-center font-inter text-xs font-medium text-[var(--easel-text-faint)] uppercase tracking-wider">
                    {plan.name}
                  </div>
                ))}
                {/* Rows */}
                {visibleRows.map((row, index) => (
                  <div key={row.label} className="col-span-4 grid grid-cols-4 gap-0">
                    <div className={`px-4 py-3.5 ${index % 2 === 1 ? "bg-[var(--easel-bg)]/50" : ""} ${index !== 0 ? "border-t border-[var(--easel-border)]" : ""}`}>
                      <span className="font-inter text-sm text-[var(--easel-text)]">{row.label}</span>
                    </div>
                    {[row.starter, row.creator, row.team].map((value, planIndex) => (
                      <div
                        key={planIndex}
                        className={`flex items-center justify-center px-4 py-3.5 ${index !== 0 ? "border-t border-[var(--easel-border)]" : ""} ${index % 2 === 1 ? "bg-[var(--easel-bg)]/50" : ""} ${planIndex === 1 ? "bg-[var(--easel-accent)]/[0.04]" : ""}`}
                      >
                        <CellValueView value={value} featured={planIndex === 1} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom CTAs */}
      <div className="mt-10 grid grid-cols-3 gap-6">
        {PLANS.map((plan) => (
          <div key={plan.name} className="text-center">
            <Link
              to="/auth"
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-6 py-3 font-inter text-sm font-semibold transition-colors whitespace-nowrap ${planCtaClass(plan.popular)}`}
            >
              {plan.cta}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

const FAQS = [
  {
    question: "Can I switch plans later?",
    answer: "Absolutely. You can upgrade or downgrade at any time. Changes take effect on your next billing cycle, and your work stays exactly where you left it.",
  },
  {
    question: "Is there a free trial?",
    answer: "Yes — every paid plan includes a 14-day free trial. No credit card required to start. You only pay once you are ready to commit.",
  },
  {
    question: "What happens to my assets if I cancel?",
    answer: "Your assets remain accessible in read-only mode. You can still view, download, and export existing work. To create new assets, simply reactivate your plan.",
  },
  {
    question: "Can I add team members to the Creator plan?",
    answer: "The Creator plan is designed for solo creators. If you need multiple seats, shared libraries, or approval workflows, the Team plan is built for that.",
  },
  {
    question: "Do you offer annual billing?",
    answer: "Yes — choose annual billing and get roughly two months free compared to monthly. You can switch between monthly and annual at any time.",
  },
];

function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="mt-20 md:mt-28">
      <div className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
        <span className="wk-label mb-3 block">FAQ</span>
        <h2 className="mb-4 font-garamond text-3xl font-semibold leading-tight text-[var(--easel-text)] md:text-4xl">
          Questions about upgrading
        </h2>
        <p className="font-inter text-base leading-relaxed text-[var(--easel-text-muted)]">
          Everything you need to know before picking a plan. Still unsure? Reach out anytime.
        </p>
      </div>
      <div className="mx-auto max-w-2xl space-y-3">
        {FAQS.map((faq, index) => (
          <div
            key={index}
            className="rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] overflow-hidden transition-colors hover:border-[var(--easel-border)]/80"
          >
            <button
              onClick={() => setOpenIndex(openIndex === index ? null : index)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="font-inter text-sm font-medium text-[var(--easel-text)]">{faq.question}</span>
              <i
                className={`ri-arrow-down-s-line flex h-5 w-5 shrink-0 items-center justify-center text-base text-[var(--easel-text-muted)] transition-transform duration-200 ${
                  openIndex === index ? "rotate-180" : ""
                }`}
              />
            </button>
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                openIndex === index ? "max-h-48 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <div className="px-5 pb-4">
                <p className="font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">{faq.answer}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PlanCompare() {
  const [isAnnual, setIsAnnual] = useState<BillingMode>("monthly");
  const [showOnlyDiffs, setShowOnlyDiffs] = useState(false);

  return (
    <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-20 md:py-28">
      <div className="mx-auto max-w-5xl px-4 md:px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
          <span className="wk-label mb-3 block">Compare plans</span>
          <h2 className="mb-4 font-garamond text-3xl font-semibold leading-tight text-[var(--easel-text)] md:text-4xl">
            Pick the right plan for your workflow
          </h2>
          <p className="font-inter text-base leading-relaxed text-[var(--easel-text-muted)]">
            Every feature, side by side. Upgrade or downgrade anytime — no long-term commitment.
          </p>
        </div>
        <MobileCompare
          isAnnual={isAnnual}
          onBillingChange={setIsAnnual}
          showOnlyDiffs={showOnlyDiffs}
          onDiffToggle={() => setShowOnlyDiffs((v) => !v)}
        />
        <DesktopCompare
          isAnnual={isAnnual}
          onBillingChange={setIsAnnual}
          showOnlyDiffs={showOnlyDiffs}
          onDiffToggle={() => setShowOnlyDiffs((v) => !v)}
        />
        <div className="mt-12 text-center">
          <p className="font-inter text-sm text-[var(--easel-text-muted)]">
            All paid plans include a 14-day free trial.{" "}
            <Link to="/pricing" className="font-medium text-[var(--easel-accent-label)] transition-opacity hover:opacity-80">
              View detailed pricing →
            </Link>
          </p>
        </div>
        <FAQSection />
      </div>
    </section>
  );
}