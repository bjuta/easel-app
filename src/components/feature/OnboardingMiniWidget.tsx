import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Building2,
  Radio,
  Sparkles,
  X,
} from "lucide-react";
import { easelClient } from "@/lib/easel-api";
import { supabase } from "@/lib/supabase";

interface OnboardingProgress {
  hasOrg: boolean;
  hasSource: boolean;
  hasAsset: boolean;
}

export default function OnboardingMiniWidget() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/studio/admin");

  const [expanded, setExpanded] = useState(false);
  const [progress, setProgress] = useState<OnboardingProgress>({
    hasOrg: false,
    hasSource: false,
    hasAsset: false,
  });
  const [onboardingCompleted, setOnboardingCompleted] = useState(true);
  const [skipped, setSkipped] = useState(() => {
    return localStorage.getItem("easel_onboarding_skipped") === "true";
  });
  const [loading, setLoading] = useState(true);

  // Listen for resume events from settings page
  useEffect(() => {
    const handler = () => {
      setSkipped(false);
    };
    window.addEventListener("easel-onboarding-resume", handler);
    return () => window.removeEventListener("easel-onboarding-resume", handler);
  }, []);

  const fetchProgress = useCallback(async () => {
    const currentUser = await easelClient.getCurrentUser();
    if (!currentUser) {
      setLoading(false);
      return;
    }

    // Check profile flag
    const { data: profileData } = await easelClient.list<{ onboarding_completed: boolean }>(
      "profiles",
      { eq: { id: currentUser.id }, limit: 1 }
    );

    if (profileData[0]?.onboarding_completed) {
      setOnboardingCompleted(true);
      setLoading(false);
      return;
    }
    setOnboardingCompleted(false);

    // Get user's organizations
    const { data: memberships } = await easelClient.list<{ organization_id: number }>(
      "studio_organization_members",
      { eq: { user_id: currentUser.id }, limit: 1 }
    );

    const orgId = memberships?.[0]?.organization_id;
    const hasOrg = !!orgId;

    let hasSource = false;
    let hasAsset = false;

    if (orgId) {
      const { count: sourceCount } = await easelClient.list<{ id: number }>(
        "studio_connectors",
        { eq: { organization_id: orgId }, limit: 1 }
      );
      hasSource = (sourceCount || 0) > 0;

      const { count: assetCount } = await easelClient.list<{ id: number }>(
        "studio_assets",
        { eq: { organization_id: orgId }, limit: 1 }
      );
      hasAsset = (assetCount || 0) > 0;
    }

    setProgress({ hasOrg, hasSource, hasAsset });
    setLoading(false);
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

  const handleSkip = () => {
    localStorage.setItem("easel_onboarding_skipped", "true");
    setSkipped(true);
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

  const leftPosition = isAdminRoute ? "0px" : "56px";

  return (
    <div
      className={`fixed top-28 z-50 transition-all duration-300 ease-out ${
        expanded ? "translate-x-0" : "-translate-x-[calc(100%-40px)]"
      }`}
      style={{ left: leftPosition }}
    >
      <div className="flex items-start">
        {/* Expanded panel */}
        <div className="w-56 bg-white border border-soft-grey rounded-r-lg shadow-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-soft-grey flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-black font-inter">
              Getting started
            </span>
            <span className="text-[11px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full">
              {doneCount}/3
            </span>
          </div>

          <div className="px-3 py-3 space-y-2">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <Link
                  key={step.label}
                  to={step.path}
                  onClick={() => setExpanded(false)}
                  className="flex items-center gap-2.5 p-2 rounded-md hover:bg-paper transition-colors group"
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      step.done
                        ? "bg-easel-green text-white"
                        : "bg-soft-grey/40 text-metadata-grey"
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Icon className="w-3 h-3" />
                    )}
                  </div>
                  <span
                    className={`text-xs font-medium font-inter ${
                      step.done ? "text-easel-green line-through opacity-70" : "text-ink-black"
                    }`}
                  >
                    {step.label}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Progress bar */}
          <div className="px-4 pb-2">
            <div className="w-full bg-soft-grey rounded-full h-1">
              <div
                className="bg-easel-green h-1 rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Skip action */}
          <div className="px-4 pb-3 pt-1 border-t border-soft-grey flex items-center justify-between">
            <button
              onClick={handleSkip}
              className="text-[11px] text-metadata-grey hover:text-ink-black transition-colors font-inter"
            >
              Skip for now
            </button>
            <button
              onClick={() => setExpanded(false)}
              className="text-metadata-grey hover:text-ink-black transition-colors p-0.5"
              aria-label="Collapse onboarding checklist"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Collapsed trigger */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 ml-0 w-10 h-10 bg-white border border-soft-grey border-l-0 rounded-r-lg shadow-md flex flex-col items-center justify-center gap-0.5 hover:bg-paper transition-colors cursor-pointer"
          aria-label={expanded ? "Collapse onboarding checklist" : "Expand onboarding checklist"}
        >
          {expanded ? (
            <ChevronLeft className="w-4 h-4 text-metadata-grey" />
          ) : (
            <>
              <ChevronRight className="w-4 h-4 text-metadata-grey" />
              <div className="relative w-4 h-4">
                <svg className="w-4 h-4 -rotate-90" viewBox="0 0 16 16">
                  <circle
                    cx="8"
                    cy="8"
                    r="6"
                    fill="none"
                    stroke="#eaeaea"
                    strokeWidth="2"
                  />
                  <circle
                    cx="8"
                    cy="8"
                    r="6"
                    fill="none"
                    stroke="#4a7c59"
                    strokeWidth="2"
                    strokeDasharray={`${pct * 0.377} 37.7`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-easel-green">
                  {doneCount}
                </span>
              </div>
            </>
          )}
        </button>
      </div>
    </div>
  );
}