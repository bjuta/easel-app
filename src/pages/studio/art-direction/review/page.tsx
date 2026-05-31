import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Shield,
  Sparkles,
  BookOpen,
  FileText,
  Layers,
  Dna,
  Check,
  Ban,
  MessageSquare,
  Eye,
} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { ArtDirectionService } from "@/lib/easel-api";
import type { ReviewQueueItem } from "@/mocks/artDirection";

const typeConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  reference_school: { label: "Reference School", icon: BookOpen, color: "bg-[#c45d3a]/10 text-[#c45d3a]" },
  specimen: { label: "Specimen", icon: Layers, color: "bg-amber-100 text-amber-800" },
  surface_system: { label: "Surface System", icon: Shield, color: "bg-green-100 text-green-800" },
  brand_design_system: { label: "Design System", icon: Sparkles, color: "bg-orange-100 text-orange-800" },
  template_brief: { label: "Template Brief", icon: FileText, color: "bg-gray-100 text-gray-800" },
  dna_suggestion: { label: "DNA Suggestion", icon: Dna, color: "bg-blue-100 text-blue-800" },
};

const riskConfig: Record<string, { label: string; color: string }> = {
  low: { label: "Low risk", color: "bg-green-100 text-green-800" },
  medium: { label: "Medium risk", color: "bg-amber-100 text-amber-800" },
  high: { label: "High risk", color: "bg-orange-100 text-orange-800" },
  critical: { label: "Critical risk", color: "bg-red-100 text-red-800" },
};

const statusConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  pending: { label: "Pending", icon: Clock, color: "bg-gray-100 text-gray-800" },
  approved: { label: "Approved", icon: CheckCircle2, color: "bg-green-100 text-green-800" },
  rejected: { label: "Rejected", icon: XCircle, color: "bg-red-100 text-red-800" },
  needs_changes: { label: "Needs Changes", icon: AlertCircle, color: "bg-amber-100 text-amber-800" },
  reference_only: { label: "Reference Only", icon: Eye, color: "bg-gray-100 text-gray-800" },
  active: { label: "Active", icon: CheckCircle2, color: "bg-green-100 text-green-800" },
};

export default function ArtDirectionReviewPage() {
  const { organizationId } = useAuthGuard();
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error: err } = await ArtDirectionService.listArtDirectionReviewItems();
      if (err) setError(err);
      else setItems(data || []);
      setLoading(false);
    }
    load();
  }, []);

  const handleReview = async (id: string, action: "approve" | "reject" | "request_changes") => {
    setReviewing(id);
    const { data, error: err } = await ArtDirectionService.reviewArtDirectionItem(id, action);
    if (err) setError(err);
    else if (data) {
      setItems((prev) => prev.map((i) => (i.id === id ? data : i)));
      setExpandedId(null);
      setNote("");
    }
    setReviewing(null);
  };

  const filteredItems = items.filter((item) => {
    const matchType = filterType === "all" || item.type === filterType;
    const matchStatus = filterStatus === "all" || item.status === filterStatus;
    return matchType && matchStatus;
  });

  const pendingCount = items.filter((i) => i.status === "pending" || i.status === "needs_changes").length;

  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-6 h-6 text-[#c45d3a] animate-spin mx-auto mb-3" />
          <p className="text-sm text-[#7a7068]">Loading review queue...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-inter">
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/studio/art-direction"
            className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Art Direction
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-md bg-[#2a1810] flex items-center justify-center">
                  <Shield className="w-4 h-4 text-white" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">
                  Review Queue
                </h1>
                {pendingCount > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#c45d3a] text-white text-xs font-inter font-medium">
                    {pendingCount}
                  </span>
                )}
              </div>
              <p className="text-sm text-[#7a7068]">
                Review imported research and generated brand systems before they affect production.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 font-inter">{error}</p>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
          >
            <option value="all">All types</option>
            {Object.entries(typeConfig).map(([key, v]) => (
              <option key={key} value={key}>{v.label}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
          >
            <option value="all">All statuses</option>
            {Object.entries(statusConfig).map(([key, v]) => (
              <option key={key} value={key}>{v.label}</option>
            ))}
          </select>
          <span className="ml-auto text-xs text-[#7a7068] font-inter self-center">
            {filteredItems.length} of {items.length} items
          </span>
        </div>

        {/* Review items */}
        {filteredItems.length === 0 && (
          <div className="text-center py-16">
            <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-3" />
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">
              All caught up!
            </h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto">
              No items to review with the current filters.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {filteredItems.map((item) => {
            const type = typeConfig[item.type] || typeConfig.specimen;
            const TypeIcon = type.icon;
            const risk = riskConfig[item.riskLevel] || riskConfig.low;
            const statusCfg = statusConfig[item.status] || statusConfig.pending;
            const StatusIcon = statusCfg.icon;
            const isExpanded = expandedId === item.id;

            return (
              <div key={item.id} className="bg-white rounded-lg border border-[#eceae6] overflow-hidden">
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-md bg-[#faf9f7] border border-[#eceae6] flex items-center justify-center shrink-0">
                        <TypeIcon className="w-4 h-4 text-[#2a1810]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${type.color}`}>
                            {type.label}
                          </span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${risk.color}`}>
                            {risk.label}
                          </span>
                          <span className="text-[10px] text-[#7a7068] font-inter">
                            {Math.round(item.confidence * 100)}% confidence
                          </span>
                        </div>
                        <h3 className="font-inter font-semibold text-[#2a1810] text-sm mb-0.5">{item.name}</h3>
                        <p className="text-xs text-[#7a7068] font-inter">Source: {item.source}</p>
                        <p className="text-xs text-[#7a7068] font-inter">By {item.createdBy}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${statusCfg.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {statusCfg.label}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  {(item.status === "pending" || item.status === "needs_changes") && (
                    <div className="mt-3 pt-3 border-t border-[#eceae6] flex items-center gap-2">
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Add Note
                      </button>
                      <button
                        onClick={() => handleReview(item.id, "request_changes")}
                        disabled={reviewing === item.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 text-xs font-inter font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        Request Changes
                      </button>
                      <button
                        onClick={() => handleReview(item.id, "reject")}
                        disabled={reviewing === item.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-inter font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        Reject
                      </button>
                      <button
                        onClick={() => handleReview(item.id, "approve")}
                        disabled={reviewing === item.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600 text-xs font-inter font-medium text-white hover:bg-green-700 transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        {reviewing === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        Approve
                      </button>
                    </div>
                  )}

                  {/* Note input */}
                  {isExpanded && (
                    <div className="mt-3">
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={2}
                        placeholder="Add review notes..."
                        className="w-full px-3 py-2 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] resize-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}