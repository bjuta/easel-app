import { useEffect, useState, useCallback } from "react";
import { easelClient } from "@/lib/easel-api";

export type PlanTier = "starter" | "creator" | "team" | "enterprise";
const PLAN_HIERARCHY: PlanTier[] = ["starter", "creator", "team", "enterprise"];

export interface SubscriptionState {
  plan: PlanTier;
  effectivePlan: PlanTier;
  isActive: boolean;
  isExpired: boolean;
  loading: boolean;
  maxAssetsPerMonth: number;
  maxTeamMembers: number;
  maxBrandConfigs: number;
  allowedFormats: string[];
  canUseAI: boolean;
  canUseApprovalWorkflows: boolean;
  canUseHighQualityExport: boolean;
  canRemoveWatermark: boolean;
  canUseAllFormats: boolean;
  canUseCampaignPacks: boolean;
  canUseVersionHistory: boolean;
  canUseRealTimeNotifications: boolean;
  canInviteTeam: boolean;
  canUseBrandConfigs: boolean;
  assetsCreatedThisMonth: number;
  teamMemberCount: number;
  brandConfigCount: number;
  hasReachedAssetLimit: boolean;
  hasReachedTeamLimit: boolean;
  hasReachedBrandConfigLimit: boolean;
}

const PLAN_CONFIG: Record<
  PlanTier,
  Omit<
    SubscriptionState,
    | "plan"
    | "effectivePlan"
    | "isActive"
    | "isExpired"
    | "loading"
    | "assetsCreatedThisMonth"
    | "teamMemberCount"
    | "brandConfigCount"
    | "hasReachedAssetLimit"
    | "hasReachedTeamLimit"
    | "hasReachedBrandConfigLimit"
  >
> = {
  starter: {
    maxAssetsPerMonth: 5,
    maxTeamMembers: 1,
    maxBrandConfigs: 0,
    allowedFormats: ["feed", "story"],
    canUseAI: false,
    canUseApprovalWorkflows: false,
    canUseHighQualityExport: false,
    canRemoveWatermark: false,
    canUseAllFormats: false,
    canUseCampaignPacks: false,
    canUseVersionHistory: false,
    canUseRealTimeNotifications: false,
    canInviteTeam: false,
    canUseBrandConfigs: false,
  },
  creator: {
    maxAssetsPerMonth: -1,
    maxTeamMembers: 1,
    maxBrandConfigs: 1,
    allowedFormats: ["feed", "story", "carousel", "reel"],
    canUseAI: true,
    canUseApprovalWorkflows: false,
    canUseHighQualityExport: true,
    canRemoveWatermark: true,
    canUseAllFormats: true,
    canUseCampaignPacks: true,
    canUseVersionHistory: true,
    canUseRealTimeNotifications: false,
    canInviteTeam: false,
    canUseBrandConfigs: true,
  },
  team: {
    maxAssetsPerMonth: -1,
    maxTeamMembers: 5,
    maxBrandConfigs: -1,
    allowedFormats: ["feed", "story", "carousel", "reel"],
    canUseAI: true,
    canUseApprovalWorkflows: true,
    canUseHighQualityExport: true,
    canRemoveWatermark: true,
    canUseAllFormats: true,
    canUseCampaignPacks: true,
    canUseVersionHistory: true,
    canUseRealTimeNotifications: true,
    canInviteTeam: true,
    canUseBrandConfigs: true,
  },
  enterprise: {
    maxAssetsPerMonth: -1,
    maxTeamMembers: 20,
    maxBrandConfigs: -1,
    allowedFormats: ["feed", "story", "carousel", "reel"],
    canUseAI: true,
    canUseApprovalWorkflows: true,
    canUseHighQualityExport: true,
    canRemoveWatermark: true,
    canUseAllFormats: true,
    canUseCampaignPacks: true,
    canUseVersionHistory: true,
    canUseRealTimeNotifications: true,
    canInviteTeam: true,
    canUseBrandConfigs: true,
  },
};

export function normalizePlan(plan: string | null | undefined): PlanTier {
  if (!plan) return "starter";
  const p = plan.toLowerCase().trim();
  if (p === "free") return "starter";
  if (["starter", "creator", "team", "enterprise"].includes(p)) return p as PlanTier;
  return "starter";
}

export function hasPlanAtLeast(currentPlan: PlanTier, requiredPlan: PlanTier): boolean {
  return PLAN_HIERARCHY.indexOf(currentPlan) >= PLAN_HIERARCHY.indexOf(requiredPlan);
}

export function useSubscription(organizationId?: number | null) {
  const [state, setState] = useState<SubscriptionState>({
    plan: "starter",
    effectivePlan: "starter",
    isActive: true,
    isExpired: false,
    loading: true,
    ...PLAN_CONFIG.starter,
    assetsCreatedThisMonth: 0,
    teamMemberCount: 0,
    brandConfigCount: 0,
    hasReachedAssetLimit: false,
    hasReachedTeamLimit: false,
    hasReachedBrandConfigLimit: false,
  });

  const fetchSubscription = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));

    const currentUser = await easelClient.getCurrentUser();
    const userId = currentUser?.id;

    let userPlan: PlanTier = "starter";
    let userStatus = "active";
    let userExpiresAt: Date | null = null;

    if (userId) {
      const { data: profileData } = await easelClient.list<{
        plan: string;
        plan_status: string;
        plan_expires_at: string | null;
      }>("profiles", { eq: { id: userId }, limit: 1 });
      const profile = profileData[0];

      if (profile) {
        userPlan = normalizePlan(profile.plan);
        userStatus = profile.plan_status || "active";
        userExpiresAt = profile.plan_expires_at ? new Date(profile.plan_expires_at) : null;
      }
    }

    let orgPlan: PlanTier | null = null;
    let orgStatus = "active";
    let orgExpiresAt: Date | null = null;

    if (organizationId) {
      const { data: orgData } = await easelClient.list<{
        plan: string;
        plan_status: string;
        plan_expires_at: string | null;
      }>("studio_organizations", { eq: { id: organizationId }, limit: 1 });
      const org = orgData[0];

      if (org) {
        orgPlan = normalizePlan(org.plan);
        orgStatus = org.plan_status || "active";
        orgExpiresAt = org.plan_expires_at ? new Date(org.plan_expires_at) : null;
      }
    }

    const effectivePlan = orgPlan || userPlan;
    const now = new Date();
    const isExpired = !!(
      (orgPlan && orgExpiresAt && orgExpiresAt < now) ||
      (!orgPlan && userExpiresAt && userExpiresAt < now)
    );
    const isActive = isExpired
      ? false
      : orgPlan
        ? orgStatus === "active"
        : userStatus === "active";

    const config = PLAN_CONFIG[effectivePlan];

    let assetsCreatedThisMonth = 0;
    let teamMemberCount = 0;
    let brandConfigCount = 0;

    if (organizationId) {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      const { count: assetCount } = await easelClient.list<{ id: number }>(
        "studio_assets",
        { eq: { organization_id: organizationId }, limit: 1 }
      );
      assetsCreatedThisMonth = assetCount || 0;

      const { count: memberCount } = await easelClient.list<{ id: number }>(
        "studio_organization_members",
        { eq: { organization_id: organizationId, status: "active" }, limit: 1 }
      );
      teamMemberCount = memberCount || 0;

      const { count: brandCount } = await easelClient.list<{ id: number }>(
        "studio_brand_configs",
        { eq: { organization_id: organizationId }, limit: 1 }
      );
      brandConfigCount = brandCount || 0;
    }

    const maxAssets = config.maxAssetsPerMonth;
    const hasReachedAssetLimit = maxAssets >= 0 && assetsCreatedThisMonth >= maxAssets;
    const maxTeam = config.maxTeamMembers;
    const hasReachedTeamLimit = maxTeam >= 0 && teamMemberCount >= maxTeam;
    const maxBrand = config.maxBrandConfigs;
    const hasReachedBrandConfigLimit = maxBrand >= 0 && brandConfigCount >= maxBrand;

    setState({
      plan: userPlan,
      effectivePlan,
      isActive,
      isExpired,
      loading: false,
      ...config,
      assetsCreatedThisMonth,
      teamMemberCount,
      brandConfigCount,
      hasReachedAssetLimit,
      hasReachedTeamLimit,
      hasReachedBrandConfigLimit,
    });
  }, [organizationId]);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  return { ...state, refresh: fetchSubscription };
}
