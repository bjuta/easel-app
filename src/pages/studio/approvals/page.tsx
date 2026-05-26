import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Search,
  Filter,
  MessageSquare,
  Mail,
  AlertCircle,
  Inbox,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import UpgradeBanner from "@/components/feature/UpgradeBanner";
import PlanBadge from "@/components/feature/PlanBadge";

interface ApprovalRequest {
  id: number;
  asset_id: number;
  token: string;
  reviewer_email: string;
  reviewer_name: string | null;
  status: string;
  message: string | null;
  created_by: string | null;
  organization_id: number | null;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
  asset?: {
    id: number;
    title: string;
    copy_headline: string;
    entity_type: string;
    template_family: string;
    color_mode: string;
    image_url: string;
  };
  comment_count?: number;
}

const STATUS_OPTIONS = ["all", "pending", "approved", "rejected", "expired"];

export default function ApprovalsPage() {
  return (
    <BrandConfigProvider>
      <ApprovalsContent />
    </BrandConfigProvider>
  );
}

function ApprovalsContent() {
  const { organizationId } = useBrandConfig();
  const navigate = useNavigate();
  const {
    effectivePlan,
    canUseApprovalWorkflows,
  } = useSubscription(organizationId);
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [error, setError] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (!organizationId) {
      setRequests([]);
      setLoading(false);
      return;
    }

    let query = supabase
      .from("studio_approval_requests")
      .select(
        `*,
        asset:studio_assets(id, title, copy_headline, entity_type, template_family, color_mode, image_url)`
      )
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    if (filterStatus !== "all") {
      query = query.eq("status", filterStatus);
    }

    const { data, error: reqError } = await query;

    if (reqError) {
      setError(reqError.message);
      setLoading(false);
      return;
    }

    // Fetch comment counts per request
    const requestIds = (data || []).map((r) => r.id);
    let commentCounts: Record<number, number> = {};
    if (requestIds.length > 0) {
      const { data: commentData } = await supabase
        .from("studio_approval_comments")
        .select("request_id")
        .in("request_id", requestIds);

      (commentData || []).forEach((c) => {
        commentCounts[c.request_id] = (commentCounts[c.request_id] || 0) + 1;
      });
    }

    const enriched = (data || []).map((r) => ({
      ...r,
      comment_count: commentCounts[r.id] || 0,
    }));

    setRequests(enriched);
    setLoading(false);
  }, [organizationId, filterStatus]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const filtered = requests.filter((r) => {
    const q = searchQuery.toLowerCase();
    const assetTitle = r.asset?.copy_headline || r.asset?.title || "";
    return (
      assetTitle.toLowerCase().includes(q) ||
      r.reviewer_email.toLowerCase().includes(q) ||
      (r.reviewer_name || "").toLowerCase().includes(q)
    );
  });

  const stats = {
    total: requests.length,
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
  };

  function statusBadge(status: string) {
    switch (status) {
      case "approved":
        return "bg-easel-green/15 text-easel-green";
      case "rejected":
        return "bg-red-50 text-red-600";
      case "expired":
        return "bg-soft-grey text-metadata-grey";
      case "pending":
      default:
        return "bg-amber-50 text-amber-700";
    }
  }

  function statusIcon(status: string) {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="w-3.5 h-3.5" />;
      case "rejected":
        return <XCircle className="w-3.5 h-3.5" />;
      case "expired":
        return <AlertCircle className="w-3.5 h-3.5" />;
      default:
        return <Clock className="w-3.5 h-3.5" />;
    }
  }

  function timeAgo(date: string) {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-garamond text-3xl font-semibold text-ink-black mb-1">
              Approval Requests
            </h1>
            <p className="text-sm text-metadata-grey">
              {stats.pending} pending · {stats.approved} approved · {stats.rejected} rejected
            </p>
          </div>
          <Link
            to="/studio/library"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Library
          </Link>
        </div>

        {/* No org state */}
        {!organizationId && (
          <div className="mb-6 p-6 bg-white rounded-lg border border-soft-grey text-center">
            <Building2 className="w-8 h-8 text-soft-grey mx-auto mb-3" />
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">
              Select an Organization
            </h3>
            <p className="text-sm text-metadata-grey mb-4 max-w-md mx-auto">
              Choose an organization from the navbar dropdown to see approval requests.
            </p>
            <Link
              to="/studio/organizations"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
            >
              Go to Organizations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Plan gating */}
        {organizationId && !canUseApprovalWorkflows && (
          <div className="mb-6">
            <UpgradeBanner
              feature="Approval workflows"
              requiredPlan="Team"
              currentPlan={effectivePlan}
            />
          </div>
        )}

        {/* Filters */}
        {organizationId && canUseApprovalWorkflows && (
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by asset title, reviewer name..."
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
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="text-center py-16">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3 text-metadata-grey" />
            <p className="text-sm text-metadata-grey">Loading requests...</p>
          </div>
        ) : !organizationId || !canUseApprovalWorkflows ? (
          <div />
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-lg border border-soft-grey">
            <Inbox className="w-12 h-12 text-soft-grey mx-auto mb-4" />
            <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">
              No approval requests
            </h3>
            <p className="text-sm text-metadata-grey mb-4 max-w-md mx-auto">
              {searchQuery || filterStatus !== "all"
                ? "Try adjusting your filters or search query."
                : "Request approvals from the editor or campaign pages to get started."}
            </p>
            {(searchQuery || filterStatus !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setFilterStatus("all");
                }}
                className="text-sm text-easel-green hover:underline font-inter"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
            {filtered.map((request, i) => {
              const assetTitle =
                request.asset?.copy_headline ||
                request.asset?.title ||
                `Asset #${request.asset_id}`;
              return (
                <Link
                  key={request.id}
                  to={`/studio/approvals/${request.id}`}
                  className={`flex items-center gap-4 p-4 hover:bg-paper/50 transition-colors ${
                    i !== filtered.length - 1 ? "border-b border-soft-grey" : ""
                  }`}
                >
                  {/* Asset thumbnail */}
                  <div className="w-12 h-12 rounded-md bg-deep-charcoal/5 flex items-center justify-center shrink-0 overflow-hidden">
                    {request.asset?.image_url ? (
                      <img
                        src={request.asset.image_url}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Mail className="w-5 h-5 text-metadata-grey" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-garamond text-sm font-semibold text-ink-black truncate">
                      {assetTitle}
                    </h3>
                    <p className="text-[11px] text-metadata-grey mt-0.5">
                      {request.asset?.template_family} · {request.asset?.color_mode} ·{" "}
                      {request.asset?.entity_type}
                    </p>
                  </div>

                  <div className="hidden sm:flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 rounded-full ${statusBadge(
                        request.status
                      )}`}
                    >
                      {statusIcon(request.status)}
                      {request.status}
                    </span>
                    {request.comment_count > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-metadata-grey bg-paper px-2 py-0.5 rounded-full">
                        <MessageSquare className="w-3 h-3" />
                        {request.comment_count}
                      </span>
                    )}
                  </div>

                  <div className="hidden md:block text-[11px] text-metadata-grey shrink-0 w-24 text-right">
                    {timeAgo(request.created_at)}
                  </div>

                  <ArrowRight className="w-4 h-4 text-metadata-grey shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}