import { CheckCircle2, X, ArrowRight, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";

type CellValue = boolean | string;

const PLANS = [
  { name: "Starter", price: "Free", period: "forever", description: "For solo creators exploring the platform.", cta: "Get started free" },
  { name: "Creator", price: "$19", period: "/month", description: "Unlimited assets, full AI, and all formats.", cta: "Start 14-day trial", popular: true },
  { name: "Team", price: "$39", period: "/month", description: "5 seats, approvals, and shared library.", cta: "Start 14-day trial" },
];

const FEATURE_GROUPS = [
  {
    group: "Content Creation",
    rows: [
      { label: "Assets per month", starter: "5", creator: "Unlimited", team: "Unlimited", emphasis: true },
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
    rows: [{ label: "Support level", starter: "Community", creator: "Priority", team: "Dedicated", emphasis: true }],
  },
];

function CellValueView({ value, featured = false }: { value: CellValue; featured?: boolean }) {
  if (typeof value === "boolean") {
    return value ? (
      <CheckCircle2 className="mx-auto h-4 w-4 text-[var(--easel-accent-label)]" />
    ) : (
      <X className="mx-auto h-3.5 w-3.5 text-[var(--easel-text-faint)]" />
    );
  }
  return <span className={`font-inter text-[13px] font-medium ${featured ? "text-[var(--easel-accent-label)]" : "text-[var(--easel-text-muted)]"}`}>{value}</span>;
}

function planCtaClass(featured?: boolean) {
  return featured
    ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]"
    : "border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] text-[var(--easel-text)] hover:bg-[var(--easel-bg-raised)]";
}

function MobileCompare() {
  const [activePlan, setActivePlan] = useState(1);
  const plan = PLANS[activePlan];

  return (
    <div className="md:hidden">
      <div className="mb-4 flex gap-1.5 rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg)] p-1">
        {PLANS.map((item, index) => (
          <button
            key={item.name}
            onClick={() => setActivePlan(index)}
            className={`flex-1 rounded-lg px-2 py-2 font-inter text-xs font-medium transition-all whitespace-nowrap ${activePlan === index ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)]" : "text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"}`}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className={`mb-4 rounded-xl border p-4 ${plan.popular ? "border-[rgba(142,228,186,0.34)] bg-[var(--easel-accent-dim)]" : "border-[var(--easel-border)] bg-[var(--easel-bg-surface)]"}`}>
        <div className="mb-2 flex items-start justify-between">
          <div>
            <h3 className="font-garamond text-lg font-semibold text-[var(--easel-text)]">{plan.name}</h3>
            <p className="mt-0.5 font-inter text-xs text-[var(--easel-text-muted)]">{plan.description}</p>
          </div>
          <div className="text-right">
            <span className="font-garamond text-2xl font-semibold text-[var(--easel-text)]">{plan.price}</span>
            <span className="ml-0.5 font-inter text-xs text-[var(--easel-text-muted)]">{plan.period}</span>
          </div>
        </div>
        <Link to="/auth" className={`mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-inter text-sm font-semibold transition-colors whitespace-nowrap ${planCtaClass(plan.popular)}`}>
          {plan.cta}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="space-y-3">
        {FEATURE_GROUPS.map((group) => (
          <div key={group.group} className="overflow-hidden rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
            <div className="border-b border-[var(--easel-border)] bg-[var(--easel-bg-raised)] px-4 py-2.5">
              <span className="font-inter text-[10px] font-bold uppercase tracking-widest text-[var(--easel-text-muted)]">{group.group}</span>
            </div>
            <div className="divide-y divide-[var(--easel-border)]">
              {group.rows.map((row) => {
                const value = activePlan === 0 ? row.starter : activePlan === 1 ? row.creator : row.team;
                return (
                  <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="font-inter text-sm text-[var(--easel-text-muted)]">{row.label}</span>
                    <div className="shrink-0"><CellValueView value={value} featured={activePlan === 1} /></div>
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

function DesktopCompare() {
  return (
    <div className="hidden md:block">
      <div className="overflow-hidden rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
        <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr] border-b border-[var(--easel-border)] bg-[var(--easel-bg-raised)]">
          <div className="px-6 py-5" />
          {PLANS.map((plan) => (
            <div key={plan.name} className={`relative px-4 py-5 text-center ${plan.popular ? "border-x border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)]" : ""}`}>
              {plan.popular && <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-[var(--easel-accent)] px-2.5 py-1 font-inter text-[10px] font-semibold text-[var(--easel-accent-on)] whitespace-nowrap"><Star className="h-2.5 w-2.5" />Most popular</span>}
              <p className={`mb-1 font-inter text-sm font-semibold ${plan.popular ? "text-[var(--easel-accent-label)]" : "text-[var(--easel-text-muted)]"}`}>{plan.name}</p>
              <div className="mb-1 flex items-baseline justify-center gap-0.5"><span className="font-garamond text-2xl font-semibold text-[var(--easel-text)]">{plan.price}</span><span className="font-inter text-xs text-[var(--easel-text-muted)]">{plan.period}</span></div>
              <p className="mb-3 px-1 font-inter text-[11px] leading-snug text-[var(--easel-text-muted)]">{plan.description}</p>
              <Link to="/auth" className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-inter text-xs font-semibold transition-colors whitespace-nowrap ${planCtaClass(plan.popular)}`}>{plan.cta}</Link>
            </div>
          ))}
        </div>

        {FEATURE_GROUPS.map((group) => (
          <div key={group.group}>
            <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr] border-t border-[var(--easel-border)] bg-[var(--easel-bg-raised)]/70">
              <div className="col-span-1 px-6 py-2.5"><span className="font-inter text-[10px] font-bold uppercase tracking-widest text-[var(--easel-text-muted)]">{group.group}</span></div>
              <div className="border-x border-[rgba(142,228,186,0.16)] bg-[var(--easel-accent-dim)]" />
              <div />
            </div>
            {group.rows.map((row, rowIndex) => (
              <div key={row.label} className={`grid grid-cols-[1.8fr_1fr_1fr_1fr] items-center border-t border-[var(--easel-border)] transition-colors hover:bg-[var(--easel-bg-raised)] ${rowIndex % 2 ? "bg-[var(--easel-bg)]/55" : ""}`}>
                <div className="px-6 py-3.5"><span className={`font-inter text-sm ${row.emphasis ? "font-medium text-[var(--easel-text)]" : "text-[var(--easel-text-muted)]"}`}>{row.label}</span></div>
                {[row.starter, row.creator, row.team].map((value, planIndex) => (
                  <div key={planIndex} className={`flex items-center justify-center px-4 py-3.5 ${planIndex === 1 ? "border-x border-[rgba(142,228,186,0.16)] bg-[var(--easel-accent-dim)]" : ""}`}>
                    <CellValueView value={value} featured={planIndex === 1} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}

        <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr] border-t border-[var(--easel-border)] bg-[var(--easel-bg-raised)]/70">
          <div className="px-6 py-5" />
          {PLANS.map((plan) => (
            <div key={plan.name} className={`flex items-center justify-center px-4 py-5 ${plan.popular ? "border-x border-[rgba(142,228,186,0.16)] bg-[var(--easel-accent-dim)]" : ""}`}>
              <Link to="/auth" className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-inter text-xs font-semibold transition-colors whitespace-nowrap ${planCtaClass(plan.popular)}`}>{plan.cta}</Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PlanCompare() {
  return (
    <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-20 md:py-28">
      <div className="mx-auto max-w-5xl px-4 md:px-6">
        <div className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
          <span className="wk-label mb-3 block">Compare plans</span>
          <h2 className="mb-4 font-garamond text-3xl font-semibold leading-tight text-[var(--easel-text)] md:text-4xl">Pick the right plan for your workflow</h2>
          <p className="font-inter text-base leading-relaxed text-[var(--easel-text-muted)]">Every feature, side by side. Upgrade or downgrade anytime — no long-term commitment.</p>
        </div>
        <MobileCompare />
        <DesktopCompare />
        <div className="mt-8 text-center">
          <p className="font-inter text-sm text-[var(--easel-text-muted)]">All paid plans include a 14-day free trial. <Link to="/pricing" className="font-medium text-[var(--easel-accent-label)] transition-opacity hover:opacity-80">View detailed pricing →</Link></p>
        </div>
      </div>
    </section>
  );
}
