import { Check, Minus } from "lucide-react";
import type { PlanTier } from "@/hooks/useSubscription";

interface FeatureRow {
  category: string;
  features: {
    label: string;
    starter: boolean | string;
    creator: boolean | string;
    team: boolean | string;
    enterprise: boolean | string;
  }[];
}

const TABLE_DATA: FeatureRow[] = [
  {
    category: "Creation",
    features: [
      {
        label: "Assets per month",
        starter: "5",
        creator: "Unlimited",
        team: "Unlimited",
        enterprise: "Unlimited",
      },
      {
        label: "Feed & Story formats",
        starter: true,
        creator: true,
        team: true,
        enterprise: true,
      },
      {
        label: "Reel & Carousel formats",
        starter: false,
        creator: true,
        team: true,
        enterprise: true,
      },
      {
        label: "Campaign packs",
        starter: false,
        creator: true,
        team: true,
        enterprise: true,
      },
      {
        label: "Version history",
        starter: false,
        creator: true,
        team: true,
        enterprise: true,
      },
    ],
  },
  {
    category: "Export & Quality",
    features: [
      {
        label: "High-quality export",
        starter: false,
        creator: true,
        team: true,
        enterprise: true,
      },
      {
        label: "Watermark-free exports",
        starter: false,
        creator: true,
        team: true,
        enterprise: true,
      },
    ],
  },
  {
    category: "AI & Automation",
    features: [
      {
        label: "AI copy generation",
        starter: false,
        creator: true,
        team: true,
        enterprise: true,
      },
    ],
  },
  {
    category: "Brand & Identity",
    features: [
      {
        label: "Brand kits",
        starter: "0",
        creator: "1",
        team: "Unlimited",
        enterprise: "Unlimited",
      },
      {
        label: "Custom brand packs",
        starter: false,
        creator: false,
        team: true,
        enterprise: true,
      },
    ],
  },
  {
    category: "Team & Collaboration",
    features: [
      {
        label: "Team members",
        starter: "1",
        creator: "1",
        team: "Up to 5",
        enterprise: "Up to 20",
      },
      {
        label: "Invite team members",
        starter: false,
        creator: false,
        team: true,
        enterprise: true,
      },
      {
        label: "Approval workflows",
        starter: false,
        creator: false,
        team: true,
        enterprise: true,
      },
      {
        label: "Real-time notifications",
        starter: false,
        creator: false,
        team: true,
        enterprise: true,
      },
      {
        label: "Organization management",
        starter: false,
        creator: false,
        team: true,
        enterprise: true,
      },
    ],
  },
  {
    category: "Support",
    features: [
      {
        label: "Community support",
        starter: true,
        creator: true,
        team: true,
        enterprise: true,
      },
      {
        label: "Email support",
        starter: false,
        creator: true,
        team: true,
        enterprise: true,
      },
      {
        label: "Priority support",
        starter: false,
        creator: false,
        team: false,
        enterprise: true,
      },
      {
        label: "Dedicated account manager",
        starter: false,
        creator: false,
        team: false,
        enterprise: true,
      },
      {
        label: "SLA guarantee",
        starter: false,
        creator: false,
        team: false,
        enterprise: true,
      },
    ],
  },
];

const PLAN_LABELS: Record<PlanTier, string> = {
  starter: "Starter",
  creator: "Creator",
  team: "Team",
  enterprise: "Enterprise",
};

const PLAN_HEADER_STYLES: Record<PlanTier, string> = {
  starter: "text-metadata-grey",
  creator: "text-easel-green",
  team: "text-wk-rust",
  enterprise: "text-wk-gold",
};

const TIERS: PlanTier[] = ["starter", "creator", "team", "enterprise"];

interface PlanComparisonTableProps {
  currentPlan: PlanTier;
}

function CellValue({ value, isCurrent }: { value: boolean | string; isCurrent: boolean }) {
  if (typeof value === "boolean") {
    return value ? (
      <span className={`flex items-center justify-center w-5 h-5 rounded-full mx-auto ${isCurrent ? "bg-easel-green/15 text-easel-green" : "bg-easel-green/10 text-easel-green"}`}>
        <Check className="w-3 h-3" />
      </span>
    ) : (
      <span className="flex items-center justify-center w-5 h-5 mx-auto">
        <Minus className="w-3.5 h-3.5 text-soft-grey" />
      </span>
    );
  }
  return (
    <span className={`text-xs font-inter font-medium ${isCurrent ? "text-ink-black" : "text-metadata-grey"}`}>
      {value}
    </span>
  );
}

export default function PlanComparisonTable({ currentPlan }: PlanComparisonTableProps) {
  return (
    <div className="mb-14">
      <h2 className="font-garamond text-2xl font-semibold text-ink-black mb-1 text-center">
        Full feature comparison
      </h2>
      <p className="text-xs font-inter text-metadata-grey text-center mb-8">
        See exactly what each plan includes, side by side.
      </p>

      <div className="rounded-2xl border border-soft-grey overflow-hidden">
        {/* Header row */}
        <div className="grid grid-cols-5 bg-paper/80 border-b border-soft-grey">
          <div className="col-span-1 px-5 py-4 text-xs font-inter font-semibold text-metadata-grey uppercase tracking-wide">
            Feature
          </div>
          {TIERS.map((tier) => {
            const isCurrent = tier === currentPlan;
            return (
              <div
                key={tier}
                className={`col-span-1 px-4 py-4 text-center ${isCurrent ? "bg-easel-green/5" : ""}`}
              >
                <span className={`text-sm font-inter font-bold ${PLAN_HEADER_STYLES[tier]}`}>
                  {PLAN_LABELS[tier]}
                </span>
                {isCurrent && (
                  <div className="text-[10px] font-inter text-easel-green mt-0.5">
                    ← Current
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Feature groups */}
        {TABLE_DATA.map((group, gi) => (
          <div key={group.category}>
            {/* Category header */}
            <div className="grid grid-cols-5 bg-ink-black/3 border-b border-soft-grey">
              <div className="col-span-5 px-5 py-2.5">
                <span className="text-[11px] font-inter font-semibold text-metadata-grey uppercase tracking-widest">
                  {group.category}
                </span>
              </div>
            </div>

            {/* Feature rows */}
            {group.features.map((feature, fi) => {
              const isLast =
                fi === group.features.length - 1 && gi === TABLE_DATA.length - 1;
              return (
                <div
                  key={feature.label}
                  className={`grid grid-cols-5 ${!isLast ? "border-b border-soft-grey/60" : ""} hover:bg-paper/60 transition-colors`}
                >
                  <div className="col-span-1 px-5 py-3 flex items-center">
                    <span className="text-xs font-inter text-ink-black">{feature.label}</span>
                  </div>
                  {TIERS.map((tier) => {
                    const isCurrent = tier === currentPlan;
                    return (
                      <div
                        key={tier}
                        className={`col-span-1 px-4 py-3 flex items-center justify-center ${isCurrent ? "bg-easel-green/5" : ""}`}
                      >
                        <CellValue value={feature[tier]} isCurrent={isCurrent} />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}