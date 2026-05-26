import type { PlanTier } from "@/hooks/useSubscription";

const PLAN_STYLES: Record<PlanTier, string> = {
  starter: "bg-soft-grey/50 text-metadata-grey border-soft-grey",
  creator: "bg-easel-green/10 text-easel-green border-easel-green/30",
  team: "bg-wk-rust/10 text-wk-rust border-wk-rust/30",
  enterprise: "bg-wk-gold/10 text-wk-gold border-wk-gold/30",
};

const PLAN_LABELS: Record<PlanTier, string> = {
  starter: "Starter",
  creator: "Creator",
  team: "Team",
  enterprise: "Enterprise",
};

interface PlanBadgeProps {
  plan: PlanTier;
  size?: "sm" | "md";
}

export default function PlanBadge({ plan, size = "sm" }: PlanBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-inter font-medium whitespace-nowrap ${size === "sm" ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1"} ${PLAN_STYLES[plan]}`}
    >
      {PLAN_LABELS[plan]}
    </span>
  );
}