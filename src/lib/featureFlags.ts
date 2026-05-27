// Feature flags for controlled rollout and experimentation.
// Flags are persisted to localStorage for demo purposes but can be wired
// to Supabase studio_org_policies or a remote config service in production.

type FeatureFlag = {
  key: string;
  label: string;
  description: string;
  defaultValue: boolean;
  stage: "alpha" | "beta" | "ga" | "deprecated";
};

const FLAG_DEFINITIONS: FeatureFlag[] = [
  {
    key: "easel_design_library",
    label: "Design Library",
    description: "Enables the design library admin section with 20 schools and atom taxonomy.",
    defaultValue: true,
    stage: "beta",
  },
  {
    key: "easel_marketplace",
    label: "Specimen Marketplace",
    description: "Enables buying and selling of curator-approved design specimens.",
    defaultValue: false,
    stage: "alpha",
  },
  {
    key: "easel_ai_generation",
    label: "AI Generation",
    description: "Enables AI-powered asset generation from briefs and brand rulebooks.",
    defaultValue: true,
    stage: "beta",
  },
  {
    key: "easel_source_packs",
    label: "Source Packs",
    description: "Enables the content source pack builder and library.",
    defaultValue: true,
    stage: "beta",
  },
  {
    key: "easel_brand_rulebook",
    label: "Brand Rulebook",
    description: "Full brand strategy rulebook with AI context generation.",
    defaultValue: true,
    stage: "ga",
  },
  {
    key: "easel_export_svg",
    label: "SVG Export",
    description: "Enables high-fidelity SVG rendering pipeline for assets.",
    defaultValue: true,
    stage: "beta",
  },
  {
    key: "easel_template_directory",
    label: "Template Directory",
    description: "DNA-matched template directory with provenance specimens.",
    defaultValue: true,
    stage: "beta",
  },
  {
    key: "easel_review_queue",
    label: "Review Queue",
    description: "Approval queue with curator tools for generated assets.",
    defaultValue: true,
    stage: "ga",
  },
  {
    key: "easel_campaign_builder",
    label: "Campaign Builder",
    description: "Full campaign brief builder with strategy canvas.",
    defaultValue: true,
    stage: "beta",
  },
  {
    key: "easel_connectors",
    label: "Content Connectors",
    description: "WordPress and website scraping connectors for brand content ingestion.",
    defaultValue: false,
    stage: "alpha",
  },
  {
    key: "easel_learning_loop",
    label: "Learning Loop",
    description: "Per-brand editor telemetry and global bias-adjusted weight learning.",
    defaultValue: false,
    stage: "alpha",
  },
  {
    key: "easel_admin_composer",
    label: "Admin: Composer QA",
    description: "Test bench, shadow diffs, golden snapshots, and compatibility testing.",
    defaultValue: false,
    stage: "alpha",
  },
  {
    key: "easel_admin_rollout",
    label: "Admin: Runtime Rollout",
    description: "Phased rollout and decommission workflow for library versions.",
    defaultValue: false,
    stage: "alpha",
  },
  {
    key: "easel_admin_readiness",
    label: "Admin: System Readiness",
    description: "RC checklist, install validation, smoke tests, founder packet.",
    defaultValue: false,
    stage: "alpha",
  },
];

const STORAGE_KEY_PREFIX = "ff_easel_";

// ─── Public API ────────────────────────────────────────────────────

export function isFeatureEnabled(key: string): boolean {
  const flag = FLAG_DEFINITIONS.find((f) => f.key === key);
  const stored = localStorage.getItem(STORAGE_KEY_PREFIX + key);
  if (stored !== null) return stored === "true";
  return flag?.defaultValue ?? false;
}

export function setFeatureEnabled(key: string, value: boolean): void {
  localStorage.setItem(STORAGE_KEY_PREFIX + key, String(value));
}

export function resetFeatureFlag(key: string): void {
  localStorage.removeItem(STORAGE_KEY_PREFIX + key);
}

export function getAllFeatureFlags(): (FeatureFlag & { enabled: boolean })[] {
  return FLAG_DEFINITIONS.map((flag) => ({
    ...flag,
    enabled: isFeatureEnabled(flag.key),
  }));
}

export function getFeatureFlag(key: string): FeatureFlag | undefined {
  return FLAG_DEFINITIONS.find((f) => f.key === key);
}

export function getFlagsByStage(
  stage: FeatureFlag["stage"]
): (FeatureFlag & { enabled: boolean })[] {
  return getAllFeatureFlags().filter((f) => f.stage === stage);
}

// Enable all alpha flags for demo purposes
export function enableAllAlphaFlags(): void {
  FLAG_DEFINITIONS.filter((f) => f.stage === "alpha").forEach((f) =>
    setFeatureEnabled(f.key, true)
  );
}

// Full admin bypass for demo
export function enableAllFlags(): void {
  FLAG_DEFINITIONS.forEach((f) => setFeatureEnabled(f.key, true));
}

export function disableAllFlags(): void {
  FLAG_DEFINITIONS.forEach((f) => resetFeatureFlag(f.key));
}

// ─── React Hook ────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from "react";

export function useFeatureFlag(key: string): boolean {
  const [enabled, setEnabled] = useState(() => isFeatureEnabled(key));

  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_PREFIX + key) {
        setEnabled(e.newValue === "true");
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [key]);

  return enabled;
}

export function useAllFeatureFlags(): (FeatureFlag & { enabled: boolean })[] {
  const [flags, setFlags] = useState(() => getAllFeatureFlags());

  const refresh = useCallback(() => {
    setFlags(getAllFeatureFlags());
  }, []);

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [refresh]);

  return flags;
}