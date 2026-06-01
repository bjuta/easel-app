import { useState, useCallback, useMemo, useEffect } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  Play,
  BarChart3,
  Clock,
  Zap,
  MessageSquare,
  GitCompare,
  Terminal,
  Activity,
  Shield,
  Search,
  Loader2,
  Copy,
  Check,
  Layers,
  Gauge,
  Ban,
  Info,
  BookOpen,
  Radio,
  Target,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Package,
  FlaskConical,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  StatusBadge,
  LoadingSpinner,
  EmptyState,
  ConfirmModal,
  LiveIndicator,
  DetailDrawer,
  HealthCard,
  SeverityBadge,
} from "../components/AdminComponents";
import { useLivePolling } from "@/hooks/useLivePolling";
import { supabase } from "@/lib/supabase";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { apiFetch } from "@/lib/easel-api/http";

// ─── Types ─────────────────────────────────────────────────────

interface ArtDirectionReviewItem {
  id: string;
  organization_id: string;
  research_pack_id?: string;
  item_type: string;
  item_id: string;
  item_name: string;
  source?: string;
  source_path?: string;
  confidence?: number;
  risk_level?: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected" | "needs_changes";
  created_by?: string;
  created_at: string;
  updated_at: string;
  review_notes?: string;
  payload_json?: Record<string, unknown>;
  provenance_json?: Record<string, unknown>;
  validation_warnings?: Array<{ code: string; message: string }>;
  // Activation tracking
  activation_status?: "unactivated" | "activating" | "active" | "deactivating" | "deactivated";
  activated_knowledge_id?: string;
  activated_knowledge_type?: string;
  activated_by_user_id?: string;
  activated_at?: string;
  deactivated_at?: string;
}

interface ResearchPack {
  id: string;
  organization_id: string;
  name: string;
  version: string;
  status: string;
  review_status: string;
  num_reference_schools: number;
  num_specimens: number;
  num_surfaces: number;
  created_at: string;
  updated_at: string;
}

interface KnowledgeRecord {
  id: string;
  organization_id: string;
  research_pack_id?: string;
  source_review_id?: string;
  key: string;
  name?: string;
  version: string;
  status: "active" | "inactive" | "archived";
  created_at: string;
  updated_at?: string;
}

interface MatchedKnowledgeItem {
  id: string;
  type: string;
  name: string;
  key: string;
  confidence: number;
  matchReason: string;
  influence: {
    composition?: string;
    typography?: string;
    color?: string;
    cta?: string;
    imageTreatment?: string;
    layoutLogic?: string;
  };
}

interface PlaygroundResult {
  prompt: string;
  output: string;
  latencyMs: number;
  matchedTrainingItems: MatchedKnowledgeItem[];
  activeKnowledgeCount: number;
  checkedAt: string;
}

// ─── Helpers ───────────────────────────────────────────────────

function reviewStatusConfig(status: string) {
  switch (status) {
    case "approved":
      return { icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50", label: "Approved" };
    case "rejected":
      return { icon: XCircle, color: "text-red-600", bg: "bg-red-50", label: "Rejected" };
    case "needs_changes":
      return { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50", label: "Needs Changes" };
    default:
      return { icon: Clock, color: "text-metadata-grey", bg: "bg-paper", label: "Pending" };
  }
}

function activationStatusConfig(status: string = "unactivated") {
  switch (status) {
    case "active":
      return { icon: Radio, color: "text-green-600", bg: "bg-green-50", label: "Active" };
    case "deactivated":
      return { icon: Ban, color: "text-metadata-grey", bg: "bg-paper", label: "Deactivated" };
    case "activating":
      return { icon: Loader2, color: "text-amber-600", bg: "bg-amber-50", label: "Activating..." };
    case "deactivating":
      return { icon: Loader2, color: "text-red-600", bg: "bg-red-50", label: "Deactivating..." };
    default:
      return { icon: Ban, color: "text-metadata-grey", bg: "bg-paper", label: "Not Activated" };
  }
}

function itemTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    constitution: "Constitution",
    taxonomy: "Taxonomy",
    reference_school: "Reference School",
    surface_system: "Surface System",
    specimen: "Specimen",
    schema: "Schema",
    example: "Example",
    token_change: "Token Change",
    composition_rule: "Composition Rule",
    surface_rule: "Surface Rule",
    cta_intent: "CTA Intent",
    quality_gate: "Quality Gate",
    template_brief: "Template Brief",
    research_pack: "Research Pack",
  };
  return labels[type] || type;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ─── Main Page ─────────────────────────────────────────────────

export default function TrainingDataPage() {
  const { org, loading: orgLoading } = useAdminOrg();

  const [activeTab, setActiveTab] = useState<"pipeline" | "playground" | "knowledge" | "telemetry">("pipeline");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [activationFilter, setActivationFilter] = useState<string>("all");
  const [selectedItem, setSelectedItem] = useState<ArtDirectionReviewItem | null>(null);

  // Action state
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Playground state
  const [playgroundQuery, setPlaygroundQuery] = useState("");
  const [playgroundLoading, setPlaygroundLoading] = useState(false);
  const [playgroundResults, setPlaygroundResults] = useState<PlaygroundResult[]>([]);
  const [playgroundError, setPlaygroundError] = useState<string | null>(null);
  const [expandedInfluences, setExpandedInfluences] = useState<Set<string>>(new Set());

  // Copy state
  const [copied, setCopied] = useState(false);

  // ── Fetch review items from studio_art_direction_reviews ──

  const {
    data: pageData,
    loading: dataLoading,
    isLive,
    isStale,
    lastUpdated,
    pause,
    resume,
    refresh,
    paused,
  } = useLivePolling<{
    reviewItems: ArtDirectionReviewItem[];
    packs: ResearchPack[];
    knowledgeStats: Record<string, number>;
  }>({
    fetcher: async () => {
      if (!org) return { reviewItems: [], packs: [], knowledgeStats: {} };

      const [reviewRes, packRes, constRes, taxRes, rsRes, ssRes, specRes] = await Promise.all([
        supabase
          .from("studio_art_direction_reviews")
          .select("*")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("studio_research_packs")
          .select("*")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase.from("art_direction_constitutions").select("id", { count: "exact" }).eq("organization_id", org.id).eq("status", "active"),
        supabase.from("art_direction_taxonomies").select("id", { count: "exact" }).eq("organization_id", org.id).eq("status", "active"),
        supabase.from("art_direction_reference_schools").select("id", { count: "exact" }).eq("organization_id", org.id).eq("status", "active"),
        supabase.from("art_direction_surface_systems").select("id", { count: "exact" }).eq("organization_id", org.id).eq("status", "active"),
        supabase.from("art_direction_specimens").select("id", { count: "exact" }).eq("organization_id", org.id).eq("status", "active"),
      ]);

      return {
        reviewItems: (reviewRes.data || []) as ArtDirectionReviewItem[],
        packs: (packRes.data || []) as ResearchPack[],
        knowledgeStats: {
          constitutions: constRes.count ?? 0,
          taxonomies: taxRes.count ?? 0,
          reference_schools: rsRes.count ?? 0,
          surface_systems: ssRes.count ?? 0,
          specimens: specRes.count ?? 0,
        },
      };
    },
    intervalMs: 8000,
  });

  const { reviewItems = [], packs = [], knowledgeStats = {} } = pageData || {};

  // ── Derived ──────────────────────────────────────────────────

  const allTypes = useMemo(() => [...new Set(reviewItems.map((i) => i.item_type))], [reviewItems]);

  const filteredItems = useMemo(() => {
    let result = reviewItems;
    if (statusFilter !== "all") result = result.filter((i) => i.status === statusFilter);
    if (typeFilter !== "all") result = result.filter((i) => i.item_type === typeFilter);
    if (activationFilter !== "all") result = result.filter((i) => (i.activation_status || "unactivated") === activationFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((i) =>
        i.item_name.toLowerCase().includes(q) ||
        i.item_type.toLowerCase().includes(q) ||
        (i.source || "").toLowerCase().includes(q)
      );
    }
    return result;
  }, [reviewItems, statusFilter, typeFilter, activationFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = reviewItems.length;
    const pending = reviewItems.filter((i) => i.status === "pending").length;
    const approved = reviewItems.filter((i) => i.status === "approved").length;
    const active = reviewItems.filter((i) => i.activation_status === "active").length;
    const totalActiveKnowledge = Object.values(knowledgeStats).reduce((a, b) => a + b, 0);
    return { total, pending, approved, active, totalActiveKnowledge };
  }, [reviewItems, knowledgeStats]);

  // ── Approve / Reject ─────────────────────────────────────────

  const handleReviewAction = useCallback(async (
    item: ArtDirectionReviewItem,
    action: "approve" | "reject" | "request_changes",
    note?: string
  ) => {
    if (!org) return;
    setActionError(null);
    try {
      const res = await apiFetch<{ data: ArtDirectionReviewItem }>(
        `/v1/art-direction/reviews/${item.id}/action`,
        { method: "POST", body: { action, notes: note } }
      );
      if (!res?.data) throw new Error("Action failed");
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed");
    }
  }, [org, refresh]);

  // ── Activate / Deactivate Individual Item ────────────────────

  const handleActivate = useCallback(async (item: ArtDirectionReviewItem) => {
    if (!org) return;
    setActivatingId(item.id);
    setActionError(null);
    try {
      const res = await apiFetch<{ data: { success: boolean; knowledgeId?: string; error?: string } }>(
        `/v1/art-direction/reviews/${item.id}/activate`,
        { method: "POST", body: {} }
      );
      if (!res?.data?.success) throw new Error(res?.data?.error || "Activation failed");
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Activation failed");
    } finally {
      setActivatingId(null);
    }
  }, [org, refresh]);

  const handleDeactivate = useCallback(async (item: ArtDirectionReviewItem) => {
    if (!org) return;
    setDeactivatingId(item.id);
    setActionError(null);
    try {
      const res = await apiFetch<{ data: { success: boolean; error?: string } }>(
        `/v1/art-direction/reviews/${item.id}/deactivate`,
        { method: "POST", body: {} }
      );
      if (!res?.data?.success) throw new Error(res?.data?.error || "Deactivation failed");
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Deactivation failed");
    } finally {
      setDeactivatingId(null);
    }
  }, [org, refresh]);

  // ── Playground ───────────────────────────────────────────────

  const runPlayground = useCallback(async () => {
    if (!playgroundQuery.trim() || !org) return;
    setPlaygroundLoading(true);
    setPlaygroundError(null);
    try {
      const res = await apiFetch<{ data: PlaygroundResult }>(
        "/v1/art-direction/playground",
        {
          method: "POST",
          body: {
            organizationId: String(org.id),
            prompt: playgroundQuery,
          },
        }
      );
      if (!res?.data) throw new Error("Playground run failed");
      setPlaygroundResults((prev) => [res.data, ...prev]);
    } catch (err) {
      setPlaygroundError(err instanceof Error ? err.message : "Playground run failed");
    } finally {
      setPlaygroundLoading(false);
    }
  }, [playgroundQuery, org]);

  const toggleInfluence = (id: string) => {
    setExpandedInfluences((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // ── Render ─────────────────────────────────────────────────

  if (orgLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[300px]">
          <LoadingSpinner text="Checking organization access..." />
        </div>
      </AdminLayout>
    );
  }

  if (!org) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[300px]">
          <EmptyState
            title="Admin access required"
            message="You need to be an active admin or owner of an organization to access the admin modules."
          />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Training Data"
        subtitle="Manage the Easel art direction learning loop: review, approve, and activate mapped records from research packs."
        status={
          <LiveIndicator
            isLive={isLive}
            isStale={isStale}
            lastUpdated={lastUpdated}
            onPause={pause}
            onResume={resume}
            onRefresh={refresh}
            paused={paused}
          />
        }
        primaryAction={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-inter font-medium">
              <Radio className="w-3 h-3" />
              {stats.totalActiveKnowledge} Active Records
            </span>
          </div>
        }
      />

      {/* Role clarification banner */}
      <div className="mb-5 p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-2.5">
        <Info className="w-3.5 h-3.5 text-[#c45d3a] shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-xs text-ink-black font-inter font-medium">
            Two separate concepts:&nbsp;
            <span className="text-green-700">Approve</span> = this record is trusted.&nbsp;
            <span className="text-[#c45d3a]">Activate</span> = this record now influences engine output.
          </p>
          <p className="text-[11px] text-metadata-grey font-inter mt-0.5">
            Approving does NOT automatically activate. The Review Queue (/studio/art-direction/review) is for ingestion review. This page is for dataset governance and activation.
          </p>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        <HealthCard label="Total Items" value={stats.total} />
        <HealthCard label="Pending Review" value={stats.pending} status={stats.pending > 0 ? "warning" : "pass"} />
        <HealthCard label="Approved" value={stats.approved} status="pass" />
        <HealthCard label="Active in Engine" value={stats.active} status={stats.active > 0 ? "pass" : "info"} />
        <HealthCard label="Knowledge Records" value={stats.totalActiveKnowledge} status="pass" />
      </div>

      {actionError && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2">
          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
          <p className="text-xs text-red-700 font-inter">{actionError}</p>
        </div>
      )}

      {/* Tab Bar */}
      <div className="flex items-center gap-1 mb-6 border-b border-soft-grey">
        {[
          { id: "pipeline" as const, label: "Approval Pipeline", icon: Shield },
          { id: "playground" as const, label: "Influence Playground", icon: FlaskConical },
          { id: "knowledge" as const, label: "Active Knowledge", icon: BookOpen },
          { id: "telemetry" as const, label: "Source Packs", icon: Package },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-[11px] font-inter font-medium transition-colors border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? "text-ink-black border-ink-black"
                : "text-metadata-grey border-transparent hover:text-ink-black"
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Pipeline Tab ──────────────────────────────────────── */}
      {activeTab === "pipeline" && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, type, or source..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-ink-black/30"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black bg-white focus:outline-none"
            >
              <option value="all">All Review Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="needs_changes">Needs Changes</option>
            </select>
            <select
              value={activationFilter}
              onChange={(e) => setActivationFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black bg-white focus:outline-none"
            >
              <option value="all">All Activation</option>
              <option value="active">Active</option>
              <option value="unactivated">Not Activated</option>
              <option value="deactivated">Deactivated</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black bg-white focus:outline-none"
            >
              <option value="all">All Types</option>
              {allTypes.map((t) => (
                <option key={t} value={t}>{itemTypeLabel(t)}</option>
              ))}
            </select>
          </div>

          {dataLoading ? (
            <LoadingSpinner text="Loading art direction review items..." />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              title={reviewItems.length === 0 ? "No review items found" : "No items match your filters"}
              message={
                reviewItems.length === 0
                  ? "Upload and map a research pack in Art Direction → Research Packs to populate this pipeline."
                  : "Try adjusting your filters."
              }
            />
          ) : (
            <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
              <div className="px-4 py-2.5 border-b border-soft-grey bg-paper flex items-center justify-between">
                <span className="text-[10px] text-metadata-grey font-inter">{filteredItems.length} of {reviewItems.length} items</span>
                <span className="text-[10px] text-metadata-grey font-inter">Source: <span className="text-ink-black font-medium">studio_art_direction_reviews</span></span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-soft-grey bg-paper">
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Review</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Item</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Type</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Activation</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Source</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-soft-grey/60">
                    {filteredItems.map((item) => {
                      const rs = reviewStatusConfig(item.status);
                      const as_ = activationStatusConfig(item.activation_status);
                      const isActivating = activatingId === item.id;
                      const isDeactivating = deactivatingId === item.id;
                      return (
                        <tr key={item.id} className="hover:bg-paper/50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <rs.icon className={`w-3.5 h-3.5 ${rs.color}`} />
                              <span className="text-[11px] font-inter text-ink-black">{rs.label}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs font-inter font-medium text-ink-black max-w-[200px] truncate">{item.item_name}</p>
                            <p className="text-[10px] text-metadata-grey font-inter">{timeAgo(item.updated_at)}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[11px] font-inter text-metadata-grey bg-paper px-2 py-0.5 rounded-full border border-soft-grey">
                              {itemTypeLabel(item.item_type)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <as_.icon className={`w-3 h-3 ${as_.color} ${(isActivating || isDeactivating) ? "animate-spin" : ""}`} />
                              <span className={`text-[11px] font-inter ${as_.color}`}>{as_.label}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-[10px] text-metadata-grey font-inter max-w-[120px] truncate">{item.source || "—"}</p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setSelectedItem(item)}
                                className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-paper border border-soft-grey transition-colors cursor-pointer"
                                title="View details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Review actions */}
                              {item.status === "pending" && (
                                <>
                                  <button
                                    onClick={() => handleReviewAction(item, "approve")}
                                    className="w-7 h-7 rounded-md flex items-center justify-center text-green-600 hover:bg-green-50 border border-soft-grey transition-colors cursor-pointer"
                                    title="Approve"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleReviewAction(item, "reject")}
                                    className="w-7 h-7 rounded-md flex items-center justify-center text-red-600 hover:bg-red-50 border border-soft-grey transition-colors cursor-pointer"
                                    title="Reject"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}

                              {/* Activation actions — only available for approved items */}
                              {item.status === "approved" && (item.activation_status === "unactivated" || item.activation_status === "deactivated" || !item.activation_status) && (
                                <button
                                  onClick={() => handleActivate(item)}
                                  disabled={isActivating}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-green-600 text-white text-[10px] font-inter font-medium hover:bg-green-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                  title="Activate this record into the engine"
                                >
                                  {isActivating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Radio className="w-3 h-3" />}
                                  Activate
                                </button>
                              )}

                              {item.activation_status === "active" && (
                                <button
                                  onClick={() => handleDeactivate(item)}
                                  disabled={isDeactivating}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-50 text-red-700 border border-red-200 text-[10px] font-inter font-medium hover:bg-red-100 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                  title="Deactivate this record from the engine"
                                >
                                  {isDeactivating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Ban className="w-3 h-3" />}
                                  Deactivate
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Playground Tab ────────────────────────────────────── */}
      {activeTab === "playground" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <h3 className="text-xs font-inter font-semibold text-ink-black mb-2 flex items-center gap-2">
              <FlaskConical className="w-4 h-4" />
              Influence Playground
            </h3>
            <p className="text-[11px] text-metadata-grey font-inter mb-4">
              Run a prompt to see exactly which activated knowledge records shape the output. Only records with <span className="text-green-700 font-medium">active</span> status will appear in the trace. Deactivating a record removes it from future results.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={playgroundQuery}
                onChange={(e) => setPlaygroundQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runPlayground()}
                placeholder='e.g. "social post for fashion brand with minimal composition"'
                className="flex-1 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-ink-black/30"
              />
              <button
                onClick={runPlayground}
                disabled={playgroundLoading || !playgroundQuery.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {playgroundLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                {playgroundLoading ? "Running..." : "Run"}
              </button>
            </div>
            {playgroundError && (
              <p className="mt-2 text-xs text-red-600 font-inter">{playgroundError}</p>
            )}
          </div>

          {playgroundResults.length === 0 ? (
            <EmptyState
              title="No runs yet"
              message="Run a prompt above to see which activated knowledge records influence the output."
            />
          ) : (
            <div className="space-y-4">
              {playgroundResults.map((result, idx) => (
                <div key={idx} className="bg-white rounded-lg border border-soft-grey p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-3.5 h-3.5 text-metadata-grey" />
                      <p className="text-xs font-inter font-medium text-ink-black">"{result.prompt}"</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-metadata-grey font-inter">{result.latencyMs}ms</span>
                      <span className="text-[10px] text-metadata-grey font-inter">{result.activeKnowledgeCount} active records checked</span>
                    </div>
                  </div>

                  <div className="bg-paper rounded-lg p-3 border border-soft-grey mb-4">
                    <p className="text-[10px] text-metadata-grey font-inter uppercase tracking-wide mb-1">Engine Output</p>
                    <p className="text-xs font-inter text-ink-black">{result.output}</p>
                  </div>

                  {result.matchedTrainingItems.length === 0 ? (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-100">
                      <p className="text-xs text-amber-700 font-inter">No active knowledge records matched this prompt. Approve and activate records first.</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-[11px] font-inter font-semibold text-ink-black mb-2 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-[#c45d3a]" />
                        Influence Trace — {result.matchedTrainingItems.length} matched records
                      </p>
                      <div className="space-y-2">
                        {result.matchedTrainingItems.map((item) => {
                          const isExpanded = expandedInfluences.has(`${idx}-${item.id}`);
                          const influenceKeys = Object.keys(item.influence).filter(
                            (k) => item.influence[k as keyof typeof item.influence]
                          );
                          return (
                            <div key={item.id} className="rounded-lg border border-soft-grey overflow-hidden">
                              <button
                                onClick={() => toggleInfluence(`${idx}-${item.id}`)}
                                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-paper/50 transition-colors cursor-pointer text-left"
                              >
                                <div className="flex-1 flex items-center gap-2 min-w-0">
                                  <span className="text-[10px] font-inter text-metadata-grey bg-paper border border-soft-grey px-1.5 py-0.5 rounded shrink-0">
                                    {itemTypeLabel(item.type)}
                                  </span>
                                  <span className="text-xs font-inter font-medium text-ink-black truncate">{item.name}</span>
                                  <span className="text-[10px] text-metadata-grey font-inter shrink-0">{item.matchReason}</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[10px] font-inter text-green-600 bg-green-50 px-1.5 py-0.5 rounded">
                                    {Math.round(item.confidence * 100)}% match
                                  </span>
                                  {isExpanded ? <ChevronDown className="w-3 h-3 text-metadata-grey" /> : <ChevronRight className="w-3 h-3 text-metadata-grey" />}
                                </div>
                              </button>
                              {isExpanded && influenceKeys.length > 0 && (
                                <div className="px-3 pb-3 pt-0 border-t border-soft-grey bg-paper/30">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                                    {influenceKeys.map((k) => (
                                      <div key={k} className="text-[10px] font-inter">
                                        <span className="font-semibold text-metadata-grey uppercase tracking-wide">{k.replace(/([A-Z])/g, " $1").trim()}: </span>
                                        <span className="text-ink-black">{item.influence[k as keyof typeof item.influence]}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Knowledge Tab ─────────────────────────────────────── */}
      {activeTab === "knowledge" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <h3 className="text-xs font-inter font-semibold text-ink-black mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Active Knowledge Records
            </h3>
            <p className="text-[11px] text-metadata-grey font-inter mb-4">
              These are the records currently influencing the art direction engine. Deactivating a review item removes it from this pool.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {Object.entries(knowledgeStats).map(([type, count]) => (
                <div key={type} className="rounded-lg border border-soft-grey p-3 text-center">
                  <p className="text-lg font-inter font-semibold text-ink-black">{count}</p>
                  <p className="text-[10px] text-metadata-grey font-inter mt-0.5 capitalize">{type.replace(/_/g, " ")}</p>
                  <div className="mt-1">
                    {count > 0 ? (
                      <span className="text-[9px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded font-inter">Active</span>
                    ) : (
                      <span className="text-[9px] text-metadata-grey bg-paper px-1.5 py-0.5 rounded font-inter">Empty</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {stats.totalActiveKnowledge === 0 && (
              <div className="mt-4 p-4 rounded-lg bg-amber-50 border border-amber-100">
                <p className="text-xs text-amber-800 font-inter font-medium">No active knowledge records</p>
                <p className="text-[11px] text-amber-700 font-inter mt-0.5">
                  To populate the engine: 1. Go to Art Direction → Research Packs. 2. Upload and map a pack. 3. Review items in the Review Queue. 4. Return here and activate approved items.
                </p>
              </div>
            )}

            {/* Active items from the pipeline */}
            <div className="mt-4">
              <h4 className="text-[11px] font-inter font-semibold text-ink-black mb-2">Active Items in This Pipeline</h4>
              {reviewItems.filter((i) => i.activation_status === "active").length === 0 ? (
                <p className="text-xs text-metadata-grey font-inter">No active items yet. Approve and then activate items from the pipeline.</p>
              ) : (
                <div className="space-y-1">
                  {reviewItems
                    .filter((i) => i.activation_status === "active")
                    .map((item) => (
                      <div key={item.id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-green-50 border border-green-100">
                        <Radio className="w-3 h-3 text-green-600 shrink-0" />
                        <span className="text-xs font-inter font-medium text-ink-black">{item.item_name}</span>
                        <span className="text-[10px] text-metadata-grey font-inter bg-white border border-soft-grey px-1.5 py-0.5 rounded">{itemTypeLabel(item.item_type)}</span>
                        <span className="ml-auto text-[10px] text-green-700 font-inter">{item.activated_at ? `Activated ${timeAgo(item.activated_at)}` : "Active"}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Source Packs Tab ──────────────────────────────────── */}
      {activeTab === "telemetry" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <h3 className="text-xs font-inter font-semibold text-ink-black mb-3 flex items-center gap-2">
              <Package className="w-4 h-4" />
              Source Research Packs
            </h3>
            <p className="text-[11px] text-metadata-grey font-inter mb-4">
              These are the research packs that have been uploaded for this organization. Map a pack to create reviewable items in the pipeline.
            </p>
            {packs.length === 0 ? (
              <EmptyState
                title="No research packs"
                message="Upload a research pack from Art Direction → Research Packs to start the pipeline."
              />
            ) : (
              <div className="space-y-2">
                {packs.map((pack) => (
                  <div key={pack.id} className="rounded-lg border border-soft-grey p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-inter font-semibold text-ink-black">{pack.name}</p>
                        <p className="text-[10px] text-metadata-grey font-inter">v{pack.version} · {pack.num_reference_schools} reference schools · {pack.num_specimens} specimens</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={pack.status === "activated" ? "pass" : pack.status === "mapped" ? "info" : "warning"}
                          label={pack.status}
                          size="sm"
                        />
                        <StatusBadge
                          status={pack.review_status === "approved" ? "pass" : "warning"}
                          label={`review: ${pack.review_status}`}
                          size="sm"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Detail Drawer ─────────────────────────────────────── */}
      <DetailDrawer
        open={!!selectedItem}
        title={selectedItem?.item_name || ""}
        onClose={() => setSelectedItem(null)}
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Review Status</p>
                <p className="text-xs font-inter font-medium text-ink-black capitalize mt-0.5">{selectedItem.status}</p>
              </div>
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Activation</p>
                <p className="text-xs font-inter font-medium text-ink-black mt-0.5">{selectedItem.activation_status || "unactivated"}</p>
              </div>
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Type</p>
                <p className="text-xs font-inter text-ink-black mt-0.5">{itemTypeLabel(selectedItem.item_type)}</p>
              </div>
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Confidence</p>
                <p className="text-xs font-inter text-ink-black mt-0.5">{selectedItem.confidence !== undefined ? `${Math.round(selectedItem.confidence * 100)}%` : "—"}</p>
              </div>
            </div>

            {selectedItem.source && (
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter mb-0.5">Source</p>
                <p className="text-xs font-inter text-ink-black">{selectedItem.source}</p>
                {selectedItem.source_path && (
                  <p className="text-[10px] text-metadata-grey font-mono mt-1">{selectedItem.source_path}</p>
                )}
              </div>
            )}

            {selectedItem.review_notes && (
              <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
                <p className="text-[10px] text-amber-700 font-medium font-inter mb-0.5">Review Notes</p>
                <p className="text-xs text-amber-800 font-inter">{selectedItem.review_notes}</p>
              </div>
            )}

            {selectedItem.activated_knowledge_id && (
              <div className="bg-green-50 border border-green-100 rounded-lg p-3">
                <p className="text-[10px] text-green-700 font-medium font-inter mb-0.5">Active Knowledge Record</p>
                <p className="text-[10px] text-green-800 font-mono">{selectedItem.activated_knowledge_id}</p>
                <p className="text-[10px] text-green-700 font-inter">Type: {selectedItem.activated_knowledge_type}</p>
                {selectedItem.activated_at && (
                  <p className="text-[10px] text-green-700 font-inter">Activated {timeAgo(selectedItem.activated_at)}</p>
                )}
              </div>
            )}

            {selectedItem.payload_json && Object.keys(selectedItem.payload_json).length > 0 && (
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] text-metadata-grey font-inter uppercase tracking-wide">Payload JSON</p>
                  <button
                    onClick={() => handleCopy(JSON.stringify(selectedItem.payload_json, null, 2))}
                    className="w-6 h-6 flex items-center justify-center rounded text-metadata-grey hover:text-ink-black transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
                <pre className="text-[10px] font-mono text-ink-black overflow-x-auto max-h-64 overflow-y-auto">
                  {JSON.stringify(selectedItem.payload_json, null, 2)}
                </pre>
              </div>
            )}

            {selectedItem.validation_warnings && selectedItem.validation_warnings.length > 0 && (
              <div>
                <p className="text-[10px] text-metadata-grey font-inter uppercase tracking-wide mb-2">Validation Warnings</p>
                <div className="space-y-1">
                  {selectedItem.validation_warnings.map((w, i) => (
                    <div key={i} className="p-2 rounded-md bg-amber-50 border border-amber-100">
                      <p className="text-[10px] font-semibold text-amber-700 font-inter">{w.code}</p>
                      <p className="text-[10px] text-amber-600 font-inter">{w.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick actions from drawer */}
            {selectedItem.status === "pending" && (
              <div className="flex gap-2 pt-2 border-t border-soft-grey">
                <button
                  onClick={() => { handleReviewAction(selectedItem, "approve"); setSelectedItem(null); }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-green-600 text-white text-xs font-inter font-medium hover:bg-green-700 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve
                </button>
                <button
                  onClick={() => { handleReviewAction(selectedItem, "reject"); setSelectedItem(null); }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-inter font-medium hover:bg-red-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject
                </button>
              </div>
            )}

            {selectedItem.status === "approved" && (!selectedItem.activation_status || selectedItem.activation_status === "unactivated" || selectedItem.activation_status === "deactivated") && (
              <button
                onClick={() => { handleActivate(selectedItem); setSelectedItem(null); }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-green-600 text-white text-xs font-inter font-medium hover:bg-green-700 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" />
                Activate to Engine
              </button>
            )}

            {selectedItem.activation_status === "active" && (
              <button
                onClick={() => { handleDeactivate(selectedItem); setSelectedItem(null); }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-inter font-medium hover:bg-red-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                Deactivate from Engine
              </button>
            )}
          </div>
        )}
      </DetailDrawer>
    </AdminLayout>
  );
}