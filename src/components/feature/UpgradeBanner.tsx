import { Link } from "react-router-dom";
import { ArrowRight, Crown } from "lucide-react";

interface UpgradeBannerProps {
  feature: string;
  requiredPlan: string;
  currentPlan: string;
  compact?: boolean;
}

export default function UpgradeBanner({
  feature,
  requiredPlan,
  currentPlan,
  compact = false,
}: UpgradeBannerProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-wk-rust/5 border border-wk-rust/20 rounded-lg">
        <Crown className="w-3.5 h-3.5 text-wk-rust shrink-0" />
        <p className="text-[11px] text-wk-rust font-inter">
          {feature} requires {requiredPlan}.{" "}
          <Link
            to="/studio/upgrade"
            className="font-medium underline hover:no-underline"
          >
            Upgrade
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 bg-wk-rust/5 border border-wk-rust/20 rounded-xl flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-wk-rust/10 flex items-center justify-center shrink-0">
        <Crown className="w-4 h-4 text-wk-rust" />
      </div>
      <div className="flex-1">
        <h3 className="text-sm font-inter font-medium text-wk-rust mb-1">
          Upgrade to {requiredPlan}
        </h3>
        <p className="text-xs text-wk-rust/70 font-inter mb-3">
          {feature} is not available on your {currentPlan} plan. Upgrade to
          unlock it.
        </p>
        <Link
          to="/studio/upgrade"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-wk-rust text-white rounded-md text-xs font-inter font-medium hover:bg-wk-rust-deep transition-colors whitespace-nowrap"
        >
          View Plans
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}