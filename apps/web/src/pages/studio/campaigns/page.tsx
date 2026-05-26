import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  FolderOpen,
  ArrowRight,
  Image,
  CheckCircle2,
  Clock,
  Users,
  Search,
  Filter,
  X,
  Loader2,
  Save,
  Archive,
  RotateCcw,
  LayoutGrid,
  Settings,
  AlertCircle,
  ChevronDown,
  Building2,
  BellOff,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { BrandConfigProvider } from "@/contexts/BrandConfigContext";
import { useBrandConfig } from "@/contexts/BrandConfigContext";

interface Campaign {
  id: number;
  name: string;
  description: string;
  entity_type: string;
  default_color_mode: string;
  default_typography_mode: string;
  default_logo_position: string;
  brand_strictness: string;
  status: string;
  created_at: string;
  organization_id?: number;
}

interface AssetCount {
  campaign_id: number;
  count: number;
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

const TYPOGRAPHY_OPTIONS = ["Inter-led", "EB Garamond-led", "Mixed"];

const STRICTNESS_OPTIONS = [
  { value: "strict", label: "Strict" },
  { value: "balanced", label: "Balanced" },
  { value: "experimental", label: "Experimental" },
];

export default function StudioCampaigns() {
  return (
    <BrandConfigProvider>
      <CampaignsContent />
    </BrandConfigProvider>
  );
}

function CampaignsContent() {
  const { organizationId, user } = useBrandConfig();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [assetCounts, setAssetCounts] = useState<Record<number, number>>({});
  const [mutedCampaignIds, setMutedCampaignIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterMuted, setFilterMuted] = useState<"all" | "muted" | "unmuted">("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const [newCampaign, setNewCampaign] = useState<Partial<Campaign>>({
    name: "",
    description: "",
    entity_type: "",
    default_color_mode: "",
    default_typography_mode: "",
    brand_strictness: "balanced",
    status: "active",
  });

  useEffect(() => {
    fetchCampaigns();
  }, [organizationId, user?.id]);

  async function fetchCampaigns() {
    setLoading(true);
    setAssetCounts({});
    setMutedCampaignIds(new Set());

    if (!organizationId) {
      setCampaigns([]);
      setLoading(false);
      return;
    }

    const { data: campaignsData } = await supabase
      .from("studio_campaigns")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    const campaignsList = campaignsData || [];
    setCampaigns(campaignsList);

    // Fetch asset counts per campaign scoped to this org
    if (campaignsList.length > 0) {
      const { data: assetsData } = await supabase
        .from("studio_assets")
        .select("campaign_id, id")
        .eq("organization_id", organizationId)
        .not("campaign_id", "is", null);

      const counts: Record<number, number> = {};
      campaignsList.forEach((c) => (counts[c.id] = 0));
      (assetsData || []).forEach((a) => {
        if (a.campaign_id != null) {
          counts[a.campaign_id] = (counts[a.campaign_id] || 0) + 1;
        }
      });
      setAssetCounts(counts);

      // Fetch per-campaign mute filters for current user
      if (user?.id) {
        const { data: muteData } = await supabase
          .from("studio_notification_campaign_filters")
          .select("campaign_id, muted")
          .eq("user_id", user.id)
          .eq("organization_id", organizationId)
          .in("campaign_id", campaignsList.map((c) => c.id));

        const muted = new Set<number>();
        (muteData || []).forEach((row) => {
          if (row.muted) muted.add(row.campaign_id);
        });
        setMutedCampaignIds(muted);
      }
    }

    setLoading(false);
  }

  async function seedDemoStrategyGraph(campaignId: number, orgId: number | null) {
    const demoNodes = [
      {
        campaign_id: campaignId,
        organization_id: orgId,
        node_type: "audience_node",
        label: "Urban professionals 25-40",
        description: "Design-conscious, sustainability-minded, disposable income $80k+. They research purchases and value transparency.",
        position_x: 100,
        position_y: 240,
        status: "active",
        sort_order: 1,
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        node_type: "problem_node",
        label: "Can't find premium sustainable products",
        description: "Existing sustainable options feel cheap or preachy. Premium brands lack eco-credentials. No brand bridges this gap convincingly.",
        position_x: 340,
        position_y: 100,
        status: "active",
        sort_order: 2,
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        node_type: "positioning_node",
        label: "Craftsmanship meets conscience",
        description: "Position the brand as the only option where premium quality and genuine sustainability coexist without compromise.",
        position_x: 340,
        position_y: 380,
        status: "active",
        sort_order: 3,
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        node_type: "usp_node",
        label: "Lifetime warranty + Carbon-neutral certified",
        description: "Every product comes with an unconditional lifetime warranty. Full supply chain is certified carbon-neutral by Climate Neutral.",
        position_x: 580,
        position_y: 100,
        status: "active",
        sort_order: 4,
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        node_type: "proof_point_node",
        label: "B-Corp certified ★ 4.8 from 10k+ reviews",
        description: "Certified B-Corporation since 2022. 10,400+ verified reviews averaging 4.8 stars. 100% recycled packaging, 1% for the planet member.",
        position_x: 580,
        position_y: 380,
        status: "active",
        sort_order: 5,
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        node_type: "message_angle_node",
        label: "Built to last a lifetime. Proven by thousands.",
        description: "Lead with durability and social proof. Frame sustainability as a natural outcome of making things that don't need replacing.",
        position_x: 820,
        position_y: 200,
        status: "active",
        sort_order: 6,
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        node_type: "cta_node",
        label: "Shop the Collection — discover, don't hard-sell",
        description: "Soft conversion approach. Invite exploration rather than pushing purchase. Use 'Discover' / 'Explore' language over 'Buy Now'.",
        position_x: 1060,
        position_y: 200,
        status: "active",
        sort_order: 7,
      },
    ];

    const { data: createdNodes } = await supabase
      .from("studio_campaign_strategy_nodes")
      .insert(demoNodes)
      .select("id, node_type");

    if (!createdNodes || createdNodes.length < 2) return;

    const nodeMap: Record<string, number> = {};
    createdNodes.forEach((n: { id: number; node_type: string }) => {
      nodeMap[n.node_type] = n.id;
    });

    const demoEdges = [
      {
        campaign_id: campaignId,
        organization_id: orgId,
        source_node_id: nodeMap["audience_node"],
        target_node_id: nodeMap["problem_node"],
        relationship_type: "motivates",
        label: "creates demand for",
        description: "This audience's unmet expectations drive the core problem",
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        source_node_id: nodeMap["problem_node"],
        target_node_id: nodeMap["positioning_node"],
        relationship_type: "leads_to",
        label: "calls for",
        description: "The market gap directly informs the brand positioning",
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        source_node_id: nodeMap["positioning_node"],
        target_node_id: nodeMap["usp_node"],
        relationship_type: "requires",
        label: "demands proof via",
        description: "Positioning needs concrete differentiators to be credible",
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        source_node_id: nodeMap["usp_node"],
        target_node_id: nodeMap["proof_point_node"],
        relationship_type: "proves",
        label: "validated by",
        description: "USP claims are substantiated by third-party proof points",
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        source_node_id: nodeMap["proof_point_node"],
        target_node_id: nodeMap["message_angle_node"],
        relationship_type: "leads_to",
        label: "informs",
        description: "Social proof shapes the core message angle",
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        source_node_id: nodeMap["message_angle_node"],
        target_node_id: nodeMap["cta_node"],
        relationship_type: "leads_to",
        label: "converts to",
        description: "Message angle determines the CTA framing",
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        source_node_id: nodeMap["audience_node"],
        target_node_id: nodeMap["cta_node"],
        relationship_type: "motivates",
        label: "prefers",
        description: "This audience responds better to discovery-oriented CTAs",
      },
    ];

    await supabase.from("studio_campaign_strategy_edges").insert(demoEdges);
  }

  async function seedDemoMessageArchitecture(campaignId: number, orgId: number | null) {
    const demoPillars = [
      {
        campaign_id: campaignId,
        organization_id: orgId,
        name: "Built to Last — durability without compromise",
        description: "Every product is engineered for decades of use, backed by an unconditional lifetime warranty. This is not fast fashion sustainability.",
        hierarchy_level: 1,
        sort_order: 1,
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        name: "Proven by Thousands — social proof at scale",
        description: "10,400+ verified reviews averaging 4.8 stars. Real people, real experiences. Numbers don't lie.",
        hierarchy_level: 1,
        sort_order: 2,
      },
      {
        campaign_id: campaignId,
        organization_id: orgId,
        name: "Carbon Neutral, Actually — no greenwashing",
        description: "Full supply chain certified carbon-neutral by Climate Neutral. 100% recycled packaging. 1% for the Planet member. This is the real deal.",
        hierarchy_level: 2,
        sort_order: 3,
      },
    ];

    const { data: createdPillars } = await supabase
      .from("studio_campaign_message_pillars")
      .insert(demoPillars)
      .select("id, name");

    if (!createdPillars || createdPillars.length === 0) return;

    const pillarMap: Record<string, number> = {};
    createdPillars.forEach((p: { id: number; name: string }) => {
      pillarMap[p.name] = p.id;
    });

    const durabilityId = pillarMap["Built to Last — durability without compromise"];
    const proofId = pillarMap["Proven by Thousands — social proof at scale"];
    const carbonId = pillarMap["Carbon Neutral, Actually — no greenwashing"];

    const demoRules = [
      // Global tone for instagram
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "instagram", rule_type: "tone_adjustment", content: "Warm, visual-first, aspirational but accessible. Lead with imagery and let copy support. Use conversational, inclusive language.", severity: "warning" },
      // Global tone for linkedin
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "linkedin", rule_type: "tone_adjustment", content: "Thoughtful, authoritative, data-backed. Speak to professionals who value substance. Longer form is acceptable here.", severity: "warning" },
      // Global tone for email
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "email", rule_type: "tone_adjustment", content: "Personal, direct, benefit-forward. Subject lines should create curiosity without clickbait. Body copy should feel like a letter from a friend.", severity: "warning" },
      // Global tone for web
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "web", rule_type: "tone_adjustment", content: "Clear, scannable, action-oriented. Headlines under 10 words. Body copy in digestible chunks. Hero messaging must convey the brand promise in under 3 seconds.", severity: "warning" },

      // Mandatory phrases - durability pillar (all channels)
      { campaign_id: campaignId, organization_id: orgId, pillar_id: durabilityId, channel: "all", rule_type: "mandatory_phrase", content: "lifetime warranty", severity: "warning" },
      { campaign_id: campaignId, organization_id: orgId, pillar_id: durabilityId, channel: "all", rule_type: "mandatory_phrase", content: "built to last", severity: "warning" },

      // Mandatory phrases - proof pillar (all channels)
      { campaign_id: campaignId, organization_id: orgId, pillar_id: proofId, channel: "all", rule_type: "mandatory_phrase", content: "4.8 stars", severity: "warning" },
      { campaign_id: campaignId, organization_id: orgId, pillar_id: proofId, channel: "all", rule_type: "mandatory_phrase", content: "10,000+ reviews", severity: "warning" },

      // Mandatory phrases - carbon pillar (all channels)
      { campaign_id: campaignId, organization_id: orgId, pillar_id: carbonId, channel: "all", rule_type: "mandatory_phrase", content: "carbon-neutral", severity: "warning" },
      { campaign_id: campaignId, organization_id: orgId, pillar_id: carbonId, channel: "all", rule_type: "mandatory_phrase", content: "B-Corp certified", severity: "warning" },

      // Banned words (global, all channels)
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "all", rule_type: "banned_word", content: "eco-friendly", severity: "hard_block" },
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "all", rule_type: "banned_word", content: "green", severity: "hard_block" },
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "all", rule_type: "banned_word", content: "sustainable fashion", severity: "hard_block" },
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "all", rule_type: "banned_word", content: "cheap", severity: "hard_block" },

      // Style rules (global)
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "all", rule_type: "style_rule", content: "Never use scare quotes or air quotes. Be direct, not sarcastic. Earnest over ironic.", severity: "warning" },
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "all", rule_type: "style_rule", content: "Numbers under 10 should be spelled out. Percentages always use the % symbol. Large numbers use commas.", severity: "warning" },
      { campaign_id: campaignId, organization_id: orgId, pillar_id: null, channel: "all", rule_type: "style_rule", content: "Product names are always Capitalized. The brand name is always 'Easel' — never lowercase, never all-caps.", severity: "warning" },
    ];

    await supabase.from("studio_campaign_message_rules").insert(demoRules);
  }

  async function createCampaign() {
    if (!newCampaign.name?.trim() || !organizationId) return;
    setSaving(true);

    const { data } = await supabase
      .from("studio_campaigns")
      .insert([
        {
          name: newCampaign.name,
          description: newCampaign.description || "",
          entity_type: newCampaign.entity_type || null,
          default_color_mode: newCampaign.default_color_mode || null,
          default_typography_mode: newCampaign.default_typography_mode || null,
          brand_strictness: newCampaign.brand_strictness || "balanced",
          status: "active",
          organization_id: organizationId,
        },
      ])
      .select()
      .single();

    if (data) {
      setCampaigns([data, ...campaigns]);
      setAssetCounts((prev) => ({ ...prev, [data.id]: 0 }));
      setShowCreateModal(false);
      setNewCampaign({
        name: "",
        description: "",
        entity_type: "",
        default_color_mode: "",
        default_typography_mode: "",
        brand_strictness: "balanced",
        status: "active",
      });

      // Seed demo strategy graph and message architecture for the new campaign
      seedDemoStrategyGraph(data.id, organizationId);
      seedDemoMessageArchitecture(data.id, organizationId);
    }
    setSaving(false);
  }

  async function toggleCampaignStatus(campaign: Campaign) {
    const next = campaign.status === "active" ? "archived" : "active";
    await supabase
      .from("studio_campaigns")
      .update({ status: next })
      .eq("id", campaign.id);

    setCampaigns(
      campaigns.map((c) => (c.id === campaign.id ? { ...c, status: next } : c))
    );
  }

  const filteredCampaigns = campaigns.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      (c.description || "").toLowerCase().includes(q) ||
      (c.entity_type || "").toLowerCase().includes(q);
    const matchesStatus = filterStatus === "all" || c.status === filterStatus;
    const isMuted = mutedCampaignIds.has(c.id);
    const matchesMuted =
      filterMuted === "all" ||
      (filterMuted === "muted" && isMuted) ||
      (filterMuted === "unmuted" && !isMuted);
    return matchesSearch && matchesStatus && matchesMuted;
  });

  function timeAgo(date: string) {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  const activeCount = campaigns.filter((c) => c.status === "active").length;
  const archivedCount = campaigns.filter((c) => c.status === "archived").length;
  const totalAssets = Object.values(assetCounts || {}).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-screen bg-paper font-inter">
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-garamond text-3xl font-semibold text-ink-black mb-1">
              Campaigns
            </h1>
            <p className="text-sm text-metadata-grey">
              {activeCount} active · {archivedCount} archived · {totalAssets} total assets
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            disabled={!organizationId}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            New Campaign
          </button>
        </div>

        {/* No org selected state */}
        {!organizationId && (
          <div className="mb-6 p-6 bg-white rounded-lg border border-soft-grey text-center">
            <Building2 className="w-8 h-8 text-soft-grey mx-auto mb-3" />
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">
              Select an Organization
            </h3>
            <p className="text-sm text-metadata-grey mb-4 max-w-md mx-auto">
              Choose an organization from the navbar dropdown to see your campaigns and assets.
            </p>
            <Link
              to="/studio/organizations"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
            >
              Go to Organizations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
          </div>
          <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg px-2 py-1">
            <Filter className="w-3.5 h-3.5 text-metadata-grey ml-1" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-xs font-inter text-ink-black bg-transparent outline-none py-1 pr-2"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg px-2 py-1">
            <BellOff className="w-3.5 h-3.5 text-metadata-grey ml-1" />
            <select
              value={filterMuted}
              onChange={(e) => setFilterMuted(e.target.value as "all" | "muted" | "unmuted")}
              className="text-xs font-inter text-ink-black bg-transparent outline-none py-1 pr-2"
            >
              <option value="all">All Notifications</option>
              <option value="muted">Muted Only</option>
              <option value="unmuted">Unmuted Only</option>
            </select>
          </div>
        </div>

        {/* Campaign Grid */}
        {loading ? (
          <div className="text-center py-12 text-metadata-grey text-sm">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3" />
            Loading campaigns...
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="text-center py-16">
            <FolderOpen className="w-10 h-10 text-soft-grey mx-auto mb-3" />
            <p className="text-sm text-metadata-grey mb-1">No campaigns found</p>
            {searchQuery || filterStatus !== "all" || filterMuted !== "all" ? (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setFilterStatus("all");
                  setFilterMuted("all");
                }}
                className="text-sm text-easel-green hover:underline font-inter mt-2"
              >
                Clear filters
              </button>
            ) : (
              <button
                onClick={() => setShowCreateModal(true)}
                disabled={!organizationId}
                className="text-sm text-easel-green hover:underline font-inter mt-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Create your first campaign →
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCampaigns.map((campaign) => {
              const count = assetCounts[campaign.id] || 0;
              return (
                <div
                  key={campaign.id}
                  className="bg-white rounded-lg border border-soft-grey hover:border-easel-green/40 transition-all group"
                >
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {campaign.status === "active" ? (
                          <span className="flex items-center gap-1 text-[10px] text-easel-green font-inter font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-easel-green animate-pulse" />
                            Active
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] text-metadata-grey font-inter font-medium">
                            <Archive className="w-3 h-3" />
                            Archived
                          </span>
                        )}
                        {mutedCampaignIds.has(campaign.id) && (
                          <span className="flex items-center gap-1 text-[10px] text-metadata-grey font-inter font-medium bg-paper px-2 py-0.5 rounded-full">
                            <BellOff className="w-3 h-3" />
                            Muted
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-medium text-metadata-grey font-inter capitalize bg-paper px-2 py-0.5 rounded-full">
                        {campaign.brand_strictness || "balanced"}
                      </span>
                    </div>

                    <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">
                      {campaign.name}
                    </h3>
                    <p className="text-xs text-metadata-grey mb-4 line-clamp-2 min-h-[2.5em]">
                      {campaign.description || "No description"}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-metadata-grey mb-4">
                      <span className="flex items-center gap-1">
                        <Image className="w-3 h-3" />
                        {count} asset{count !== 1 ? "s" : ""}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {timeAgo(campaign.created_at)}
                      </span>
                      {campaign.entity_type && (
                        <span className="flex items-center gap-1 capitalize">
                          <Users className="w-3 h-3" />
                          {campaign.entity_type}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {campaign.default_color_mode && (
                        <span className="text-[10px] bg-paper px-2 py-0.5 rounded-full text-metadata-grey font-inter">
                          {campaign.default_color_mode}
                        </span>
                      )}
                      {campaign.default_typography_mode && (
                        <span className="text-[10px] bg-paper px-2 py-0.5 rounded-full text-metadata-grey font-inter">
                          {campaign.default_typography_mode}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-soft-grey">
                      <button
                        onClick={() => toggleCampaignStatus(campaign)}
                        className="text-[11px] font-inter text-metadata-grey hover:text-ink-black transition-colors"
                      >
                        {campaign.status === "active" ? "Archive" : "Reactivate"}
                      </button>
                      <Link
                        to={`/studio/campaigns/${campaign.id}`}
                        className="text-xs font-inter text-easel-green hover:underline flex items-center gap-1"
                      >
                        Open <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create Campaign Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-lg">
            <div className="flex items-center justify-between p-5 border-b border-soft-grey shrink-0">
              <div>
                <h2 className="font-garamond text-lg font-semibold text-ink-black">Create Campaign</h2>
                <p className="text-xs text-metadata-grey mt-0.5">Set up a new asset grouping with default settings.</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Campaign Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newCampaign.name || ""}
                  onChange={(e) => setNewCampaign((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Summer Brand Campaign 2026"
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Description</label>
                <textarea
                  value={newCampaign.description || ""}
                  onChange={(e) => setNewCampaign((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="What is this campaign for?"
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Content Type</label>
                  <select
                    value={newCampaign.entity_type || ""}
                    onChange={(e) => setNewCampaign((prev) => ({ ...prev, entity_type: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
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
                    value={newCampaign.brand_strictness || "balanced"}
                    onChange={(e) => setNewCampaign((prev) => ({ ...prev, brand_strictness: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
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
                    value={newCampaign.default_color_mode || ""}
                    onChange={(e) => setNewCampaign((prev) => ({ ...prev, default_color_mode: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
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
                    value={newCampaign.default_typography_mode || ""}
                    onChange={(e) => setNewCampaign((prev) => ({ ...prev, default_typography_mode: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  >
                    <option value="">No default</option>
                    {TYPOGRAPHY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 p-5 border-t border-soft-grey shrink-0">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createCampaign}
                disabled={!newCampaign.name?.trim() || saving || !organizationId}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Create Campaign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}