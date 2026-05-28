import { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Settings,
  Plus,
  Image,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  Users,
  Search,
  Filter,
  Loader2,
  PackageOpen,
  ChevronDown,
  Save,
  Archive,
  RotateCcw,
  Download,
  Unlink,
  FolderOpen,
  LayoutGrid,
  List,
  AlertCircle,
  Sparkles,
  Bell,
  BellOff,
  FileText,
  Brain,
  Network,
  Layers,
  Wand2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import CampaignBriefEditor, { type Campaign } from "@/pages/studio/campaigns/components/CampaignBriefEditor";
import BeliefPathEditor from "@/pages/studio/campaigns/components/BeliefPathEditor";
import MessageArchitectureEditor from "@/pages/studio/campaigns/components/MessageArchitectureEditor";
import { AiGatewayService } from "@/lib/easel-api/ai-gateway";
import AIJobStatusPanel from "@/pages/studio/components/AIJobStatusPanel";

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
  primary_intent: string;
}

const ENTITY_OPTIONS = [
  { value: "brand", label: "Brand / Identity" },
  { value: "product", label: "Product / Collection" },
  { value: "guide", label: "Guide / Resource" },
  { value: "company", label: "Company / Publisher" },
  { value: "category", label: "Category / Style" },
  { value: "campaign", label: "Campaign / Launch" },
];

const COLOR_OPTIONS = [
  "Clean Editorial White",
  "Editorial Black",
  "Vibrant Portrait Field",
  "Image Full-Bleed",
  "Object Gallery",
];

const TYPOGRAPHY_OPTIONS = [
  "Inter-led",
  "EB Garamond-led",
  "Mixed",
];

const STRICTNESS_OPTIONS = [
  { value: "strict", label: "Strict — EASEL brand rules enforced" },
  { value: "balanced", label: "Balanced — Standard brand compliance" },
  { value: "experimental", label: "Experimental — Flexible guidelines" },
];

const LOGO_OPTIONS = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-center",
  "stamp",
];

export default function CampaignDetail() {
  return (
    <BrandConfigProvider>
      <CampaignDetailContent />
    </BrandConfigProvider>
  );
}

function CampaignDetailContent() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { organizationId, user } = useBrandConfig();
  const [campaign, setCampaign] = useState<Campaign | null>(null);

  const [assets, setAssets] = useState<StudioAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [mutedLoading, setMutedLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"assets" | "brief" | "belief-paths" | "message-architecture" | "settings">("assets");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [bulkSelected, setBulkSelected] = useState<number[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [availableAssets, setAvailableAssets] = useState<StudioAsset[]>([]);
  const [addSearch, setAddSearch] = useState("");
  const [editForm, setEditForm] = useState<Partial<Campaign>>();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [aiJobId, setAiJobId] = useState<string | null>(null);
  const [aiResults, setAiResults] = useState<Record<string, unknown> | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchCampaign();
  }, [id, organizationId]);

  async function fetchCampaign() {
    setLoading(true);
    const campaignId = parseInt(id || "0", 10);

    let campaignQuery = supabase
      .from("studio_campaigns")
      .select("*")
      .eq("id", campaignId);
    if (organizationId) {
      campaignQuery = campaignQuery.eq("organization_id", organizationId);
    }
    const { data: campaignData } = await campaignQuery.maybeSingle();

    if (!campaignData) {
      setLoading(false);
      return;
    }

    setCampaign(campaignData);
    setEditForm(campaignData);

    // Fetch mute status for current user
    if (user?.id) {
      const { data: muteData } = await supabase
        .from("studio_notification_campaign_filters")
        .select("muted")
        .eq("user_id", user.id)
        .eq("organization_id", organizationId)
        .eq("campaign_id", campaignId)
        .maybeSingle();
      setIsMuted(!!muteData?.muted);
    } else {
      setIsMuted(false);
    }

    let assetsQuery = supabase
      .from("studio_assets")
      .select("*")
      .eq("campaign_id", campaignId);
    if (organizationId) {
      assetsQuery = assetsQuery.eq("organization_id", organizationId);
    }
    const { data: assetsData } = await assetsQuery
      .order("updated_at", { ascending: false });

    setAssets(assetsData || []);
    setLoading(false);
  }

  async function fetchAvailableAssets() {
    let query = supabase
      .from("studio_assets")
      .select("id, title, entity_type, template_family, color_mode, approval_status, copy_headline, updated_at, primary_intent")
      .is("campaign_id", null);
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    const { data } = await query.order("updated_at", { ascending: false });
    setAvailableAssets((data || []) as StudioAsset[]);
  }

  async function saveSettings() {
    if (!campaign || !id) return;
    setSaving(true);
    let query = supabase
      .from("studio_campaigns")
      .update(editForm)
      .eq("id", parseInt(id, 10));
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    const { error } = await query;

    if (!error && editForm.name) {
      setCampaign({ ...campaign, ...editForm } as Campaign);
    }
    setSaving(false);
  }

  async function toggleStatus() {
    if (!campaign || !id) return;
    const next = campaign.status === "active" ? "archived" : "active";
    let query = supabase
      .from("studio_campaigns")
      .update({ status: next })
      .eq("id", parseInt(id, 10));
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    const { error } = await query;

    if (!error) {
      setCampaign({ ...campaign, status: next });
    }
  }

  async function deleteCampaign() {
    if (!id) return;
    // First unassign all assets
    let unassignQuery = supabase
      .from("studio_assets")
      .update({ campaign_id: null })
      .eq("campaign_id", parseInt(id, 10));
    if (organizationId) {
      unassignQuery = unassignQuery.eq("organization_id", organizationId);
    }
    await unassignQuery;

    let deleteQuery = supabase
      .from("studio_campaigns")
      .delete()
      .eq("id", parseInt(id, 10));
    if (organizationId) {
      deleteQuery = deleteQuery.eq("organization_id", organizationId);
    }
    await deleteQuery;

    navigate("/studio/campaigns");
  }

  async function addAssetsToCampaign(assetIds: number[]) {
    if (!id) return;
    let query = supabase
      .from("studio_assets")
      .update({ campaign_id: parseInt(id, 10) })
      .in("id", assetIds);
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    await query;

    setShowAddModal(false);
    fetchCampaign();
  }

  async function removeAssetsFromCampaign(assetIds: number[]) {
    if (!id) return;
    let query = supabase
      .from("studio_assets")
      .update({ campaign_id: null })
      .in("id", assetIds);
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    await query;

    setBulkSelected([]);
    fetchCampaign();
  }

  async function bulkApprove() {
    if (!id || bulkSelected.length === 0) return;
    let query = supabase
      .from("studio_assets")
      .update({ approval_status: "approved" })
      .in("id", bulkSelected);
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    await query;

    setBulkSelected([]);
    fetchCampaign();
  }

  function toggleBulkSelect(assetId: number) {
    setBulkSelected((prev) =>
      prev.includes(assetId) ? prev.filter((x) => x !== assetId) : [...prev, assetId]
    );
  }

  async function toggleMute() {
    if (!user?.id || !organizationId || !campaign) return;
    setMutedLoading(true);
    const nextMuted = !isMuted;
    const { error } = await supabase
      .from("studio_notification_campaign_filters")
      .upsert(
        {
          user_id: user.id,
          organization_id: organizationId,
          campaign_id: parseInt(id || "0", 10),
          muted: nextMuted,
        },
        { onConflict: "user_id,organization_id,campaign_id" },
      );

    if (!error) {
      setIsMuted(nextMuted);
    }
    setMutedLoading(false);
  }

  async function handleSaveBrief(briefData: Partial<Campaign>) {
    if (!campaign || !id) return;
    setSaving(true);
    let query = supabase
      .from("studio_campaigns")
      .update({
        objective: briefData.objective || null,
        target_audience: briefData.target_audience || null,
        positioning: briefData.positioning || null,
        proof_points: briefData.proof_points || null,
        tone: briefData.tone || null,
        campaign_cta: briefData.campaign_cta || null,
        offers: briefData.offers || null,
        required_formats: briefData.required_formats || [],
        design_schools: briefData.design_schools || [],
        brand_rules: briefData.brand_rules || null,
        source_material: briefData.source_material || null,
        brief_approval_status: briefData.brief_approval_status || "draft",
        output_families: briefData.output_families || [],
      })
      .eq("id", parseInt(id, 10));
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    await query;
    setCampaign((prev) => (prev ? { ...prev, ...briefData } : prev));
    setSaving(false);
  }

  function handleGenerateFromBrief() {
    if (!campaign) return;
    navigate(`/studio/editor?campaign=${campaign.id}&mode=batch`);
  }

  async function handleAiSuggest() {
    if (!campaign || !organizationId) return;
    setAiLoading(true);
    setAiResults(null);
    setAiJobId(null);

    const result = await AiGatewayService.planCampaign({
      organizationId: String(organizationId),
      brandDna: {
        name: campaign.name,
        objective: campaign.objective,
        target_audience: campaign.target_audience,
        positioning: campaign.positioning,
        tone: campaign.tone,
        campaign_cta: campaign.campaign_cta,
        offers: campaign.offers,
        proof_points: campaign.proof_points,
      },
      userRequest: `Create a campaign strategy for "${campaign.name}". Objective: ${campaign.objective ?? "Not specified"}. Target: ${campaign.target_audience ?? "Not specified"}.`,
    });

    if (result.data?.jobId) {
      setAiJobId(result.data.jobId);
    } else if (result.data && !result.data.jobId) {
      // Direct response (synchronous)
      setAiResults(result.data);
    } else {
      setAiLoading(false);
    }
  }

  const filteredAssets = assets.filter((a) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      a.title?.toLowerCase().includes(q) ||
      a.copy_headline?.toLowerCase().includes(q) ||
      a.template_family?.toLowerCase().includes(q) ||
      a.entity_type?.toLowerCase().includes(q);
    const matchesStatus = filterStatus === "all" || a.approval_status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const filteredAvailable = availableAssets.filter((a) => {
    const q = addSearch.toLowerCase();
    return (
      a.title?.toLowerCase().includes(q) ||
      a.copy_headline?.toLowerCase().includes(q) ||
      a.template_family?.toLowerCase().includes(q)
    );
  });

  const stats = {
    total: assets.length,
    draft: assets.filter((a) => a.approval_status === "draft").length,
    approved: assets.filter((a) => a.approval_status === "approved").length,
    exported: assets.filter((a) => a.approval_status === "exported").length,
    strong: assets.filter((a) => a.quality_status === "Strong").length,
    needsReview: assets.filter((a) => a.quality_status === "Needs Review").length,
  };

  function statusBadge(status: string) {
    const map: Record<string, string> = {
      draft: "bg-soft-grey text-metadata-grey",
      approved: "bg-easel-green/15 text-easel-green",
      exported: "bg-ink-black text-white",
      in_editing: "bg-paper border border-soft-grey text-ink-black",
    };
    return map[status] || map.draft;
  }

  function qualityDot(status: string) {
    if (status === "Strong") return "bg-easel-green";
    if (status === "Good") return "bg-ink-black";
    if (status === "Needs Review") return "bg-yellow-500";
    if (status === "Risky") return "bg-orange-500";
    return "bg-red-500";
  }

  function timeAgo(date: string) {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-inter">
        <main className="max-w-7xl mx-auto px-4 md:px-6 py-12 text-center text-metadata-grey text-sm">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3" />
          Loading campaign...
        </main>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen bg-paper font-inter">
        <main className="max-w-7xl mx-auto px-4 md:px-6 py-16 text-center">
          {!organizationId ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 max-w-lg mx-auto">
              <Building2 className="w-10 h-10 text-amber-600 mx-auto mb-3" />
              <h2 className="font-garamond text-xl font-semibold text-ink-black mb-2">Select an Organization</h2>
              <p className="text-sm text-metadata-grey mb-4">Choose an organization from the navbar dropdown to view campaign details.</p>
              <Link
                to="/studio/organizations"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
              >
                Manage Organizations
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              <FolderOpen className="w-12 h-12 text-soft-grey mx-auto mb-4" />
              <h1 className="font-garamond text-2xl font-semibold text-ink-black mb-2">Campaign not found</h1>
              <p className="text-sm text-metadata-grey mb-4">The campaign you are looking for does not exist or has been deleted.</p>
              <Link
                to="/studio/campaigns"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Campaigns
              </Link>
            </>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Breadcrumb + Header */}
        <div className="mb-8">
          <Link
            to="/studio/campaigns"
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-4 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Campaigns
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2 flex-wrap">
                <h1 className="font-garamond text-3xl font-semibold text-ink-black">{campaign.name}</h1>
                <button
                  onClick={toggleStatus}
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full transition-colors ${
                    campaign.status === "active"
                      ? "bg-easel-green/15 text-easel-green"
                      : "bg-soft-grey text-metadata-grey"
                  }`}
                >
                  {campaign.status === "active" ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-easel-green animate-pulse" />
                      Active
                    </>
                  ) : (
                    <>
                      <Archive className="w-3 h-3" />
                      Archived
                    </>
                  )}
                </button>
                <button
                  onClick={toggleMute}
                  disabled={mutedLoading || !user?.id}
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full transition-colors ${
                    isMuted
                      ? "bg-metadata-grey/15 text-metadata-grey"
                      : "bg-paper border border-soft-grey text-metadata-grey hover:text-ink-black"
                  }`}
                  title={isMuted ? "Unmute campaign notifications" : "Mute campaign notifications"}
                >
                  {mutedLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : isMuted ? (
                    <>
                      <BellOff className="w-3 h-3" />
                      Muted
                    </>
                  ) : (
                    <>
                      <Bell className="w-3 h-3" />
                      Notify
                    </>
                  )}
                </button>
              </div>
              <p className="text-sm text-metadata-grey max-w-2xl">{campaign.description || "No description provided."}</p>

              {isMuted && (
                <div className="mt-3 inline-flex items-center gap-2 text-[11px] font-medium text-metadata-grey bg-metadata-grey/5 border border-soft-grey/60 rounded-md px-3 py-2">
                  <BellOff className="w-3.5 h-3.5" />
                  <span>
                    Campaign notifications are muted. You will not receive review emails for assets in this campaign. In-app alerts still appear in the studio.
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/studio/editor?campaign=${campaign.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                New Asset
              </Link>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-inter font-medium text-red-500 hover:bg-red-50 transition-colors border border-soft-grey"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-8">
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <div className="text-[11px] text-metadata-grey mb-1">Total Assets</div>
            <div className="text-2xl font-semibold text-ink-black font-inter">{stats.total}</div>
          </div>
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <div className="text-[11px] text-metadata-grey mb-1">In Draft</div>
            <div className="text-2xl font-semibold text-ink-black font-inter">{stats.draft}</div>
          </div>
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <div className="text-[11px] text-metadata-grey mb-1">Approved</div>
            <div className="text-2xl font-semibold text-easel-green font-inter">{stats.approved}</div>
          </div>
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <div className="text-[11px] text-metadata-grey mb-1">Exported</div>
            <div className="text-2xl font-semibold text-ink-black font-inter">{stats.exported}</div>
          </div>
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <div className="text-[11px] text-metadata-grey mb-1">Strong</div>
            <div className="text-2xl font-semibold text-easel-green font-inter">{stats.strong}</div>
          </div>
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <div className="text-[11px] text-metadata-grey mb-1">Needs Review</div>
            <div className="text-2xl font-semibold text-yellow-600 font-inter">{stats.needsReview}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-6 border-b border-soft-grey">
          <button
            onClick={() => setActiveTab("assets")}
            className={`px-4 py-3 text-sm font-medium font-inter transition-colors relative ${
              activeTab === "assets" ? "text-ink-black" : "text-metadata-grey hover:text-ink-black"
            }`}
          >
            <span className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4" />
              Assets
              <span className="text-[11px] bg-soft-grey px-1.5 py-0.5 rounded-full">{assets.length}</span>
            </span>
            {activeTab === "assets" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-easel-green rounded-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("brief")}
            className={`px-4 py-3 text-sm font-medium font-inter transition-colors relative ${
              activeTab === "brief" ? "text-ink-black" : "text-metadata-grey hover:text-ink-black"
            }`}
          >
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Brief
            </span>
            {activeTab === "brief" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-easel-green rounded-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("belief-paths")}
            className={`px-4 py-3 text-sm font-medium font-inter transition-colors relative ${
              activeTab === "belief-paths" ? "text-ink-black" : "text-metadata-grey hover:text-ink-black"
            }`}
          >
            <span className="flex items-center gap-2">
              <Brain className="w-4 h-4" />
              Belief Paths
            </span>
            {activeTab === "belief-paths" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-easel-green rounded-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("message-architecture")}
            className={`px-4 py-3 text-sm font-medium font-inter transition-colors relative ${
              activeTab === "message-architecture" ? "text-ink-black" : "text-metadata-grey hover:text-ink-black"
            }`}
          >
            <span className="flex items-center gap-2">
              <Layers className="w-4 h-4" />
              Messages
            </span>
            {activeTab === "message-architecture" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-easel-green rounded-full" />
            )}
          </button>
          <Link
            to={`/studio/campaigns/${campaign?.id}/strategy-map`}
            className="px-4 py-3 text-sm font-medium font-inter transition-colors relative inline-flex items-center gap-2 text-metadata-grey hover:text-ink-black"
          >
            <Network className="w-4 h-4" />
            Strategy Map
            <ArrowRight className="w-3 h-3 opacity-40" />
          </Link>
          <button
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-3 text-sm font-medium font-inter transition-colors relative ${
              activeTab === "settings" ? "text-ink-black" : "text-metadata-grey hover:text-ink-black"
            }`}
          >
            <span className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Settings
            </span>
            {activeTab === "settings" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-easel-green rounded-full" />
            )}
          </button>
        </div>

        {/* Assets Tab */}
        {activeTab === "assets" && (
          <div>
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search assets in this campaign..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg p-1">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-md transition-colors ${viewMode === "grid" ? "bg-soft-grey/50 text-ink-black" : "text-metadata-grey"}`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-md transition-colors ${viewMode === "list" ? "bg-soft-grey/50 text-ink-black" : "text-metadata-grey"}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg px-2 py-1">
                  <Filter className="w-3.5 h-3.5 text-metadata-grey ml-1" />
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="text-xs font-inter text-ink-black bg-transparent outline-none py-1 pr-2"
                  >
                    <option value="all">All Status</option>
                    <option value="draft">Draft</option>
                    <option value="approved">Approved</option>
                    <option value="exported">Exported</option>
                  </select>
                </div>
                <button
                  onClick={() => {
                    fetchAvailableAssets();
                    setShowAddModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2.5 bg-easel-green text-white rounded-lg text-sm font-inter font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add Assets
                </button>
              </div>
            </div>

            {/* Bulk bar */}
            {bulkSelected.length > 0 && (
              <div className="flex items-center justify-between p-3 mb-6 bg-easel-green/5 border border-easel-green/20 rounded-lg">
                <span className="text-xs font-inter text-ink-black">
                  {bulkSelected.length} asset{bulkSelected.length > 1 ? "s" : ""} selected
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setBulkSelected([])}
                    className="px-3 py-1.5 rounded-md text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                  >
                    Clear
                  </button>
                  <button
                    onClick={bulkApprove}
                    className="px-3 py-1.5 rounded-md text-xs font-inter bg-ink-black text-white hover:opacity-90 transition-opacity"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => removeAssetsFromCampaign(bulkSelected)}
                    className="px-3 py-1.5 rounded-md text-xs font-inter text-red-500 hover:bg-red-50 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            {/* Assets */}
            {filteredAssets.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-lg border border-soft-grey">
                <PackageOpen className="w-10 h-10 text-soft-grey mx-auto mb-3" />
                <p className="text-sm text-metadata-grey mb-1">No assets in this campaign yet</p>
                <p className="text-xs text-metadata-grey mb-4">Add existing assets or create a new one</p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={() => {
                      fetchAvailableAssets();
                      setShowAddModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Assets
                  </button>
                  <Link
                    to={`/studio/editor?campaign=${campaign.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-soft-grey text-ink-black rounded-lg text-sm font-inter font-medium hover:bg-paper transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    Create New
                  </Link>
                </div>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className={`bg-white rounded-lg border transition-all group ${
                      bulkSelected.includes(asset.id)
                        ? "border-easel-green ring-1 ring-easel-green/20"
                        : "border-soft-grey hover:border-easel-green/40"
                    }`}
                  >
                    {/* Thumbnail */}
                    <div
                      className="aspect-[4/5] bg-deep-charcoal/5 rounded-t-lg overflow-hidden relative cursor-pointer"
                      onClick={() => toggleBulkSelect(asset.id)}
                    >
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center px-4">
                          <p className={`font-garamond text-lg font-semibold text-ink-black line-clamp-2 ${asset.color_mode === "Editorial Black" || asset.color_mode === "Image Full-Bleed" ? "text-white" : ""}`}>
                            {asset.copy_headline || asset.title}
                          </p>
                          <p className="text-[10px] text-metadata-grey mt-1 font-inter">{asset.template_family}</p>
                        </div>
                      </div>
                      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link
                          to={`/studio/editor?asset=${asset.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="w-7 h-7 rounded-md bg-white/90 flex items-center justify-center text-ink-black hover:bg-easel-green hover:text-white transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                      <div className="absolute top-2 left-2">
                        <div
                          className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                            bulkSelected.includes(asset.id)
                              ? "bg-easel-green border-easel-green"
                              : "bg-white/80 border-soft-grey"
                          }`}
                        >
                          {bulkSelected.includes(asset.id) && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </div>
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize">
                          {asset.entity_type}
                        </span>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${statusBadge(asset.approval_status)}`}>
                          {asset.approval_status}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey mb-2">
                        <span className={`w-1.5 h-1.5 rounded-full ${qualityDot(asset.quality_status)}`} />
                        {asset.quality_status}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-metadata-grey flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {timeAgo(asset.updated_at)}
                        </span>
                        <button
                          onClick={() => removeAssetsFromCampaign([asset.id])}
                          className="text-[11px] text-metadata-grey hover:text-red-500 transition-colors flex items-center gap-1"
                        >
                          <Unlink className="w-3 h-3" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                {filteredAssets.map((asset, i) => (
                  <div
                    key={asset.id}
                    className={`flex items-center gap-4 p-4 ${i !== filteredAssets.length - 1 ? "border-b border-soft-grey" : ""} hover:bg-paper/50 transition-colors`}
                  >
                    <button
                      onClick={() => toggleBulkSelect(asset.id)}
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        bulkSelected.includes(asset.id)
                          ? "bg-easel-green border-easel-green"
                          : "border-soft-grey hover:border-easel-green"
                      }`}
                    >
                      {bulkSelected.includes(asset.id) && <CheckCircle2 className="w-3 h-3 text-white" />}
                    </button>
                    <div className="w-12 h-12 rounded-md bg-deep-charcoal/5 flex items-center justify-center shrink-0">
                      <Image className="w-5 h-5 text-metadata-grey" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-garamond text-sm font-semibold text-ink-black truncate">
                        {asset.copy_headline || asset.title}
                      </h3>
                      <p className="text-[11px] text-metadata-grey mt-0.5">
                        {asset.template_family} · {asset.color_mode} · {asset.format}
                      </p>
                    </div>
                    <div className="hidden sm:flex items-center gap-2">
                      <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize">
                        {asset.entity_type}
                      </span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${statusBadge(asset.approval_status)}`}>
                        {asset.approval_status}
                      </span>
                      {asset.version_number > 0 && (
                        <span className="text-[10px] text-metadata-grey">v{asset.version_number}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Link
                        to={`/studio/editor?asset=${asset.id}`}
                        className="p-1.5 rounded-md text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        onClick={() => removeAssetsFromCampaign([asset.id])}
                        className="p-1.5 rounded-md text-metadata-grey hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Brief Tab */}
        {activeTab === "brief" && campaign && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div />
              <button
                onClick={handleAiSuggest}
                disabled={aiLoading || !!aiJobId}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-easel-green text-white rounded-lg text-sm font-inter font-medium hover:opacity-90 transition-opacity disabled:opacity-40 whitespace-nowrap"
              >
                {aiLoading || aiJobId ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                {aiJobId ? "Generating..." : "AI Suggest Strategy"}
              </button>
            </div>

            {aiJobId && (
              <AIJobStatusPanel
                jobId={aiJobId}
                onComplete={(job) => {
                  setAiLoading(false);
                  if (job.outputJson) {
                    setAiResults(job.outputJson);
                  }
                }}
                onError={() => setAiLoading(false)}
              />
            )}

            {aiResults && (
              <div className="bg-white border border-soft-grey rounded-lg p-4">
                <h3 className="font-garamond text-lg font-semibold text-ink-black mb-3">AI Strategy Suggestions</h3>
                <pre className="text-xs font-inter text-metadata-grey bg-paper rounded-md p-3 overflow-x-auto max-h-80">
                  {JSON.stringify(aiResults, null, 2)}
                </pre>
              </div>
            )}

            <CampaignBriefEditor
              campaign={campaign}
              onSave={handleSaveBrief}
              saving={saving}
              onGenerateFromBrief={handleGenerateFromBrief}
            />
          </div>
        )}

        {/* Belief Paths Tab */}
        {activeTab === "belief-paths" && (
          <BeliefPathEditor
            campaignId={campaign.id}
            organizationId={organizationId}
          />
        )}

        {/* Message Architecture Tab */}
        {activeTab === "message-architecture" && (
          <MessageArchitectureEditor
            campaignId={campaign.id}
            organizationId={organizationId}
          />
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="max-w-3xl">
            <div className="bg-white rounded-lg border border-soft-grey p-6">
              <h2 className="font-garamond text-xl font-semibold text-ink-black mb-1">Campaign Settings</h2>
              <p className="text-xs text-metadata-grey mb-6">Defaults applied to new assets created in this campaign.</p>

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Campaign Name</label>
                  <input
                    type="text"
                    value={editForm.name || ""}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Description</label>
                  <textarea
                    value={editForm.description || ""}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Content Type</label>
                    <select
                      value={editForm.entity_type || ""}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, entity_type: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    >
                      <option value="">Mixed</option>
                      {ENTITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Brand Strictness</label>
                    <select
                      value={editForm.brand_strictness || "balanced"}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, brand_strictness: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    >
                      {STRICTNESS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Default Color Mode</label>
                    <select
                      value={editForm.default_color_mode || ""}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, default_color_mode: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    >
                      <option value="">No default</option>
                      {COLOR_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Default Typography</label>
                    <select
                      value={editForm.default_typography_mode || ""}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, default_typography_mode: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    >
                      <option value="">No default</option>
                      {TYPOGRAPHY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Default Logo Position</label>
                  <div className="flex flex-wrap gap-2">
                    {LOGO_OPTIONS.map((pos) => (
                      <button
                        key={pos}
                        onClick={() => setEditForm((prev) => ({ ...prev, default_logo_position: pos }))}
                        className={`px-3 py-1.5 rounded-md text-xs font-inter capitalize transition-colors border ${
                          editForm.default_logo_position === pos
                            ? "bg-easel-green/10 border-easel-green text-easel-green"
                            : "bg-white border-soft-grey text-metadata-grey hover:border-easel-green/40"
                        }`}
                      >
                        {pos.replace("-", " ")}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-soft-grey">
                  <button
                    onClick={toggleStatus}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-inter font-medium transition-colors ${
                      campaign.status === "active"
                        ? "text-metadata-grey hover:text-ink-black hover:bg-paper"
                        : "text-easel-green hover:bg-easel-green/10"
                    }`}
                  >
                    {campaign.status === "active" ? (
                      <>
                        <Archive className="w-4 h-4" />
                        Archive Campaign
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        Reactivate Campaign
                      </>
                    )}
                  </button>
                  <button
                    onClick={saveSettings}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Assets Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-xl w-full max-w-3xl max-h-[80vh] flex flex-col shadow-lg">
            <div className="flex items-center justify-between p-5 border-b border-soft-grey">
              <div>
                <h2 className="font-garamond text-lg font-semibold text-ink-black">Add Assets to Campaign</h2>
                <p className="text-xs text-metadata-grey mt-0.5">Select unassigned assets to add to &ldquo;{campaign?.name}&rdquo;</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-soft-grey">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
                <input
                  type="text"
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  placeholder="Search available assets..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {filteredAvailable.length === 0 ? (
                <div className="text-center py-8">
                  <PackageOpen className="w-8 h-8 text-soft-grey mx-auto mb-2" />
                  <p className="text-sm text-metadata-grey">
                    {addSearch ? "No assets match your search" : "No unassigned assets available"}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredAvailable.map((asset) => {
                    const selected = bulkSelected.includes(asset.id);
                    return (
                      <button
                        key={asset.id}
                        onClick={() => toggleBulkSelect(asset.id)}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                          selected
                            ? "border-easel-green bg-easel-green/5"
                            : "border-soft-grey hover:border-easel-green/30 hover:bg-paper/50"
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            selected ? "bg-easel-green border-easel-green" : "border-soft-grey"
                          }`}
                        >
                          {selected && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </div>
                        <div className="w-10 h-10 rounded-md bg-deep-charcoal/5 flex items-center justify-center shrink-0">
                          <Image className="w-4 h-4 text-metadata-grey" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-ink-black font-inter truncate">
                            {asset.copy_headline || asset.title}
                          </p>
                          <p className="text-[11px] text-metadata-grey mt-0.5">
                            {asset.template_family} · {asset.color_mode}
                          </p>
                        </div>
                        <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize shrink-0">
                          {asset.entity_type}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between p-4 border-t border-soft-grey">
              <span className="text-xs text-metadata-grey font-inter">
                {bulkSelected.filter((id) => filteredAvailable.some((a) => a.id === id)).length} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setBulkSelected([]);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const toAdd = bulkSelected.filter((id) => filteredAvailable.some((a) => a.id === id));
                    if (toAdd.length) addAssetsToCampaign(toAdd);
                  }}
                  disabled={!bulkSelected.some((id) => filteredAvailable.some((a) => a.id === id))}
                  className="px-4 py-2 rounded-lg text-sm font-inter bg-easel-green text-white hover:opacity-90 transition-opacity disabled:opacity-40"
                >
                  Add to Campaign
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-red-500" />
              </div>
              <h2 className="font-garamond text-lg font-semibold text-ink-black">Delete Campaign?</h2>
            </div>
            <p className="text-sm text-metadata-grey mb-6">
              This will unassign all {assets.length} assets from this campaign and permanently delete the campaign. Assets themselves will not be deleted.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={deleteCampaign}
                className="px-4 py-2 rounded-lg text-sm font-inter bg-red-500 text-white hover:opacity-90 transition-opacity"
              >
                Delete Campaign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}