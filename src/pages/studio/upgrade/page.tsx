import { Link } from "react-router-dom";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import PlanBadge from "@/components/feature/PlanBadge";
import type { PlanTier } from "@/hooks/useSubscription";
import UpgradeHero from "./components/UpgradeHero";
import PlanComparisonTable from "./components/PlanComparisonTable";
import UpgradePlanCards from "./components/UpgradePlanCards";
import UpgradeFAQ from "./components/UpgradeFAQ";

export default function StudioUpgradePage() {
  const { organizationId } = useBrandConfig();
  const { effectivePlan, loading } = useSubscription(organizationId);

  return (
    <div className="min-h-screen bg-paper">
      {/* Breadcrumb */}
      <div className="px-8 pt-6 pb-0">
        <nav className="flex items-center gap-2 text-xs font-inter text-metadata-grey">
          <Link to="/studio" className="hover:text-ink-black transition-colors">Studio</Link>
          <span className="text-soft-grey">/</span>
          <span className="text-ink-black font-medium">Upgrade Plan</span>
        </nav>
      </div>

      <div className="px-8 py-8 max-w-6xl mx-auto">
        <UpgradeHero currentPlan={loading ? null : effectivePlan} />
        <UpgradePlanCards currentPlan={loading ? "starter" : effectivePlan} />
        <PlanComparisonTable currentPlan={loading ? "starter" : effectivePlan} />
        <UpgradeFAQ />
      </div>
    </div>
  );
}