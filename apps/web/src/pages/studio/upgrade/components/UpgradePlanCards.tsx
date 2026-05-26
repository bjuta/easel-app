import { useNavigate } from "react-router-dom";
import type { PlanTier } from "@/hooks/useSubscription";
import { Check, Zap, Users, Building2, Crown } from "lucide-react";

interface Plan {
  tier: PlanTier;
  name: string;
  price: string;
  period: string;
  description: string;
  icon: React.ElementType;
  iconColor: string;
  accentBg: string;
  highlights: string[];
  cta: string;
  featured?: boolean;
}

const PLANS: Plan[] = [
  {
    tier: "starter",
    name: "Starter",
    price: "Free",
    period: "",
    description: "Explore the basics. Perfect for side projects.",
    icon: Zap,
    iconColor: "text-metadata-grey",
    accentBg: "bg-soft-grey/30",
    highlights: [
      "5 assets per month",
      "Feed & Story formats",
      "1 user only",
      "Standard export quality",
      "Watermarked exports",
    ],
    cta: "Current plan",
  },
  {
    tier: "creator",
    name: "Creator",
    price: "$19",
    period: "/mo",
    description: "Unlimited creation for solo professionals.",
    icon: Crown,
    iconColor: "text-easel-green",
    accentBg: "bg-easel-green/8",
    highlights: [
      "Unlimited assets",
      "All formats (Feed, Story, Reel, Carousel)",
      "AI copy generation",
      "High-quality export, no watermark",
      "1 brand kit",
      "Version history",
      "Campaign packs",
    ],
    cta: "Upgrade to Creator",
    featured: true,
  },
  {
    tier: "team",
    name: "Team",
    price: "$49",
    period: "/mo",
    description: "Built for collaborative creative teams.",
    icon: Users,
    iconColor: "text-wk-rust",
    accentBg: "bg-wk-rust/8",
    highlights: [
      "Everything in Creator",
      "Up to 5 team members",
      "Approval workflows",
      "Real-time notifications",
      "Unlimited brand kits",
      "Org management",
    ],
    cta: "Upgrade to Team",
  },
  {
    tier: "enterprise",
    name: "Enterprise",
    price: "$129",
    period: "/mo",
    description: "Scale across large teams and brands.",
    icon: Building2,
    iconColor: "text-wk-gold",
    accentBg: "bg-wk-gold/8",
    highlights: [
      "Everything in Team",
      "Up to 20 team members",
      "Priority support",
      "Custom brand onboarding",
      "SLA guarantee",
      "Dedicated account manager",
    ],
    cta: "Upgrade to Enterprise",
  },
];

interface UpgradePlanCardsProps {
  currentPlan: PlanTier;
}

const TIER_ORDER: PlanTier[] = ["starter", "creator", "team", "enterprise"];

export default function UpgradePlanCards({ currentPlan }: UpgradePlanCardsProps) {
  const navigate = useNavigate();
  const currentIdx = TIER_ORDER.indexOf(currentPlan);

  function handleCTA(tier: PlanTier) {
    if (tier === currentPlan) return;
    if (tier === "starter") return;
    navigate(`/studio/checkout?plan=${tier}&billing=annual`);
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-14">
      {PLANS.map((plan) => {
        const planIdx = TIER_ORDER.indexOf(plan.tier);
        const isCurrent = plan.tier === currentPlan;
        const isDowngrade = planIdx < currentIdx;
        const Icon = plan.icon;

        return (
          <div
            key={plan.tier}
            className={`relative rounded-2xl border flex flex-col overflow-hidden transition-all ${
              plan.featured
                ? "border-easel-green ring-2 ring-easel-green/20"
                : isCurrent
                ? "border-ink-black/20"
                : "border-soft-grey"
            }`}
          >
            {plan.featured && (
              <div className="bg-easel-green text-white text-[11px] font-inter font-semibold text-center py-1.5 tracking-wide">
                MOST POPULAR
              </div>
            )}

            <div className={`p-5 flex-1 flex flex-col ${plan.accentBg}`}>
              <div className={`w-9 h-9 flex items-center justify-center rounded-xl border bg-white mb-4 ${isCurrent ? "border-soft-grey" : "border-soft-grey"}`}>
                <Icon className={`w-4.5 h-4.5 ${plan.iconColor}`} style={{ width: 18, height: 18 }} />
              </div>

              <h3 className="font-garamond text-lg font-semibold text-ink-black mb-0.5">
                {plan.name}
              </h3>
              <p className="text-[11px] font-inter text-metadata-grey mb-4 leading-relaxed">
                {plan.description}
              </p>

              <div className="mb-5 flex items-baseline gap-1">
                <span className="font-garamond text-3xl font-semibold text-ink-black">
                  {plan.price}
                </span>
                {plan.period && (
                  <span className="text-xs font-inter text-metadata-grey">{plan.period}</span>
                )}
              </div>

              <ul className="space-y-2 mb-6 flex-1">
                {plan.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2 text-xs font-inter text-ink-black">
                    <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-easel-green" />
                    {h}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleCTA(plan.tier)}
                disabled={isCurrent || isDowngrade}
                className={`w-full py-2.5 rounded-xl text-xs font-inter font-semibold transition-all whitespace-nowrap ${
                  isCurrent
                    ? "bg-soft-grey text-metadata-grey cursor-default"
                    : isDowngrade
                    ? "bg-soft-grey/50 text-metadata-grey/60 cursor-not-allowed"
                    : plan.featured
                    ? "bg-easel-green text-white hover:bg-easel-green/90"
                    : "bg-ink-black text-white hover:bg-ink-black/80"
                }`}
              >
                {isCurrent ? "Current Plan" : isDowngrade ? "Downgrade" : plan.cta}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}