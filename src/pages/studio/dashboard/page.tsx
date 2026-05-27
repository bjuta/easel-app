import { useEffect, useState, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Image,
  FileText,
  BarChart3,
  Users,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  FolderOpen,
  PackageOpen,
  Layers,
  FileBarChart,
  BookOpen,
  Building2,
  Calendar,
  Radio,
  Loader2,
  Crown,
  Rocket,
  ClipboardList,
  X,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useWorkspacePreset } from "@/hooks/useWorkspacePreset";
import WorkspacePresetSelector from "@/components/feature/WorkspacePresetSelector";
import PlanBadge from "@/components/feature/PlanBadge";
import UpgradeBanner from "@/components/feature/UpgradeBanner";
import ConfettiCelebration from "@/components/feature/ConfettiCelebration";
import PresenceWidget from "./components/PresenceWidget";
import DraftManagerPanel from "./components/DraftManagerPanel";
import { OrganizationService } from "@/lib/easel-api";

interface StudioAsset {
  id: number;
  title: string;
  entity_type: string;
  template_family: string;
  color_mode: string;
  approval_status: string;
  quality_status: string;
  updated_at: string;
  copy_headline: string;
  format: string;
  image_url: string;
  version_number: number;
  organization_id?: number;
}

interface StudioCampaign {
  id: number;
  name: string;
  description: string;
  status: string;
  created_at: string;
  organization_id?: number;
}

interface AssetCount {
  campaign_id: number;
  count: number;
}

interface AssetPack {
  id: number;
  name: string;
  slug: string;
  description: string;
  entity_type: string;
  default_template_family: string;
  default_color_mode: string;
  default_intent: string;
  includes_types: string[];
  platforms: string[];
}

const ENTITY_ICONS: Record<string, typeof Layers> = {
  article: FileText,
  event: Calendar,
  report: FileBarChart,
  launch: Rocket,
  brief: ClipboardList,
  // Generic brand verticals
  brand: Users,
  product: BarChart3,
  guide: BookOpen,
  company: Building2,
  category: Radio,
  campaign: PackageOpen,
  // Legacy compat for pre-decoupled records
  artist: Users,
  chart: BarChart3,
  label: Building2,
  genre: Radio,
  release: PackageOpen,
};

export default function StudioDashboard() {
  return (
    <BrandConfigProvider>
      <DashboardContent />
    </BrandConfigProvider>
  );
}

function DashboardContent() {
  const { organizationId } = useBrandConfig();
  const { activePresetId, activePreset, setPreset, presets } = useWorkspacePreset();
  const {
    effectivePlan,
    assetsCreatedThisMonth,
    maxAssetsPerMonth,
    hasReachedAssetLimit,
    canUseApprovalWorkflows,
    canUseCampaignPacks,
    loading: subLoading,
  } = useSubscription(organizationId);
  const [assets, setAssets] = useState<StudioAsset[]>([]);
  const [campaigns, setCampaigns] = useState<StudioCampaign[]>([]);
  const [assetCounts, setAssetCounts] = useState<Record<number, number>>();
  const [packs, setPacks] = useState<AssetPack[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    approved: 0,
    exported: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const [welcomeFading, setWelcomeFading] = useState(false);
  const [onboardingProgress, setOnboardingProgress] = useState({
    hasOrg: false,
    hasSource: false,
    hasAsset: false,
  });
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);
  const prevHasAssetRef = useRef(false);
  const isInitialMount = useRef(true);

  const dismissWelcome = useCallback(() => {
    setWelcomeFading(true);
    setTimeout(() => {
      setShowWelcome(false);
      setWelcomeFading(false);
    }, 600);
  }, []);

  // Fetch profile flags from Supabase for persistent onboarding state
  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setProfileLoaded(true);
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("onboarding_completed, welcome_banner_shown")
        .eq("id", user.id)
        .maybeSingle();
      if (data) {
        setOnboardingCompleted(!!data.onboarding_completed);
        // If already fully onboarded, skip welcome banner entirely
        if (data.onboarding_completed) {
          setShowWelcome(false);
          localStorage.removeItem("easel_welcome_pending");
        }
      }
      setProfileLoaded(true);
    }
    loadProfile();
  }, []);

  useEffect(() => {
    // One-time welcome banner after first email verification
    if (!profileLoaded || onboardingCompleted) return;
    const pending = localStorage.getItem("easel_welcome_pending");
    if (pending === "true") {
      setShowWelcome(true);
      localStorage.removeItem("easel_welcome_pending");
      // Persist that banner was shown
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          supabase.from("profiles").update({ welcome_banner_shown: true }).eq("id", user.id);
        }
      });
    }
  }, [profileLoaded, onboardingCompleted]);

  // Persist onboarding completion to Supabase when all 3 steps are done
  useEffect(() => {
    if (
      !onboardingCompleted &&
      onboardingProgress.hasOrg &&
      onboardingProgress.hasSource &&
      onboardingProgress.hasAsset
    ) {
      setOnboardingCompleted(true);
      supabase.auth.getUser().then(async ({ data: { user } }) => {
        if (!user) return;

        // Mark onboarding as completed
        await supabase
          .from("profiles")
          .update({ onboarding_completed: true })
          .eq("id", user.id);

        // Send welcome email if not already sent
        const { data: profile } = await supabase
          .from("profiles")
          .select("welcome_email_sent")
          .eq("id", user.id)
          .maybeSingle();

        if (!profile?.welcome_email_sent && user.email) {
          const { data: orgData } = await supabase
            .from("studio_organization_members")
            .select("organization_id")
            .eq("user_id", user.id)
            .limit(1)
            .maybeSingle();

          const orgId = (orgData as unknown as { organization_id?: number })?.organization_id;
          let orgName = "your workspace";
          if (orgId) {
            const { data: fetchedOrg } = await OrganizationService.getOrganization(orgId);
            if (fetchedOrg) orgName = fetchedOrg.name;
          }

          // Fetch most recent asset for deep-link
          let recentAssetId: number | undefined;
          let recentAssetTitle: string | undefined;
          if (orgId) {
            const { data: recentAsset } = await supabase
              .from("studio_assets")
              .select("id, title, copy_headline")
              .eq("organization_id", orgId)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle();
            if (recentAsset) {
              recentAssetId = recentAsset.id;
              recentAssetTitle = recentAsset.copy_headline || recentAsset.title || undefined;
            }
          }

          await supabase.from("studio_email_digest_queue").insert({
            user_id: user.id,
            recipient_email: user.email,
            type: "welcome",
            subject: "Welcome to Easel",
            html_body: `Your Easel studio is fully set up and ready to go. You have created your organization, connected a content source, and built your first brand asset. Open the studio to keep creating.`,
            context: { org_name: orgName, recent_asset_id: recentAssetId, recent_asset_title: recentAssetTitle },
            scheduled_at: new Date().toISOString(),
          });

          await supabase
            .from("profiles")
            .update({ welcome_email_sent: true })
            .eq("id", user.id);
        }
      });
    }
  }, [onboardingProgress.hasOrg, onboardingProgress.hasSource, onboardingProgress.hasAsset, onboardingCompleted]);
  useEffect(() => {
    if (!showWelcome || welcomeFading) return;
    const timer = setTimeout(() => {
      dismissWelcome();
    }, 9000);
    return () => clearTimeout(timer);
  }, [showWelcome, welcomeFading, dismissWelcome]);

  // Fetch onboarding progress for stepper
  useEffect(() => {
    async function checkProgress() {
      const hasOrg = !!organizationId;
      let hasSource = false;
      let hasAsset = false;
      if (organizationId) {
        const { count: sourceCount } = await supabase
          .from("studio_connectors")
          .select("*", { count: "exact", head: true })
          .eq("organization_id", organizationId);
        hasSource = (sourceCount || 0) > 0;
        const { count: assetCount } = await supabase
          .from("studio_assets")
          .select("*", { count: "exact", head: true })
          .eq("organization_id", organizationId);
        hasAsset = (assetCount || 0) > 0;
      }
      setOnboardingProgress({ hasOrg, hasSource, hasAsset });
    }
    checkProgress();
  }, [organizationId]);

  // Celebrate when user completes the third onboarding step
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      prevHasAssetRef.current = onboardingProgress.hasAsset;
      return;
    }
    if (onboardingProgress.hasAsset && !prevHasAssetRef.current) {
      setConfettiActive(true);
      const t = setTimeout(() => setConfettiActive(false), 3500);
      return () => clearTimeout(t);
    }
    prevHasAssetRef.current = onboardingProgress.hasAsset;
  }, [onboardingProgress.hasAsset]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);

      // Only fetch org-scoped data when an org is selected
      const hasOrg = !!organizationId;

      const { data: packsData } = await supabase
        .from("studio_asset_packs")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: true });

      if (!hasOrg) {
        setAssets([]);
        setCampaigns([]);
        setAssetCounts({});
        setPacks(packsData || []);
        setStats({ total: 0, draft: 0, approved: 0, exported: 0 });
        setLoading(false);
        return;
      }

      const { data: assetsData } = await supabase
        .from("studio_assets")
        .select("*")
        .eq("organization_id", organizationId)
        .order("updated_at", { ascending: false })
        .limit(8);

      const { data: campaignsData } = await supabase
        .from("studio_campaigns")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false })
        .limit(4);

      const { count: totalCount } = await supabase
        .from("studio_assets")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId);

      const { count: draftCount } = await supabase
        .from("studio_assets")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("approval_status", "draft");

      const { count: approvedCount } = await supabase
        .from("studio_assets")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("approval_status", "approved");

      const { count: exportedCount } = await supabase
        .from("studio_assets")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("approval_status", "exported");

      // Fetch asset counts per campaign scoped to this org
      const campaignList = campaignsData || [];
      let counts: Record<number, number> = {};
      if (campaignList.length > 0) {
        const { data: countData } = await supabase
          .from("studio_assets")
          .select("campaign_id, id")
          .eq("organization_id", organizationId)
          .not("campaign_id", "is", null);
        campaignList.forEach((c) => (counts[c.id] = 0));
        (countData || []).forEach((a) => {
          if (a.campaign_id != null) {
            counts[a.campaign_id] = (counts[a.campaign_id] || 0) + 1;
          }
        });
      }

      setAssets(assetsData || []);
      setCampaigns(campaignList);
      setAssetCounts(counts);
      setPacks(packsData || []);
      setStats({
        total: totalCount || 0,
        draft: draftCount || 0,
        approved: approvedCount || 0,
        exported: exportedCount || 0,
      });
      setLoading(false);
    }
    fetchData();
  }, [organizationId]);

  const statCards = [
    { label: "Total Assets", value: stats.total, icon: Image, color: "bg-ink-black text-white" },
    { label: "In Draft", value: stats.draft, icon: FileText, color: "bg-white border border-soft-grey" },
    { label: "Approved", value: stats.approved, icon: CheckCircle2, color: "bg-white border border-soft-grey" },
    { label: "Exported", value: stats.exported, icon: BarChart3, color: "bg-white border border-soft-grey" },
  ];

  const quickActions = [
    { label: "New Asset", desc: "Start from a content source", icon: Plus, path: "/studio/editor", disabled: hasReachedAssetLimit },
    { label: "Template Directory", desc: "Browse templates by type and intent", icon: Layers, path: "/studio/templates" },
    { label: "New Campaign", desc: "Group assets into a campaign", icon: FolderOpen, path: "/studio/campaigns", hidden: !canUseCampaignPacks },
    { label: "Asset Library", desc: "Browse and manage all assets", icon: Image, path: "/studio/library" },
    { label: "Studio Analytics", desc: "Track velocity, team productivity, AI performance", icon: TrendingUp, path: "/studio/analytics" },
    { label: "Team Review", desc: "Assets pending approval", icon: Users, path: "/studio/approvals", hidden: !canUseApprovalWorkflows },
  ].filter((a) => !a.hidden);

  function statusBadge(status: string) {
    const map: Record<string, string> = {
      draft: "bg-soft-grey text-metadata-grey",
      approved: "bg-easel-green/15 text-easel-green",
      exported: "bg-ink-black text-white",
      in_editing: "bg-paper border border-soft-grey text-ink-black",
    };
    return map[status] || map.draft;
  }

  function timeAgo(date: string) {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  return (
    <div className="min-h-screen bg-paper font-inter">
      <ConfettiCelebration active={confettiActive} />

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Welcome banner — shown once after first email verification */}
        {showWelcome && (
          <div
            className={`mb-6 p-4 rounded-lg bg-white border border-easel-green/20 shadow-sm relative overflow-hidden transition-all duration-500 ease-out ${welcomeFading ? "opacity-0 -translate-y-2" : "opacity-100 translate-y-0"}`}
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-easel-green" />
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-easel-green/10 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-easel-green" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-garamond text-base font-semibold text-ink-black mb-0.5">
                  Welcome to Easel
                </h3>
                {onboardingProgress.hasOrg && onboardingProgress.hasSource && onboardingProgress.hasAsset ? (
                  <>
                    <p className="text-sm text-metadata-grey font-inter leading-relaxed">
                      You're all set! Your studio is configured and ready to roll.
                    </p>
                    <div className="flex items-center gap-3 mt-4">
                      <Link
                        to="/studio/editor"
                        onClick={() => dismissWelcome()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ink-black text-white rounded-md text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Create another asset
                      </Link>
                      <button
                        onClick={() => dismissWelcome()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-soft-grey text-ink-black rounded-md text-xs font-inter font-medium hover:border-easel-green/40 transition-colors"
                      >
                        Dismiss
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-metadata-grey font-inter leading-relaxed">
                      Your account is verified and ready. Here is what to do next to get your brand studio set up.
                    </p>

                    {/* Onboarding stepper */}
                    <div className="mt-4">
                      <div className="flex items-center gap-1.5">
                        {[
                          {
                            label: "Create org",
                            done: onboardingProgress.hasOrg,
                            path: "/studio/organizations",
                          },
                          {
                            label: "Connect source",
                            done: onboardingProgress.hasSource,
                            path: "/studio/brand-sources",
                          },
                          {
                            label: "Build first asset",
                            done: onboardingProgress.hasAsset,
                            path: "/studio/editor",
                          },
                        ].map((step, idx, arr) => {
                          const isDone = step.done;
                          const isCurrent = !isDone && (idx === 0 || arr[idx - 1].done);
                          return (
                            <div key={step.label} className="flex items-center">
                              <Link
                                to={step.path}
                                onClick={() => dismissWelcome()}
                                className="flex flex-col items-center gap-1 group min-w-[72px]"
                              >
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold font-inter transition-colors ${isDone ? "bg-easel-green text-white" : isCurrent ? "bg-ink-black text-white" : "bg-soft-grey/40 text-metadata-grey"}`}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    idx + 1
                                  )}
                                </div>
                                <span
                                  className={`text-[11px] font-medium font-inter whitespace-nowrap ${isDone ? "text-easel-green" : isCurrent ? "text-ink-black" : "text-metadata-grey"}`}
                                >
                                  {step.label}
                                </span>
                              </Link>
                              {idx < arr.length - 1 && (
                                <div
                                  className={`w-8 h-px mx-1 shrink-0 ${arr[idx].done ? "bg-easel-green" : "bg-soft-grey/60"}`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-4">
                      <Link
                        to="/studio/editor"
                        onClick={() => dismissWelcome()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ink-black text-white rounded-md text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Create first asset
                      </Link>
                      <Link
                        to="/studio/templates"
                        onClick={() => dismissWelcome()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-soft-grey text-ink-black rounded-md text-xs font-inter font-medium hover:border-easel-green/40 transition-colors"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        Browse templates
                      </Link>
                    </div>
                  </>
                )}
              </div>
              <button
                onClick={() => dismissWelcome()}
                className="text-metadata-grey hover:text-ink-black transition-colors p-0.5 shrink-0"
                aria-label="Dismiss welcome banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-garamond text-3xl md:text-4xl font-semibold text-ink-black mb-2">
              {activePreset.name}
            </h1>
            <p className="text-metadata-grey text-sm md:text-base font-inter">
              Generate, edit, and export brand assets across any content type.
            </p>
          </div>
          {!subLoading && (
            <PlanBadge plan={effectivePlan} size="md" />
          )}
        </div>

        {/* Workspace Preset Selector */}
        <div className="mb-10">
          <WorkspacePresetSelector
            presets={presets}
            activeId={activePresetId}
            onSelect={setPreset}
          />
        </div>

        {/* Plan limit banner */}
        {hasReachedAssetLimit && (
          <div className="mb-6">
            <UpgradeBanner
              feature="Creating more assets"
              requiredPlan="Creator"
              currentPlan={effectivePlan}
              compact
            />
          </div>
        )}

        {/* Getting started — shown until onboarding is fully complete */}
        {!onboardingCompleted && (
          <div className="mb-10 bg-white rounded-lg border border-soft-grey overflow-hidden">
            <div className="flex flex-col md:flex-row">
              <div className="flex-1 p-6 md:p-8">
                <h2 className="font-garamond text-xl md:text-2xl font-semibold text-ink-black mb-2">
                  Let's get your studio set up
                </h2>
                <p className="text-sm text-metadata-grey mb-6 max-w-md">
                  You're a few steps away from generating brand assets with AI. Follow the guide below to get started.
                </p>

                <div className="space-y-4 mb-6">
                  {[
                    {
                      step: 1,
                      title: "Create your organization",
                      desc: "Set up your brand workspace and invite your team",
                      icon: Building2,
                      path: "/studio/organizations",
                      done: onboardingProgress.hasOrg,
                    },
                    {
                      step: 2,
                      title: "Connect a content source",
                      desc: "Import articles, products, or website data",
                      icon: Radio,
                      path: "/studio/brand-sources",
                      done: onboardingProgress.hasSource,
                    },
                    {
                      step: 3,
                      title: "Build your first asset",
                      desc: "Generate a brand asset in the editor",
                      icon: Sparkles,
                      path: "/studio/editor",
                      done: onboardingProgress.hasAsset,
                    },
                  ].map(({ step, title, desc, icon: Icon, path, done }) => (
                    <Link
                      key={step}
                      to={path}
                      className="flex items-center gap-3 group"
                    >
                      <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-semibold shrink-0 transition-colors ${done ? "bg-easel-green border-easel-green text-white" : "bg-paper border-soft-grey text-metadata-grey group-hover:border-easel-green group-hover:text-easel-green"}`}>
                        {done ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          step
                        )}
                      </div>
                      <div>
                        <div className={`text-sm font-medium transition-colors ${done ? "text-easel-green" : "text-ink-black group-hover:text-easel-green"}`}>
                          {title}
                        </div>
                        <div className="text-xs text-metadata-grey">{desc}</div>
                      </div>
                      {!done && (
                        <ArrowRight className="w-3.5 h-3.5 text-metadata-grey group-hover:text-easel-green transition-colors ml-auto shrink-0 opacity-0 group-hover:opacity-100" />
                      )}
                      {done && (
                        <span className="ml-auto text-[11px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full shrink-0">
                          Done
                        </span>
                      )}
                    </Link>
                  ))}
                </div>

                {!onboardingProgress.hasOrg && (
                  <Link
                    to="/studio/organizations"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                  >
                    Create Organization
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                {onboardingProgress.hasOrg && !onboardingProgress.hasSource && (
                  <Link
                    to="/studio/brand-sources"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                  >
                    Connect a Source
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                {onboardingProgress.hasOrg && onboardingProgress.hasSource && !onboardingProgress.hasAsset && (
                  <Link
                    to="/studio/editor"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Build First Asset
                  </Link>
                )}
              </div>
              <div className="hidden md:block w-[280px] lg:w-[340px] shrink-0 bg-paper relative">
                <img
                  src="https://readdy.ai/api/search-image?query=A%20warm%20minimal%20illustration%20of%20a%20creative%20brand%20studio%20workspace%20with%20floating%20design%20elements%20like%20color%20swatches%20typography%20cards%20and%20geometric%20shapes%20arranged%20around%20a%20central%20digital%20canvas%20screen%20soft%20cream%20and%20muted%20sage%20green%20color%20palette%20clean%20modern%20flat%20vector%20illustration%20style%20generous%20whitespace%20light%20paper%20texture%20background%20SaaS%20onboarding%20aesthetic%20no%20text%20no%20people&width=400&height=260&seq=getting-started-studio&orientation=landscape"
                  alt="Getting started illustration"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        )}

        {/* Asset usage meter (Starter only) */}
        {effectivePlan === "starter" && organizationId && (
          <div className="mb-6 bg-white rounded-lg border border-soft-grey p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Crown className="w-3.5 h-3.5 text-metadata-grey" />
                <span className="text-xs font-inter font-medium text-ink-black">Asset usage this month</span>
              </div>
              <span className="text-xs font-inter font-medium text-ink-black">{assetsCreatedThisMonth} / {maxAssetsPerMonth}</span>
            </div>
            <div className="w-full bg-soft-grey rounded-full h-1.5">
              <div
                className="bg-easel-green h-1.5 rounded-full transition-all"
                style={{ width: `${Math.min((assetsCreatedThisMonth / maxAssetsPerMonth) * 100, 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-metadata-grey mt-1.5 font-inter">
              <Link to="/studio/upgrade" className="text-easel-green hover:underline">
                Upgrade to Creator for unlimited assets.
              </Link>
            </p>
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-10">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className={`rounded-lg p-4 md:p-5 ${stat.color} ${stat.color.includes("border") ? "text-ink-black" : ""}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium opacity-70">{stat.label}</span>
                  <Icon className="w-4 h-4 opacity-60" />
                </div>
                <div className="text-2xl md:text-3xl font-semibold font-inter">{stat.value}</div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="mb-10">
          <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              const isDisabled = action.disabled;
              return (
                <Link
                  key={action.label}
                  to={isDisabled ? "#" : action.path}
                  onClick={(e) => {
                    if (isDisabled) e.preventDefault();
                  }}
                  className={`group flex items-start gap-3 p-4 rounded-lg bg-white border transition-all ${
                    isDisabled
                      ? "border-soft-grey opacity-50 cursor-not-allowed"
                      : "border-soft-grey hover:border-easel-green/40"
                  }`}
                >
                  <div className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 transition-colors ${isDisabled ? "bg-soft-grey/30" : "bg-paper group-hover:bg-easel-green/10"}`}>
                    <Icon className={`w-4 h-4 ${isDisabled ? "text-metadata-grey" : "text-ink-black"}`} />
                  </div>
                  <div>
                    <div className="font-inter font-medium text-sm text-ink-black">{action.label}</div>
                    <div className="text-xs text-metadata-grey mt-0.5">{action.desc}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Asset Packs */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
              Asset Packs
            </h2>
            <Link
              to="/studio/editor"
              className="text-xs font-inter text-easel-green hover:underline flex items-center gap-1"
            >
              Open Editor <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {packs.length === 0 ? (
            <div className="bg-white rounded-lg border border-soft-grey p-6 text-center">
              <PackageOpen className="w-7 h-7 text-soft-grey mx-auto mb-2" />
              <p className="text-xs text-metadata-grey">No packs configured</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {packs.map((pack) => {
                const Icon = ENTITY_ICONS[pack.entity_type] || PackageOpen;
                return (
                  <Link
                    key={pack.id}
                    to="/studio/editor"
                    className="group flex items-start gap-3 p-4 rounded-lg bg-white border border-soft-grey hover:border-easel-green/40 transition-all"
                  >
                    <div className="w-10 h-10 rounded-lg bg-paper flex items-center justify-center shrink-0 group-hover:bg-easel-green/10 transition-colors">
                      <Icon className="w-4 h-4 text-metadata-grey group-hover:text-easel-green transition-colors" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-garamond text-sm font-semibold text-ink-black">
                          {pack.name}
                        </h3>
                        <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize">
                          {pack.entity_type}
                        </span>
                      </div>
                      <p className="text-xs text-metadata-grey line-clamp-2 font-inter mb-2">
                        {pack.description}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-metadata-grey font-inter">
                        <span>{pack.default_template_family}</span>
                        <span className="w-1 h-1 rounded-full bg-soft-grey" />
                        <span>{pack.default_color_mode}</span>
                        <span className="w-1 h-1 rounded-full bg-soft-grey" />
                        <span>{pack.includes_types.length} types</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-metadata-grey group-hover:text-easel-green transition-colors shrink-0 mt-1" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Assets */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
                Recent Assets
              </h2>
              <Link
                to="/studio/library"
                className="text-xs font-inter text-easel-green hover:underline flex items-center gap-1"
              >
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="bg-white rounded-lg border border-soft-grey p-8 text-center text-metadata-grey text-sm">
                Loading assets...
              </div>
            ) : assets.length === 0 ? (
              <div className="bg-white rounded-lg border border-soft-grey p-8 text-center">
                <Image className="w-8 h-8 text-soft-grey mx-auto mb-3" />
                <p className="text-sm text-metadata-grey mb-2">No assets yet</p>
                <Link
                  to="/studio/editor"
                  className="inline-flex items-center gap-1 text-xs font-medium text-easel-green hover:underline"
                >
                  <Plus className="w-3 h-3" /> Create your first asset
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {assets.map((asset) => (
                  <Link
                    key={asset.id}
                    to={`/studio/editor?asset=${asset.id}`}
                    className="group bg-white rounded-lg border border-soft-grey hover:border-easel-green/40 transition-all p-4"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full">
                        {asset.entity_type}
                      </span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${statusBadge(asset.approval_status)}`}>
                        {asset.approval_status}
                      </span>
                    </div>
                    <h3 className="font-garamond text-base font-semibold text-ink-black mb-1 line-clamp-1">
                      {asset.copy_headline || asset.title}
                    </h3>
                    <p className="text-xs text-metadata-grey mb-2">
                      {asset.template_family} · {asset.color_mode}
                    </p>
                    <div className="flex items-center gap-1 text-[11px] text-metadata-grey">
                      <Clock className="w-3 h-3" />
                      {timeAgo(asset.updated_at)}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Active Campaigns */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
                Campaigns
              </h2>
              <Link
                to="/studio/campaigns"
                className="text-xs font-inter text-easel-green hover:underline flex items-center gap-1"
              >
                All campaigns <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {campaigns.length === 0 ? (
              <div className="bg-white rounded-lg border border-soft-grey p-6 text-center">
                <FolderOpen className="w-7 h-7 text-soft-grey mx-auto mb-2" />
                <p className="text-xs text-metadata-grey mb-2">No campaigns yet</p>
                <Link
                  to="/studio/campaigns"
                  className="text-xs font-medium text-easel-green hover:underline"
                >
                  Start a campaign
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {campaigns.map((campaign) => {
                  const count = assetCounts[campaign.id] || 0;
                  return (
                    <Link
                      key={campaign.id}
                      to={`/studio/campaigns/${campaign.id}`}
                      className="block bg-white rounded-lg border border-soft-grey p-4 hover:border-easel-green/30 transition-colors group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-inter text-sm font-medium text-ink-black group-hover:text-easel-green transition-colors">
                          {campaign.name}
                        </h3>
                        {campaign.status === "active" ? (
                          <span className="flex items-center gap-1 text-[10px] text-easel-green">
                            <span className="w-1.5 h-1.5 rounded-full bg-easel-green" />
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] text-metadata-grey">Archived</span>
                        )}
                      </div>
                      <p className="text-xs text-metadata-grey line-clamp-1 mb-2">{campaign.description}</p>
                      <div className="flex items-center gap-3 text-[10px] text-metadata-grey">
                        <span className="flex items-center gap-1">
                          <Image className="w-3 h-3" />
                          {count} asset{count !== 1 ? "s" : ""}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {timeAgo(campaign.created_at)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Analytics Preview */}
            <Link
              to="/studio/analytics"
              className="mt-6 bg-white rounded-lg border border-soft-grey p-4 hover:border-easel-green/30 transition-colors group block"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-inter text-sm font-medium text-ink-black flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-easel-green" />
                  Studio Analytics
                </h3>
                <ArrowRight className="w-3.5 h-3.5 text-metadata-grey group-hover:text-easel-green transition-colors" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center">
                  <div className="font-garamond text-lg font-semibold text-ink-black">{stats.total}</div>
                  <div className="text-[10px] text-metadata-grey font-inter">Assets</div>
                </div>
                <div className="text-center">
                  <div className="font-garamond text-lg font-semibold text-easel-green">{stats.approved}</div>
                  <div className="text-[10px] text-metadata-grey font-inter">Approved</div>
                </div>
                <div className="text-center">
                  <div className="font-garamond text-lg font-semibold text-ink-black">{stats.exported}</div>
                  <div className="text-[10px] text-metadata-grey font-inter">Exported</div>
                </div>
              </div>
            </Link>
            <div className="mt-6 bg-white rounded-lg border border-soft-grey p-4">
              <h3 className="font-inter text-sm font-medium text-ink-black mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-easel-green" />
                Quality Check
              </h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-metadata-grey">Strong</span>
                  <span className="font-medium text-ink-black">{stats.approved}</span>
                </div>
                <div className="w-full bg-soft-grey rounded-full h-1.5">
                  <div
                    className="bg-easel-green h-1.5 rounded-full"
                    style={{ width: `${stats.total ? (stats.approved / stats.total) * 100 : 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs mt-2">
                  <span className="text-metadata-grey">Needs Review</span>
                  <span className="font-medium text-ink-black">{stats.draft}</span>
                </div>
                <div className="w-full bg-soft-grey rounded-full h-1.5">
                  <div
                    className="bg-deep-charcoal h-1.5 rounded-full"
                    style={{ width: `${stats.total ? (stats.draft / stats.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Presence Widget */}
            <PresenceWidget organizationId={organizationId} />

            {/* Draft Manager */}
            <div className="mt-4">
              <DraftManagerPanel organizationId={organizationId} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}