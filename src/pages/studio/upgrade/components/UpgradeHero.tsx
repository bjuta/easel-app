import PlanBadge from "@/components/feature/PlanBadge";
import type { PlanTier } from "@/hooks/useSubscription";
import { Zap } from "lucide-react";

interface UpgradeHeroProps {
  currentPlan: PlanTier | null;
}

export default function UpgradeHero({ currentPlan }: UpgradeHeroProps) {
  return (
    <div className="mb-10 text-center">
      <div className="inline-flex items-center gap-2 bg-wk-rust/8 text-wk-rust rounded-full px-4 py-1.5 text-xs font-inter font-medium mb-5">
        <Zap className="w-3.5 h-3.5" />
        Unlock Your Full Creative Potential
      </div>
      <h1 className="font-garamond text-4xl font-semibold text-ink-black mb-3 leading-tight">
        Choose the right plan<br />for your workflow
      </h1>
      <p className="font-inter text-sm text-metadata-grey max-w-lg mx-auto leading-relaxed">
        From solo creators to enterprise teams — every tier gives you more power
        to produce, approve, and publish standout content at scale.
      </p>
      {currentPlan && (
        <div className="mt-5 inline-flex items-center gap-2 bg-paper border border-soft-grey rounded-full px-4 py-2 text-xs font-inter text-metadata-grey">
          You&apos;re currently on
          <PlanBadge plan={currentPlan} size="sm" />
        </div>
      )}
    </div>
  );
}