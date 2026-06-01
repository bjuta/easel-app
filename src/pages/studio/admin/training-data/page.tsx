import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  BookOpen,
  CheckCircle2,
  Copy,
  Eye,
  FlaskConical,
  Loader2,
  Package,
  Play,
  Radio,
  RefreshCw,
  Search,
  Shield,
  XCircle,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  EmptyState,
  HealthCard,
  LoadingSpinner,
  StatusBadge,
} from "../components/AdminComponents";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { apiFetch } from "@/lib/easel-api/http";

type ReviewStatus = "pending" | "approved" | "rejected" | "needs_changes";
type ActivationStatus = "unactivated" | "activating" | "active" | "deactivating" | "deactivated";

type ApiReviewItem = {
  id: string;
  organizationId?: string;
  organization_id?: string;
  researchPackId?: string | null;
  research_pack_id?: string | null;
  itemType?: string;
  item_type?: string;
  itemId?: string;
  item_id?: string;
  itemName?: string;
  item_name?: string;
  source?: string | null;
  sourcePath?: string | null;
  source_path?: string | null;
  confidence?: string | number | null;
  riskLevel?: "low" | "medium" | "high" | null;
  risk_level?: "low" | "medium" | "high" | null;
  status?: ReviewStatus;
  createdBy?: string | null;
  created_by?: string | null;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  reviewNotes?: string | null;
  review_notes?: string | null;
  payloadJson?: Record<string, unknown> | null;
  payload_json?: Record<string, unknown> | null;
  provenanceJson?: Record<string, unknown> | null;
  provenance_json?: Record<string, unknown> | null;
  validationWarnings?: Array<{ code?: string; message?: string }> | null;
  validation_warnings?: Array<{ code?: string; message?: string }> | null;
  activationStatus?: ActivationStatus | null;
  activation_status?: ActivationStatus | null;
  activatedKnowledgeId?: string | null;
  activated_knowledge_id?: string | null;
  activatedKnowledgeType?: string | null;
  activated_knowledge_type?: string | null;
  activatedAt?: string | null;
  activated_at?: string | null;
};

type ReviewItem = {
  id: string;
  organizationId: string;
  researchPackId?: string | null;
  itemType: string;
  itemId: string;
  itemName: string;
  source?: string | null;
  sourcePath?: string | null;
  confidence?: number | null;
  riskLevel?: "low" | "medium" | "high" | null;
  status: ReviewStatus;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
  reviewNotes?: string | null;
  payloadJson?: Record<string, unknown> | null;
  provenanceJson?: Record<string, unknown> | null;
  validationWarnings: Array<{ code?: string; message?: string }>;
  activationStatus: ActivationStatus;
  activatedKnowledgeId?: string | null;
  activatedKnowledgeType?: string | null;
  activatedAt?: string | null;
};

type ResearchPack = {
  id: string;
  name: string;
  version?: string;
  status?: string;
  reviewStatus?: string;
};

type KnowledgeStats = Record<string, number>;

type PlaygroundResult = {
  prompt: string;
  output: string;
  latencyMs: number;
  activeKnowledgeCount: number;
  checkedAt: string;
  matchedTrainingItems: Array<{
    id: string;
    type: string;
    name: string;
    key?: string;
    confidence?: number;
    matchReason?: string;
    influence?: Record<string, string | undefined>;
  }>;
};

type ApiEnvelope<T> = {
  data?: T;
  items?: T;
  error?: string | null;
};

const EMPTY_STATS: KnowledgeStats = {
  constitutions: 0,
  taxonomies: 0,
  reference_schools: 0,
  surface_systems: 0,
  specimens: 0,
  schemas: 0,
  examples: 0,
};

function rowsFromEnvelope<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];
  const envelope = response as ApiEnvelope<T[] | { items?: T[] }> | null;
  if (!envelope) return [];
  if (Array.isArray(envelope.data)) return envelope.data as T[];
  if (Array.isArray(envelope.items)) return envelope.items as T[];
  if (envelope.data && !Array.isArray(envelope.data) && Array.isArray((envelope.data as { items?: T[] }).items)) {
    return (envelope.data as { items: T[] }).items;
  }
  return [];
}

function normalizeReviewItem(row: ApiReviewItem): ReviewItem {
  const confidenceRaw = row.confidence;
  const confidence = confidenceRaw === null || confidenceRaw === undefined ? null : Number(confidenceRaw);
  const status = row.status ?? "pending";
  return {
    id: row.id,
    organizationId: row.organizationId ?? row.organization_id ?? "",
    researchPackId: row.researchPackId ?? row.research_pack_id ?? null,
    itemType: row.itemType ?? row.item_type ?? "unknown",
    itemId: row.itemId ?? row.item_id ?? row.id,
    itemName: row.itemName ?? row.item_name ?? "Untitled review item",
    source: row.source ?? null,
    sourcePath: row.sourcePath ?? row.source_path ?? null,
    confidence: Number.isFinite(confidence) ? confidence : null,
    riskLevel: row.riskLevel ?? row.risk_level ?? null,
    status,
    createdBy: row.createdBy ?? row.created_by ?? null,
    createdAt: row.createdAt ?? row.created_at ?? new Date().toISOString(),
    updatedAt: row.updatedAt ?? row.updated_at ?? row.createdAt ?? row.created_at ?? new Date().toISOString(),
    reviewNotes: row.reviewNotes ?? row.review_notes ?? null,
    payloadJson: row.payloadJson ?? row.payload_json ?? null,
    provenanceJson: row.provenanceJson ?? row.provenance_json ?? null,
    validationWarnings: row.validationWarnings ?? row.validation_warnings ?? [],
    activationStatus: row.activationStatus ?? row.activation_status ?? "unactivated",
    activatedKnowledgeId: row.activatedKnowledgeId ?? row.activated_knowledge_id ?? null,
    activatedKnowledgeType: row.activatedKnowledgeType ?? row.activated_knowledge_type ?? null,
    activatedAt: row.activatedAt ?? row.activated_at ?? null,
  };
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
  return labels[type] || type.replace(/_/g, " ");
}

function reviewBadgeStatus(status: ReviewStatus): "pass" | "fail" | "warning" | "info" {
  if (status === "approved") return "pass";
  if (status === "rejected") return "fail";
  if (status === "needs_changes") return "warning";
  return "info";
}

function activationBadgeStatus(status: ActivationStatus): "pass" | "fail" | "warning" | "info" | "not_run" {
  if (status === "active") return "pass";
  if (status === "deactivated") return "not_run";
  if (status === "activating" || status === "deactivating") return "warning";
  return "info";
}

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

export default function TrainingDataPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const [activeTab, setActiveTab] = useState<"pipeline" | "playground" | "knowledge" | "packs">("pipeline");
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [packs, setPacks] = useState<ResearchPack[]>([]);
  const [knowledgeStats, setKnowledgeStats] = useState<KnowledgeStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | "all">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [activationFilter, setActivationFilter] = useState<ActivationStatus | "all">("all");
  const [selectedItem, setSelectedItem] = useState<ReviewItem | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [playgroundQuery, setPlaygroundQuery] = useState("");
  const [playgroundLoading, setPlaygroundLoading] = useState(false);
  const [playgroundError, setPlaygroundError] = useState<string | null>(null);
  const [playgroundResults, setPlaygroundResults] = useState<PlaygroundResult[]>([]);
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    if (!org?.id) return;
    setError(null);
    try {
      const [reviewResponse, packsResponse, knowledgeResponse] = await Promise.allSettled([
        apiFetch<unknown>(`/v1/art-direction/reviews?organizationId=${encodeURIComponent(org.id)}`),
        apiFetch<unknown>(`/v1/art-direction/research-packs?organizationId=${encodeURIComponent(org.id)}`),
        apiFetch<unknown>(`/v1/art-direction/knowledge/stats?organizationId=${encodeURIComponent(org.id)}`),
      ]);

      if (reviewResponse.status === "rejected") throw reviewResponse.reason;
      const normalizedRows = rowsFromEnvelope<ApiReviewItem>(reviewResponse.value)
        .map(normalizeReviewItem)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReviewItems(normalizedRows);

      if (packsResponse.status === "fulfilled") {
        setPacks(rowsFromEnvelope<ResearchPack>(packsResponse.value));
      }

      if (knowledgeResponse.status === "fulfilled") {
        const statsPayload = (knowledgeResponse.value as ApiEnvelope<KnowledgeStats>)?.data ?? knowledgeResponse.value;
        if (statsPayload && typeof statsPayload === "object" && !Array.isArray(statsPayload)) {
          setKnowledgeStats({ ...EMPTY_STATS, ...(statsPayload as KnowledgeStats) });
        }
      }

      setLastUpdated(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load art direction reviews");
      setReviewItems([]);
    } finally {
      setLoading(false);
    }
  }, [org?.id]);

  useEffect(() => {
    if (orgLoading || !org?.id) return;
    setLoading(true);
    void loadData();
    const timer = window.setInterval(() => void loadData(), 8000);
    return () => window.clearInterval(timer);
  }, [loadData, org?.id, orgLoading]);

  const allTypes = useMemo(() => [...new Set(reviewItems.map((item) => item.itemType))], [reviewItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviewItems.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (typeFilter !== "all" && item.itemType !== typeFilter) return false;
      if (activationFilter !== "all" && item.activationStatus !== activationFilter) return false;
      if (!q) return true;
      return [item.itemName, item.itemType, item.source ?? "", item.sourcePath ?? ""].some((value) =>
        value.toLowerCase().includes(q)
      );
    });
  }, [activationFilter, reviewItems, searchQuery, statusFilter, typeFilter]);

  const stats = useMemo(() => {
    const totalActiveKnowledge = Object.values(knowledgeStats).reduce((sum, value) => sum + Number(value || 0), 0);
    return {
      total: reviewItems.length,
      pending: reviewItems.filter((item) => item.status === "pending").length,
      approved: reviewItems.filter((item) => item.status === "approved").length,
      needsChanges: reviewItems.filter((item) => item.status === "needs_changes").length,
      rejected: reviewItems.filter((item) => item.status === "rejected").length,
      active: reviewItems.filter((item) => item.activationStatus === "active").length,
      totalActiveKnowledge,
    };
  }, [knowledgeStats, reviewItems]);

  const handleReviewAction = useCallback(async (item: ReviewItem, action: "approve" | "reject" | "request_changes") => {
    setBusyItemId(item.id);
    setError(null);
    try {
      await apiFetch(`/v1/art-direction/reviews/${item.id}/action`, {
        method: "POST",
        body: { action },
      });
      await loadData();
      setSelectedItem((current) => (current?.id === item.id ? null : current));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyItemId(null);
    }
  }, [loadData]);

  const handleActivate = useCallback(async (item: ReviewItem) => {
    setBusyItemId(item.id);
    setError(null);
    try {
      await apiFetch(`/v1/art-direction/reviews/${item.id}/activate`, { method: "POST", body: {} });
      await loadData();
      setSelectedItem(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Activation failed");
    } finally {
      setBusyItemId(null);
    }
  }, [loadData]);

  const handleDeactivate = useCallback(async (item: ReviewItem) => {
    setBusyItemId(item.id);
    setError(null);
    try {
      await apiFetch(`/v1/art-direction/reviews/${item.id}/deactivate`, { method: "POST", body: {} });
      await loadData();
      setSelectedItem(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deactivation failed");
    } finally {
      setBusyItemId(null);
    }
  }, [loadData]);

  const runPlayground = useCallback(async () => {
    if (!org?.id || !playgroundQuery.trim()) return;
    setPlaygroundLoading(true);
    setPlaygroundError(null);
    try {
      const response = await apiFetch<ApiEnvelope<PlaygroundResult>>("/v1/art-direction/playground", {
        method: "POST",
        body: { organizationId: org.id, prompt: playgroundQuery.trim() },
      });
      if (!response.data) throw new Error("Playground returned no result");
      setPlaygroundResults((current) => [response.data as PlaygroundResult, ...current]);
    } catch (err) {
      setPlaygroundError(err instanceof Error ? err.message : "Playground run failed");
    } finally {
      setPlaygroundLoading(false);
    }
  }, [org?.id, playgroundQuery]);

  const copyPayload = useCallback((item: ReviewItem) => {
    void navigator.clipboard.writeText(JSON.stringify(item.payloadJson ?? {}, null, 2)).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    });
  }, []);

  if (orgLoading) {
    return (
      <AdminLayout>
        <LoadingSpinner text="Checking admin access..." />
      </AdminLayout>
    );
  }

  if (!org) {
    return (
      <AdminLayout>
        <EmptyState
          title="Admin access required"
          message="You need to be an active admin or owner of an organization to access the training data controls."
        />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Training Data"
        subtitle="Review, approve, activate, and test art-direction records from research packs."
        lastUpdated={lastUpdated ?? undefined}
        primaryAction={
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-soft-grey px-3 py-1.5 text-xs font-inter text-ink-black hover:bg-paper"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 font-inter">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}

      <div className="mb-5 rounded-lg border border-[#eceae6] bg-[#faf9f7] p-3 text-xs font-inter text-ink-black">
        <strong>Two separate concepts:</strong> <span className="text-green-700">Approve</span> means a record is trusted. <span className="text-[#c45d3a]">Activate</span> means it now influences engine output.
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-6">
        <HealthCard label="Total Items" value={stats.total} status={stats.total > 0 ? "pass" : "info"} />
        <HealthCard label="Pending" value={stats.pending} status={stats.pending > 0 ? "warning" : "pass"} />
        <HealthCard label="Approved" value={stats.approved} status="pass" />
        <HealthCard label="Needs Changes" value={stats.needsChanges} status={stats.needsChanges > 0 ? "warning" : "pass"} />
        <HealthCard label="Rejected" value={stats.rejected} status={stats.rejected > 0 ? "fail" : "pass"} />
        <HealthCard label="Active" value={stats.active || stats.totalActiveKnowledge} status={(stats.active || stats.totalActiveKnowledge) > 0 ? "pass" : "info"} />
      </div>

      <div className="mb-6 flex items-center gap-1 border-b border-soft-grey">
        {[
          { id: "pipeline" as const, label: "Approval Pipeline", icon: Shield },
          { id: "playground" as const, label: "Influence Playground", icon: FlaskConical },
          { id: "knowledge" as const, label: "Active Knowledge", icon: BookOpen },
          { id: "packs" as const, label: "Source Packs", icon: Package },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-[11px] font-inter font-medium transition-colors ${
              activeTab === tab.id ? "border-ink-black text-ink-black" : "border-transparent text-metadata-grey hover:text-ink-black"
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "pipeline" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-metadata-grey" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by name, type, or source..."
                className="w-full rounded-lg border border-soft-grey py-2 pl-9 pr-3 text-xs font-inter text-ink-black focus:border-ink-black/30 focus:outline-none"
              />
            </div>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as ReviewStatus | "all")} className="rounded-lg border border-soft-grey bg-white px-3 py-2 text-xs font-inter text-ink-black">
              <option value="all">All Review Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="needs_changes">Needs Changes</option>
              <option value="rejected">Rejected</option>
            </select>
            <select value={activationFilter} onChange={(event) => setActivationFilter(event.target.value as ActivationStatus | "all")} className="rounded-lg border border-soft-grey bg-white px-3 py-2 text-xs font-inter text-ink-black">
              <option value="all">All Activation</option>
              <option value="unactivated">Not Activated</option>
              <option value="active">Active</option>
              <option value="deactivated">Deactivated</option>
            </select>
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="rounded-lg border border-soft-grey bg-white px-3 py-2 text-xs font-inter text-ink-black">
              <option value="all">All Types</option>
              {allTypes.map((type) => <option key={type} value={type}>{itemTypeLabel(type)}</option>)}
            </select>
          </div>

          {loading ? (
            <LoadingSpinner text="Loading art direction review items..." />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              title={reviewItems.length === 0 ? "No review items found" : "No items match your filters"}
              message={reviewItems.length === 0 ? "The reviews API returned zero items for this organization." : "Try clearing search or filters."}
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-soft-grey bg-white">
              <div className="flex items-center justify-between border-b border-soft-grey bg-paper px-4 py-2.5 text-[10px] font-inter text-metadata-grey">
                <span>{filteredItems.length} of {reviewItems.length} items</span>
                <span>Source: <span className="font-medium text-ink-black">/v1/art-direction/reviews</span></span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-paper">
                    <tr className="border-b border-soft-grey">
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold uppercase tracking-wide text-metadata-grey">Review</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold uppercase tracking-wide text-metadata-grey">Item</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold uppercase tracking-wide text-metadata-grey">Type</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold uppercase tracking-wide text-metadata-grey">Activation</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold uppercase tracking-wide text-metadata-grey">Source</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold uppercase tracking-wide text-metadata-grey">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-soft-grey/70">
                    {filteredItems.map((item) => {
                      const isBusy = busyItemId === item.id;
                      return (
                        <tr key={item.id} className="hover:bg-paper/50">
                          <td className="px-4 py-3"><StatusBadge status={reviewBadgeStatus(item.status)} label={item.status.replace("_", " ")} /></td>
                          <td className="px-4 py-3">
                            <p className="max-w-[240px] truncate text-xs font-inter font-medium text-ink-black">{item.itemName}</p>
                            <p className="text-[10px] font-inter text-metadata-grey">Updated {formatDate(item.updatedAt)}</p>
                          </td>
                          <td className="px-4 py-3 text-xs font-inter text-metadata-grey">{itemTypeLabel(item.itemType)}</td>
                          <td className="px-4 py-3"><StatusBadge status={activationBadgeStatus(item.activationStatus)} label={item.activationStatus.replace("_", " ")} /></td>
                          <td className="px-4 py-3"><p className="max-w-[180px] truncate text-[10px] font-inter text-metadata-grey">{item.source || "—"}</p></td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <button type="button" onClick={() => setSelectedItem(item)} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-soft-grey text-metadata-grey hover:bg-paper hover:text-ink-black" title="View details">
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              {item.status === "pending" && (
                                <>
                                  <button type="button" disabled={isBusy} onClick={() => void handleReviewAction(item, "approve")} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-soft-grey text-green-600 hover:bg-green-50 disabled:opacity-50" title="Approve">
                                    {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                  </button>
                                  <button type="button" disabled={isBusy} onClick={() => void handleReviewAction(item, "reject")} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-soft-grey text-red-600 hover:bg-red-50 disabled:opacity-50" title="Reject">
                                    <XCircle className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                              {item.status === "approved" && item.activationStatus !== "active" && (
                                <button type="button" disabled={isBusy} onClick={() => void handleActivate(item)} className="inline-flex items-center gap-1 rounded-md bg-green-600 px-2 py-1 text-[10px] font-inter font-medium text-white hover:bg-green-700 disabled:opacity-50">
                                  {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Radio className="h-3 w-3" />}
                                  Activate
                                </button>
                              )}
                              {item.activationStatus === "active" && (
                                <button type="button" disabled={isBusy} onClick={() => void handleDeactivate(item)} className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-inter font-medium text-red-700 hover:bg-red-100 disabled:opacity-50">
                                  <Ban className="h-3 w-3" />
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

      {activeTab === "playground" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-soft-grey bg-white p-4">
            <h3 className="mb-2 flex items-center gap-2 text-xs font-inter font-semibold text-ink-black"><FlaskConical className="h-4 w-4" />Influence Playground</h3>
            <p className="mb-4 text-[11px] font-inter text-metadata-grey">Run a prompt against the active art-direction knowledge tables and inspect matched training items.</p>
            <div className="flex gap-2">
              <input
                value={playgroundQuery}
                onChange={(event) => setPlaygroundQuery(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && void runPlayground()}
                placeholder="Create a premium launch poster using a disciplined grid..."
                className="flex-1 rounded-lg border border-soft-grey px-3 py-2 text-xs font-inter text-ink-black focus:border-ink-black/30 focus:outline-none"
              />
              <button type="button" disabled={playgroundLoading || !playgroundQuery.trim()} onClick={() => void runPlayground()} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-black px-4 py-2 text-xs font-inter font-medium text-white hover:bg-soft-black disabled:opacity-50">
                {playgroundLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                Run
              </button>
            </div>
            {playgroundError && <p className="mt-2 text-xs font-inter text-red-600">{playgroundError}</p>}
          </div>

          {playgroundResults.length === 0 ? (
            <EmptyState title="No runs yet" message="Run a prompt above to see which active records influence the output." />
          ) : (
            playgroundResults.map((result, index) => (
              <div key={`${result.checkedAt}-${index}`} className="rounded-lg border border-soft-grey bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-xs font-inter font-medium text-ink-black">“{result.prompt}”</p>
                  <p className="text-[10px] font-inter text-metadata-grey">{result.latencyMs}ms · {result.activeKnowledgeCount} active checked</p>
                </div>
                <div className="mb-4 rounded-lg border border-soft-grey bg-paper p-3">
                  <p className="mb-1 text-[10px] font-inter uppercase tracking-wide text-metadata-grey">Engine Output</p>
                  <p className="text-xs font-inter text-ink-black">{result.output}</p>
                </div>
                <p className="mb-2 text-[11px] font-inter font-semibold text-ink-black">Matched training items: {result.matchedTrainingItems.length}</p>
                <div className="space-y-2">
                  {result.matchedTrainingItems.map((match) => (
                    <div key={match.id} className="rounded-lg border border-soft-grey p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-inter font-medium text-ink-black">{match.name}</p>
                          <p className="text-[10px] font-inter text-metadata-grey">{itemTypeLabel(match.type)} · {match.matchReason || "matched"}</p>
                        </div>
                        <StatusBadge status="pass" label={`${Math.round((match.confidence ?? 0) * 100)}%`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "knowledge" && (
        <div className="rounded-lg border border-soft-grey bg-white p-4">
          <h3 className="mb-3 flex items-center gap-2 text-xs font-inter font-semibold text-ink-black"><BookOpen className="h-4 w-4" />Active Knowledge Records</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(knowledgeStats).map(([type, count]) => (
              <div key={type} className="rounded-lg border border-soft-grey p-3 text-center">
                <p className="text-lg font-inter font-semibold text-ink-black">{count}</p>
                <p className="mt-0.5 text-[10px] font-inter capitalize text-metadata-grey">{type.replace(/_/g, " ")}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "packs" && (
        <div className="rounded-lg border border-soft-grey bg-white p-4">
          <h3 className="mb-3 flex items-center gap-2 text-xs font-inter font-semibold text-ink-black"><Package className="h-4 w-4" />Source Research Packs</h3>
          {packs.length === 0 ? (
            <EmptyState title="No source packs returned" message="The review pipeline can still work; this tab depends on the research-packs endpoint being available." />
          ) : (
            <div className="space-y-2">
              {packs.map((pack) => (
                <div key={pack.id} className="rounded-lg border border-soft-grey p-3">
                  <p className="text-xs font-inter font-semibold text-ink-black">{pack.name}</p>
                  <p className="text-[10px] font-inter text-metadata-grey">v{pack.version ?? "—"} · {pack.status ?? "unknown"} · review {pack.reviewStatus ?? "unknown"}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/20" onClick={() => setSelectedItem(null)}>
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-garamond text-xl font-semibold text-ink-black">{selectedItem.itemName}</h2>
                <p className="text-xs font-inter text-metadata-grey">{itemTypeLabel(selectedItem.itemType)} · {selectedItem.source || "Unknown source"}</p>
              </div>
              <button type="button" onClick={() => setSelectedItem(null)} className="rounded-md border border-soft-grey px-2 py-1 text-xs font-inter text-ink-black hover:bg-paper">Close</button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-soft-grey bg-paper p-3"><p className="text-[10px] text-metadata-grey">Review Status</p><p className="text-xs font-medium text-ink-black">{selectedItem.status}</p></div>
              <div className="rounded-lg border border-soft-grey bg-paper p-3"><p className="text-[10px] text-metadata-grey">Activation</p><p className="text-xs font-medium text-ink-black">{selectedItem.activationStatus}</p></div>
              <div className="rounded-lg border border-soft-grey bg-paper p-3"><p className="text-[10px] text-metadata-grey">Confidence</p><p className="text-xs font-medium text-ink-black">{selectedItem.confidence !== null && selectedItem.confidence !== undefined ? `${Math.round(selectedItem.confidence * 100)}%` : "—"}</p></div>
              <div className="rounded-lg border border-soft-grey bg-paper p-3"><p className="text-[10px] text-metadata-grey">Updated</p><p className="text-xs font-medium text-ink-black">{formatDate(selectedItem.updatedAt)}</p></div>
            </div>

            {selectedItem.reviewNotes && (
              <div className="mb-4 rounded-lg border border-amber-100 bg-amber-50 p-3">
                <p className="mb-1 text-[10px] font-medium text-amber-700">Review Notes</p>
                <p className="text-xs font-inter text-amber-800">{selectedItem.reviewNotes}</p>
              </div>
            )}

            <div className="mb-4 rounded-lg border border-soft-grey bg-paper p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-inter uppercase tracking-wide text-metadata-grey">Payload JSON</p>
                <button type="button" onClick={() => copyPayload(selectedItem)} className="inline-flex items-center gap-1 rounded-md border border-soft-grey bg-white px-2 py-1 text-[10px] font-inter text-ink-black hover:bg-paper"><Copy className="h-3 w-3" />{copied ? "Copied" : "Copy"}</button>
              </div>
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap text-[10px] font-mono text-ink-black">{JSON.stringify(selectedItem.payloadJson ?? {}, null, 2)}</pre>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-soft-grey pt-4">
              {selectedItem.status === "pending" && (
                <>
                  <button type="button" disabled={busyItemId === selectedItem.id} onClick={() => void handleReviewAction(selectedItem, "approve")} className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-inter font-medium text-white hover:bg-green-700 disabled:opacity-50"><CheckCircle2 className="h-3.5 w-3.5" />Approve</button>
                  <button type="button" disabled={busyItemId === selectedItem.id} onClick={() => void handleReviewAction(selectedItem, "reject")} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-inter font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"><XCircle className="h-3.5 w-3.5" />Reject</button>
                </>
              )}
              {selectedItem.status === "approved" && selectedItem.activationStatus !== "active" && (
                <button type="button" disabled={busyItemId === selectedItem.id} onClick={() => void handleActivate(selectedItem)} className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-inter font-medium text-white hover:bg-green-700 disabled:opacity-50"><Radio className="h-3.5 w-3.5" />Activate to Engine</button>
              )}
              {selectedItem.activationStatus === "active" && (
                <button type="button" disabled={busyItemId === selectedItem.id} onClick={() => void handleDeactivate(selectedItem)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-inter font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"><Ban className="h-3.5 w-3.5" />Deactivate</button>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
