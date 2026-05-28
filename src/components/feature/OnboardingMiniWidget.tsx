import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Building2,
  Radio,
  Sparkles,
  X,
  ArrowRight,
} from "lucide-react";
import { easelClient, OrganizationService } from "@/lib/easel-api";
import { supabase } from "@/lib/supabase";

interface OnboardingProgress {
  hasOrg: boolean;
  hasSource: boolean;
  hasAsset: boolean;
}

function broadcastProgress(incomplete: boolean) {
  window.dispatchEvent(
    new CustomEvent("easel-onboarding-progress", {
      detail: { incomplete },
    }),
  );
}

export default function OnboardingMiniWidget() {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<OnboardingProgress>({
    hasOrg: false,
    hasSource: false,
    hasAsset: false,
  });
  const [onboardingCompleted, setOnboardingCompleted] = useState(true);
  const [skipped, setSkipped] = useState(() => {
    return localStorage.getItem("easel_onboarding_skipped") === "true";
  });
  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem("easel_onboarding_dismissed") === "true";
  });
  const [loading, setLoading] = useState(true);

  // Listen for resume events from settings page
  useEffect(() => {
    const handler = () => {
      setSkipped(false);
      setDismissed(false);
      localStorage.removeItem("easel_onboarding_skipped");
      localStorage.removeItem("easel_onboarding_dismissed");
      setOpen(true);
    };
    window.addEventListener("easel-onboarding-resume", handler);
    return () => window.removeEventListener("easel-onboarding-resume", handler);
  }, []);

  // Listen for open events from the nav bar
  useEffect(() => {
    const handler = () => {
      setDismissed(false);
      localStorage.removeItem("easel_onboarding_dismissed");
      setOpen(true);
    };
    window.addEventListener("easel-onboarding-open", handler);
    return () => window.removeEventListener("easel-onboarding-open", handler);
  }, []);

  const fetchProgress = useCallback(async () => {
    const currentUser = await easelClient.getCurrentUser();
    if (!currentUser) {
      setLoading(false);
      return;
    }

    setOnboardingCompleted(false);
    const { data: orgs } = await OrganizationService.getOrganizations();
    const orgId = orgs?.[0]?.id;
    const hasOrg = !!orgId;

    let hasSource = false;
    let hasAsset = false;

    if (orgId) {
      const { count: sourceCount } = await easelClient.list<{ id: number }>(
        "studio_connectors",
        { eq: { organization_id: orgId }, limit: 1 },
      );
      hasSource = (sourceCount || 0) > 0;

      const { count: assetCount } = await easelClient.list<{ id: number }>(
        "studio_assets",
        { eq: { organization_id: orgId }, limit: 1 },
      );
      hasAsset = (assetCount || 0) > 0;
    }

    const newProgress = { hasOrg, hasSource, hasAsset };
    setProgress(newProgress);
    setLoading(false);

    const allDone = hasOrg && hasSource && hasAsset;
    if (allDone) {
      setOnboardingCompleted(true);
      localStorage.setItem("easel_onboarding_completed", "true");
    }
    broadcastProgress(!allDone);
  }, []);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  // Listen for realtime asset/connector changes to refresh progress
  useEffect(() => {
    const channel = supabase
      .channel("onboarding-mini-widget")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "studio_assets" },
        () => fetchProgress(),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "studio_connectors" },
        () => fetchProgress(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchProgress]);

  // Auto-open modal when onboarding is incomplete and not dismissed/skipped
  useEffect(() => {
    if (loading || onboardingCompleted || skipped) return;
    if (!dismissed) {
      const t = setTimeout(() => setOpen(true), 800);
      return () => clearTimeout(t);
    }
  }, [loading, onboardingCompleted, skipped, dismissed]);

  // Escape key closes modal
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        handleDismiss();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  const handleDismiss = () => {
    localStorage.setItem("easel_onboarding_dismissed", "true");
    setDismissed(true);
    setOpen(false);
  };

  const handleSkip = () => {
    localStorage.setItem("easel_onboarding_skipped", "true");
    localStorage.setItem("easel_onboarding_dismissed", "true");
    setSkipped(true);
    setDismissed(true);
    setOpen(false);
  };

  if (loading || onboardingCompleted || skipped) return null;

  const steps = [
    {
      label: "Create org",
      done: progress.hasOrg,
      path: "/studio/organizations",
      icon: Building2,
    },
    {
      label: "Connect source",
      done: progress.hasSource,
      path: "/studio/brand-sources",
      icon: Radio,
    },
    {
      label: "Build first asset",
      done: progress.hasAsset,
      path: "/studio/editor",
      icon: Sparkles,
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const pct = Math.round((doneCount / steps.length) * 100);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/25 backdrop-blur-sm"
      onClick={handleDismiss}
    >
      <div
        className="w-full max-w-sm bg-white rounded-xl border border-soft-grey shadow-xl overflow-hidden animate-scale-in-soft"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-soft-grey flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-ink-black font-inter">
              Getting started
            </span>
            <span className="text-[11px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full">
              {doneCount}/3
            </span>
          </div>
          <button
            onClick={handleDismiss}
            className="text-metadata-grey hover:text-ink-black transition-colors p-1 rounded-md hover:bg-soft-grey/30"
            aria-label="Close onboarding modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Steps */}
        <div className="px-5 py-4 space-y-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <Link
                key={step.label}
                to={step.path}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-paper transition-colors group"
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    step.done
                      ? "bg-easel-green text-white"
                      : "bg-soft-grey/40 text-metadata-grey"
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <span
                    className={`text-sm font-medium font-inter ${
                      step.done
                        ? "text-easel-green line-through opacity-70"
                        : "text-ink-black"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {!step.done && (
                  <ArrowRight className="w-3.5 h-3.5 text-metadata-grey opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Progress bar */}
        <div className="px-5 pb-2">
          <div className="w-full bg-soft-grey rounded-full h-1.5">
            <div
              className="bg-easel-green h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-soft-grey flex items-center justify-between">
          <button
            onClick={handleSkip}
            className="text-xs text-metadata-grey hover:text-ink-black transition-colors font-inter"
          >
            Skip for now
          </button>
          <span className="text-[11px] text-metadata-grey/60 font-inter">
            {doneCount === 0
              ? "Let’s get you set up"
              : `${doneCount} of ${steps.length} complete`}
          </span>
        </div>
      </div>
    </div>
  );
}