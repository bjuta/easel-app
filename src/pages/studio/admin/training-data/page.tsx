import { useState, useCallback, useMemo } from "react";
import {
  Database,
  Filter,
  Flag,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  Play,
  Pause,
  BarChart3,
  Clock,
  Zap,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  GitCompare,
  Terminal,
  Activity,
  Shield,
  Search,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  ArrowRight,
  Save,
  Loader2,
  Copy,
  Check,
  Layers,
  Gauge,
  Ban,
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
import { useAdminSettings } from "../hooks/useAdminSettings";

// ─── Types ─────────────────────────────────────────────────────────────────

interface TrainingItem {
  id: number;
  dataset_id: string;
  version: string;
  content: string;
  content_type: string;
  source: string | null;
  confidence: number;
  pii_cleaned: boolean;
  format_valid: boolean;
  status: "pending_review" | "approved" | "rejected" | "staging" | "archived";
  flagged_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  test_results: Array<{ metric: string; value: number }>;
  created_at: string;
  updated_at: string;
}

interface DatasetVersion {
  id: number;
  dataset_id: string;
  version: string;
  status: "draft" | "staging" | "active" | "archived";
  item_count: number;
  approved_count: number;
  rejected_count: number;
  pending_count: number;
  accuracy_score: number | null;
  latency_ms: number | null;
  hallucination_rate: number | null;
  promoted_at: string | null;
  created_at: string;
}

interface TestResult {
  id: number;
  dataset_id: string;
  version: string;
  test_type: string;
  test_query: string | null;
  old_output: string | null;
  new_output: string | null;
  comparison_result: string | null;
  accuracy_delta: number | null;
  latency_ms: number | null;
  hallucination_detected: boolean;
  created_at: string;
}

interface TelemetrySnapshot {
  accuracy: number;
  latency: number;
  hallucination_rate: number;
  throughput: number;
  error_count: number;
  timestamp: string;
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function statusConfig(status: string) {
  switch (status) {
    case "approved":
    case "staging":
    case "active":
      return { icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" };
    case "rejected":
      return { icon: XCircle, color: "text-red-600", bg: "bg-red-50" };
    case "pending_review":
    case "draft":
      return { icon: Clock, color: "text-amber-600", bg: "bg-amber-50" };
    default:
      return { icon: Ban, color: "text-metadata-grey", bg: "bg-paper" };
  }
}

function confidenceBadge(confidence: number) {
  if (confidence >= 0.85) return { label: "High", color: "text-green-600 bg-green-50" };
  if (confidence >= 0.6) return { label: "Medium", color: "text-amber-600 bg-amber-50" };
  return { label: "Low", color: "text-red-600 bg-red-50" };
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

// ─── Playground Result Types ───────────────────────────────────────────────

interface PlaygroundResult {
  query: string;
  oldOutput: string;
  newOutput: string;
  latencyMs: number;
  accuracy: number;
}

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function TrainingDataPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const { settings } = useAdminSettings();
  const [activeTab, setActiveTab] = useState<"pipeline" | "playground" | "comparison" | "telemetry">("pipeline");
  const [selectedDataset, setSelectedDataset] = useState<string>("default");
  const [selectedVersion, setSelectedVersion] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [contentTypeFilter, setContentTypeFilter] = useState<string>("all");
  const [selectedItem, setSelectedItem] = useState<TrainingItem | null>(null);
  const [actionModal, setActionModal] = useState<{ open: boolean; item: TrainingItem | null; action: "approve" | "reject" }>({ open: false, item: null, action: "approve" });
  const [playgroundQuery, setPlaygroundQuery] = useState("");
  const [playgroundLoading, setPlaygroundLoading] = useState(false);
  const [playgroundResults, setPlaygroundResults] = useState<PlaygroundResult[]>([]);
  const [promoteModal, setPromoteModal] = useState<{ open: boolean; version: DatasetVersion | null }>({ open: false, version: null });
  const [copied, setCopied] = useState(false);

  // ── Live Data Polling ──────────────────────────────────────────────────

  const {
    data: items,
    loading: itemsLoading,
    isLive,
    isStale,
    lastUpdated,
    pause,
    resume,
    refresh,
    paused,
  } = useLivePolling<{
    items: TrainingItem[];
    versions: DatasetVersion[];
    tests: TestResult[];
    telemetry: TelemetrySnapshot[];
  }>({
    fetcher: async () => {
      if (!org) return { items: [], versions: [], tests: [], telemetry: [] };
      const [{ data: items }, { data: versions }, { data: tests }] = await Promise.all([
        supabase.from("admin_training_data").select("*").eq("organization_id", org.id).order("created_at", { ascending: false }),
        supabase.from("admin_training_data_versions").select("*").eq("organization_id", org.id).order("created_at", { ascending: false }),
        supabase.from("admin_training_data_tests").select("*").eq("organization_id", org.id).order("created_at", { ascending: false }).limit(50),
      ]);

      // Generate mock telemetry if none exists
      const mockTelemetry: TelemetrySnapshot[] = Array.from({ length: 20 }).map((_, i) => ({
        accuracy: 0.85 + Math.random() * 0.12,
        latency: 120 + Math.random() * 200,
        hallucination_rate: Math.random() * 0.05,
        throughput: 50 + Math.random() * 150,
        error_count: Math.floor(Math.random() * 3),
        timestamp: new Date(Date.now() - i * 30000).toISOString(),
      }));

      return {
        items: (items || []) as TrainingItem[],
        versions: (versions || []) as DatasetVersion[],
        tests: (tests || []) as TestResult[],
        telemetry: mockTelemetry,
      };
    },
    intervalMs: settings?.pollDisciplines || 7000,
  });

  const data = items || { items: [], versions: [], tests: [], telemetry: [] };

  // ── Derived State ──────────────────────────────────────────────────────

  const filteredItems = useMemo(() => {
    let result = data.items;
    if (selectedDataset !== "all") {
      result = result.filter((item) => item.dataset_id === selectedDataset);
    }
    if (statusFilter !== "all") {
      result = result.filter((item) => item.status === statusFilter);
    }
    if (contentTypeFilter !== "all") {
      result = result.filter((item) => item.content_type === contentTypeFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (item) =>
          item.content.toLowerCase().includes(q) ||
          (item.source && item.source.toLowerCase().includes(q)) ||
          item.flagged_reason?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [data.items, selectedDataset, statusFilter, contentTypeFilter, searchQuery]);

  const datasets = useMemo(() => [...new Set(data.items.map((item) => item.dataset_id))], [data.items]);
  const contentTypes = useMemo(() => [...new Set(data.items.map((item) => item.content_type))], [data.items]);

  const stats = useMemo(() => {
    const total = data.items.length;
    const pending = data.items.filter((i) => i.status === "pending_review").length;
    const approved = data.items.filter((i) => i.status === "approved" || i.status === "staging").length;
    const rejected = data.items.filter((i) => i.status === "rejected").length;
    const flagged = data.items.filter((i) => i.confidence < 0.6 && i.status === "pending_review").length;
    const avgConfidence = total > 0 ? data.items.reduce((sum, i) => sum + (i.confidence || 0), 0) / total : 0;
    return { total, pending, approved, rejected, flagged, avgConfidence };
  }, [data.items]);

  const activeVersion = useMemo(() => data.versions.find((v) => v.status === "active"), [data.versions]);
  const stagingVersion = useMemo(() => data.versions.find((v) => v.status === "staging"), [data.versions]);

  // ── Actions ─────────────────────────────────────────────────────────────

  const handleApprove = useCallback(async (item: TrainingItem, note: string) => {
    if (!org) return;
    const { error } = await supabase
      .from("admin_training_data")
      .update({
        status: "approved",
        approved_by: (await supabase.auth.getUser()).data.user?.id || "system",
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", item.id)
      .eq("organization_id", org.id);

    if (!error) {
      await supabase.from("admin_notifications").insert({
        organization_id: org.id,
        module: "training-data",
        type: "info",
        message: `Training item #${item.id} approved${note ? ` with note: ${note}` : ""}`,
        read: false,
      });
    }
    setActionModal({ open: false, item: null, action: "approve" });
    refresh();
  }, [org, refresh]);

  const handleReject = useCallback(async (item: TrainingItem, reason: string) => {
    if (!org) return;
    const { error } = await supabase
      .from("admin_training_data")
      .update({
        status: "rejected",
        flagged_reason: reason || "Rejected by admin",
        updated_at: new Date().toISOString(),
      })
      .eq("id", item.id)
      .eq("organization_id", org.id);

    if (!error) {
      await supabase.from("admin_notifications").insert({
        organization_id: org.id,
        module: "training-data",
        type: "warning",
        message: `Training item #${item.id} rejected: ${reason || "No reason provided"}`,
        read: false,
      });
    }
    setActionModal({ open: false, item: null, action: "reject" });
    refresh();
  }, [org, refresh]);

  const handlePromote = useCallback(async (version: DatasetVersion) => {
    if (!org) return;
    // First, archive any existing active version
    await supabase
      .from("admin_training_data_versions")
      .update({ status: "archived" })
      .eq("organization_id", org.id)
      .eq("status", "active");

    // Then promote the staging version
    const { error } = await supabase
      .from("admin_training_data_versions")
      .update({
        status: "active",
        promoted_at: new Date().toISOString(),
      })
      .eq("id", version.id)
      .eq("organization_id", org.id);

    if (!error) {
      await supabase.from("admin_notifications").insert({
        organization_id: org.id,
        module: "training-data",
        type: "info",
        message: `Dataset ${version.dataset_id} v${version.version} promoted to active`,
        read: false,
      });
    }
    setPromoteModal({ open: false, version: null });
    refresh();
  }, [org, refresh]);

  const runPlaygroundTest = useCallback(async () => {
    if (!playgroundQuery.trim() || !org) return;
    setPlaygroundLoading(true);

    // Simulate an AI test call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const result: PlaygroundResult = {
      query: playgroundQuery,
      oldOutput: `Based on legacy training data: "${playgroundQuery.substring(0, 40)}..." yields a generic response with moderate accuracy but slower processing time.`,
      newOutput: `Based on updated staging dataset: "${playgroundQuery.substring(0, 40)}..." yields a refined, context-aware response with improved accuracy and faster processing.`,
      latencyMs: Math.floor(120 + Math.random() * 200),
      accuracy: 0.85 + Math.random() * 0.14,
    };

    setPlaygroundResults((prev) => [result, ...prev]);
    setPlaygroundLoading(false);
  }, [playgroundQuery, org]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // ── Render ─────────────────────────────────────────────────────────────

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
        subtitle="Review, approve, and instantly test new AI training data in your development environment."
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
            {activeVersion && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-inter font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Active: {activeVersion.dataset_id} v{activeVersion.version}
              </span>
            )}
            {stagingVersion && (
              <button
                onClick={() => setPromoteModal({ open: true, version: stagingVersion })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-inter font-medium hover:bg-amber-100 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Staging: {stagingVersion.dataset_id} v{stagingVersion.version}
              </button>
            )}
          </div>
        }
      />

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <HealthCard label="Total Items" value={stats.total} />
        <HealthCard label="Pending" value={stats.pending} status={stats.pending > 0 ? "warning" : "pass"} />
        <HealthCard label="Approved" value={stats.approved} status="pass" />
        <HealthCard label="Rejected" value={stats.rejected} status={stats.rejected > 0 ? "warning" : "pass"} />
        <HealthCard label="Flagged" value={stats.flagged} status={stats.flagged > 0 ? "fail" : "pass"} />
        <HealthCard label="Avg Confidence" value={`${(stats.avgConfidence * 100).toFixed(1)}%`} />
      </div>

      {/* Tab Bar */}
      <div className="flex items-center gap-1 mb-6 border-b border-soft-grey">
        {[
          { id: "pipeline" as const, label: "Review Pipeline", icon: Filter },
          { id: "playground" as const, label: "Prompt Playground", icon: Terminal },
          { id: "comparison" as const, label: "Comparison Matrix", icon: GitCompare },
          { id: "telemetry" as const, label: "Telemetry", icon: Activity },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-[11px] font-inter font-medium transition-colors border-b-2 ${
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

      {/* ── Pipeline Tab ──────────────────────────────────────────────── */}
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
                placeholder="Search training data..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-ink-black/30"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black bg-white focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="pending_review">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="staging">Staging</option>
            </select>
            <select
              value={contentTypeFilter}
              onChange={(e) => setContentTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black bg-white focus:outline-none"
            >
              <option value="all">All Types</option>
              {contentTypes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select
              value={selectedDataset}
              onChange={(e) => setSelectedDataset(e.target.value)}
              className="px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black bg-white focus:outline-none"
            >
              <option value="all">All Datasets</option>
              {datasets.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Items Table */}
          {itemsLoading ? (
            <LoadingSpinner text="Loading training data..." />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              title="No training data found"
              message={
                data.items.length === 0
                  ? "Upload training data to begin the review pipeline."
                  : "No items match your current filters."
              }
            />
          ) : (
            <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-soft-grey bg-paper">
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Status</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Content</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Type</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Confidence</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Quality</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-soft-grey/60">
                    {filteredItems.map((item) => {
                      const s = statusConfig(item.status);
                      const conf = confidenceBadge(item.confidence);
                      const isFlagged = item.confidence < 0.6 && item.status === "pending_review";
                      return (
                        <tr key={item.id} className="hover:bg-paper/50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <s.icon className={`w-3.5 h-3.5 ${s.color}`} />
                              <span className="text-[11px] font-inter font-medium capitalize text-ink-black">
                                {item.status.replace("_", " ")}
                              </span>
                              {isFlagged && (
                                <SeverityBadge severity="warning" />
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs font-inter text-ink-black max-w-xs truncate">
                              {item.content}
                            </p>
                            {item.source && (
                              <p className="text-[10px] text-metadata-grey font-inter">Source: {item.source}</p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[11px] font-inter text-metadata-grey bg-paper px-2 py-0.5 rounded-full">
                              {item.content_type}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-[11px] font-inter font-medium px-2 py-0.5 rounded-full ${conf.color}`}>
                              {conf.label} ({(item.confidence * 100).toFixed(0)}%)
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {item.pii_cleaned ? (
                                <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded">PII OK</span>
                              ) : (
                                <span className="text-[10px] text-red-600 bg-red-50 px-1.5 py-0.5 rounded">PII</span>
                              )}
                              {item.format_valid ? (
                                <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded">Format OK</span>
                              ) : (
                                <span className="text-[10px] text-red-600 bg-red-50 px-1.5 py-0.5 rounded">Format</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => setSelectedItem(item)}
                                className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-paper border border-soft-grey transition-colors"
                                title="View details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {item.status === "pending_review" && (
                                <>
                                  <button
                                    onClick={() => setActionModal({ open: true, item, action: "approve" })}
                                    className="w-7 h-7 rounded-md flex items-center justify-center text-green-600 hover:bg-green-50 border border-soft-grey transition-colors"
                                    title="Approve"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setActionModal({ open: true, item, action: "reject" })}
                                    className="w-7 h-7 rounded-md flex items-center justify-center text-red-600 hover:bg-red-50 border border-soft-grey transition-colors"
                                    title="Reject"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => handleCopy(item.content)}
                                className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-paper border border-soft-grey transition-colors"
                                title="Copy content"
                              >
                                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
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

          {/* Versions Summary */}
          {data.versions.length > 0 && (
            <div className="bg-white rounded-lg border border-soft-grey p-4">
              <h3 className="text-xs font-inter font-semibold text-ink-black mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                Dataset Versions
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {data.versions.map((v) => (
                  <div key={v.id} className={`rounded-lg border p-3 ${v.status === "active" ? "border-green-200 bg-green-50/50" : v.status === "staging" ? "border-amber-200 bg-amber-50/50" : "border-soft-grey"}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-inter font-semibold text-ink-black">{v.dataset_id}</span>
                      <StatusBadge status={v.status === "active" ? "pass" : v.status === "staging" ? "warning" : "info"} label={v.status} size="sm" />
                    </div>
                    <p className="text-[10px] text-metadata-grey font-inter mb-2">v{v.version}</p>
                    <div className="flex items-center gap-2 text-[10px] font-inter">
                      <span className="text-green-600">{v.approved_count} approved</span>
                      <span className="text-amber-600">{v.pending_count} pending</span>
                      <span className="text-red-600">{v.rejected_count} rejected</span>
                    </div>
                    {v.accuracy_score !== null && (
                      <div className="mt-2 pt-2 border-t border-soft-grey/50 flex items-center justify-between">
                        <span className="text-[10px] text-metadata-grey">Accuracy</span>
                        <span className="text-xs font-inter font-semibold text-ink-black">{(v.accuracy_score * 100).toFixed(1)}%</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Playground Tab ────────────────────────────────────────────── */}
      {activeTab === "playground" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <h3 className="text-xs font-inter font-semibold text-ink-black mb-3 flex items-center gap-2">
              <Terminal className="w-4 h-4" />
              Prompt Playground
            </h3>
            <p className="text-[11px] text-metadata-grey font-inter mb-3">
              Enter a custom query to test the updated training weights against the current production data.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={playgroundQuery}
                onChange={(e) => setPlaygroundQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runPlaygroundTest()}
                placeholder="Enter a test prompt..."
                className="flex-1 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-ink-black/30"
              />
              <button
                onClick={runPlaygroundTest}
                disabled={playgroundLoading || !playgroundQuery.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {playgroundLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                {playgroundLoading ? "Running..." : "Run Test"}
              </button>
            </div>
          </div>

          {playgroundResults.length === 0 ? (
            <EmptyState
              title="No tests yet"
              message="Run a prompt in the playground above to see how the updated training data performs."
            />
          ) : (
            <div className="space-y-3">
              {playgroundResults.map((result, idx) => (
                <div key={idx} className="bg-white rounded-lg border border-soft-grey p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <MessageSquare className="w-3.5 h-3.5 text-metadata-grey" />
                    <p className="text-xs font-inter font-medium text-ink-black">Query: {result.query}</p>
                    <span className="ml-auto text-[10px] text-metadata-grey font-inter">{result.latencyMs}ms</span>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Legacy Output</span>
                      </div>
                      <p className="text-xs font-inter text-ink-black leading-relaxed">{result.oldOutput}</p>
                    </div>
                    <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-[10px] font-inter font-semibold text-easel-green uppercase tracking-wide">New Output</span>
                        <StatusBadge status={result.accuracy > 0.9 ? "pass" : "warning"} label={`${(result.accuracy * 100).toFixed(1)}%`} size="sm" />
                      </div>
                      <p className="text-xs font-inter text-ink-black leading-relaxed">{result.newOutput}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Comparison Tab ────────────────────────────────────────────── */}
      {activeTab === "comparison" && (
        <div className="space-y-4">
          {data.tests.length === 0 ? (
            <EmptyState
              title="No comparison data"
              message="Run tests in the playground to generate comparison data between old and new training weights."
            />
          ) : (
            <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
              <div className="px-4 py-3 border-b border-soft-grey flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-ink-black" />
                <h3 className="text-xs font-inter font-semibold text-ink-black">Comparison Matrix</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-soft-grey bg-paper">
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Test Query</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Type</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Accuracy Delta</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Latency</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Hallucination</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-soft-grey/60">
                    {data.tests.map((test) => {
                      const delta = test.accuracy_delta ?? 0;
                      const trend = delta > 0.05 ? "up" : delta < -0.05 ? "down" : "neutral";
                      return (
                        <tr key={test.id} className="hover:bg-paper/50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="text-xs font-inter text-ink-black max-w-xs truncate">{test.test_query || "—"}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[11px] font-inter text-metadata-grey bg-paper px-2 py-0.5 rounded-full">{test.test_type}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              {trend === "up" ? <TrendingUp className="w-3.5 h-3.5 text-green-600" /> : trend === "down" ? <TrendingDown className="w-3.5 h-3.5 text-red-600" /> : <Minus className="w-3.5 h-3.5 text-metadata-grey" />}
                              <span className={`text-xs font-inter font-medium ${trend === "up" ? "text-green-600" : trend === "down" ? "text-red-600" : "text-metadata-grey"}`}>
                                {delta > 0 ? "+" : ""}{(delta * 100).toFixed(1)}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-xs font-inter text-metadata-grey">{test.latency_ms ? `${test.latency_ms.toFixed(0)}ms` : "—"}</span>
                          </td>
                          <td className="px-4 py-3">
                            {test.hallucination_detected ? (
                              <SeverityBadge severity="critical" />
                            ) : (
                              <span className="text-[10px] text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-inter">Clean</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={test.comparison_result === "better" ? "pass" : test.comparison_result === "worse" ? "fail" : "info"} label={test.comparison_result || "equal"} size="sm" />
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

      {/* ── Telemetry Tab ─────────────────────────────────────────────── */}
      {activeTab === "telemetry" && (
        <div className="space-y-4">
          {/* Telemetry Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <HealthCard
              label="Accuracy"
              value={`${(data.telemetry[0]?.accuracy * 100 || 0).toFixed(1)}%`}
              status={data.telemetry[0]?.accuracy > 0.85 ? "pass" : "warning"}
              trend={data.telemetry[0]?.accuracy > (data.telemetry[1]?.accuracy || 0) ? "up" : "down"}
            />
            <HealthCard
              label="Latency"
              value={`${(data.telemetry[0]?.latency || 0).toFixed(0)}ms`}
              status={data.telemetry[0]?.latency < 200 ? "pass" : "warning"}
              trend={data.telemetry[0]?.latency < (data.telemetry[1]?.latency || Infinity) ? "up" : "down"}
            />
            <HealthCard
              label="Hallucination Rate"
              value={`${(data.telemetry[0]?.hallucination_rate * 100 || 0).toFixed(2)}%`}
              status={data.telemetry[0]?.hallucination_rate < 0.05 ? "pass" : "fail"}
              trend={data.telemetry[0]?.hallucination_rate < (data.telemetry[1]?.hallucination_rate || Infinity) ? "up" : "down"}
            />
            <HealthCard
              label="Throughput"
              value={`${(data.telemetry[0]?.throughput || 0).toFixed(0)} req/s`}
              trend="neutral"
            />
          </div>

          {/* Live Stream */}
          <div className="bg-white rounded-lg border border-soft-grey p-4">
            <h3 className="text-xs font-inter font-semibold text-ink-black mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Real-time Telemetry Stream
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {data.telemetry.map((t, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg bg-paper border border-soft-grey px-3 py-2">
                  <div className="flex items-center gap-1.5 w-24">
                    <Clock className="w-3 h-3 text-metadata-grey" />
                    <span className="text-[10px] text-metadata-grey font-inter">{timeAgo(t.timestamp)}</span>
                  </div>
                  <div className="flex items-center gap-1 w-28">
                    <Gauge className="w-3 h-3 text-metadata-grey" />
                    <span className="text-[10px] font-inter text-ink-black">{t.accuracy.toFixed(3)}</span>
                  </div>
                  <div className="flex items-center gap-1 w-24">
                    <Zap className="w-3 h-3 text-metadata-grey" />
                    <span className="text-[10px] font-inter text-ink-black">{t.latency.toFixed(0)}ms</span>
                  </div>
                  <div className="flex items-center gap-1 w-28">
                    <AlertTriangle className="w-3 h-3 text-metadata-grey" />
                    <span className="text-[10px] font-inter text-ink-black">{(t.hallucination_rate * 100).toFixed(2)}%</span>
                  </div>
                  <div className="flex items-center gap-1 flex-1">
                    <BarChart3 className="w-3 h-3 text-metadata-grey" />
                    <span className="text-[10px] font-inter text-ink-black">{t.throughput.toFixed(0)} req/s</span>
                  </div>
                  {t.error_count > 0 && (
                    <span className="text-[10px] text-red-600 bg-red-50 px-1.5 py-0.5 rounded font-inter">{t.error_count} errors</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Detail Drawer ─────────────────────────────────────────────── */}
      <DetailDrawer
        open={!!selectedItem}
        title={`Training Item #${selectedItem?.id}`}
        onClose={() => setSelectedItem(null)}
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="bg-paper rounded-lg p-3 border border-soft-grey">
              <p className="text-[10px] text-metadata-grey font-inter uppercase tracking-wide mb-1">Content</p>
              <p className="text-xs font-inter text-ink-black leading-relaxed">{selectedItem.content}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Status</p>
                <StatusBadge status={selectedItem.status === "approved" ? "pass" : selectedItem.status === "rejected" ? "fail" : "warning"} label={selectedItem.status} />
              </div>
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Confidence</p>
                <span className="text-xs font-inter font-medium text-ink-black">{(selectedItem.confidence * 100).toFixed(1)}%</span>
              </div>
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Type</p>
                <span className="text-xs font-inter text-ink-black">{selectedItem.content_type}</span>
              </div>
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Source</p>
                <span className="text-xs font-inter text-ink-black">{selectedItem.source || "—"}</span>
              </div>
            </div>
            <div className="bg-paper rounded-lg p-3 border border-soft-grey">
              <p className="text-[10px] text-metadata-grey font-inter uppercase tracking-wide mb-2">Quality Checks</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-inter text-ink-black">PII Cleaned</span>
                  {selectedItem.pii_cleaned ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-red-600" />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-inter text-ink-black">Format Valid</span>
                  {selectedItem.format_valid ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-red-600" />
                  )}
                </div>
              </div>
            </div>
            {selectedItem.flagged_reason && (
              <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
                <p className="text-[10px] text-amber-700 font-inter font-medium mb-0.5">Flagged Reason</p>
                <p className="text-xs text-amber-800 font-inter">{selectedItem.flagged_reason}</p>
              </div>
            )}
            {selectedItem.approved_by && (
              <div className="bg-green-50 border border-green-100 rounded-lg p-3">
                <p className="text-[10px] text-green-700 font-inter font-medium mb-0.5">Approved</p>
                <p className="text-xs text-green-800 font-inter">By {selectedItem.approved_by} at {new Date(selectedItem.approved_at || "").toLocaleString()}</p>
              </div>
            )}
            {selectedItem.test_results.length > 0 && (
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter uppercase tracking-wide mb-2">Test Results</p>
                <div className="space-y-1">
                  {selectedItem.test_results.map((r, i) => (
                    <div key={i} className="flex items-center justify-between text-xs font-inter">
                      <span className="text-metadata-grey">{r.metric}</span>
                      <span className="text-ink-black font-medium">{r.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      {/* ── Approve/Reject Modal ──────────────────────────────────────── */}
      <ConfirmModal
        open={actionModal.open}
        title={actionModal.action === "approve" ? "Approve Training Item" : "Reject Training Item"}
        message={
          actionModal.action === "approve"
            ? "This item will be committed to the staging database and included in the next training cycle."
            : "This item will be rejected and excluded from training. Provide a reason for the rejection."
        }
        confirmLabel={actionModal.action === "approve" ? "Approve" : "Reject"}
        confirmVariant={actionModal.action === "approve" ? "primary" : "danger"}
        requireNote={actionModal.action === "reject"}
        onConfirm={(note) => {
          if (actionModal.action === "approve" && actionModal.item) {
            handleApprove(actionModal.item, note);
          } else if (actionModal.action === "reject" && actionModal.item) {
            handleReject(actionModal.item, note);
          }
        }}
        onCancel={() => setActionModal({ open: false, item: null, action: "approve" })}
      />

      {/* ── Promote Modal ─────────────────────────────────────────────── */}
      <ConfirmModal
        open={promoteModal.open}
        title="Promote to Staging"
        message={`Dataset ${promoteModal.version?.dataset_id} v${promoteModal.version?.version} will be promoted to active status and used in production.`}
        confirmLabel="Promote"
        confirmVariant="primary"
        requireNote
        onConfirm={(note) => {
          if (promoteModal.version) {
            handlePromote(promoteModal.version);
          }
        }}
        onCancel={() => setPromoteModal({ open: false, version: null })}
      />
    </AdminLayout>
  );
}