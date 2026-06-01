import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { ArtDirectionService } from "@/lib/easel-api";
import type { ReviewQueueItem } from "@/lib/easel-api/artDirection";
import ReviewDetailDrawer from "./components/ReviewDetailDrawer";

// ─── Config ──────────────────────────────────────────────────

const typeConfig: Record<string, { label: string; icon: string; color: string }> = {
  token_change:      { label: "Token Change",       icon: "ri-palette-line",        color: "bg-[#c45d3a]/10 text-[#c45d3a]" },
  composition_rule:  { label: "Composition Rule",   icon: "ri-layout-4-line",       color: "bg-amber-100 text-amber-800" },
  surface_rule:      { label: "Surface Rule",        icon: "ri-shield-line",         color: "bg-green-100 text-green-800" },
  cta_intent:        { label: "CTA Intent",          icon: "ri-cursor-line",         color: "bg-orange-100 text-orange-800" },
  quality_gate:      { label: "Quality Gate",        icon: "ri-filter-3-line",       color: "bg-gray-100 text-gray-800" },
  template_brief:    { label: "Template Brief",      icon: "ri-file-list-3-line",    color: "bg-gray-100 text-gray-800" },
  research_pack:     { label: "Research Pack",       icon: "ri-box-3-line",          color: "bg-sky-100 text-sky-800" },
  constitution:      { label: "Constitution",        icon: "ri-book-2-line",         color: "bg-emerald-100 text-emerald-800" },
  taxonomy:          { label: "Taxonomy",            icon: "ri-node-tree",           color: "bg-teal-100 text-teal-800" },
  reference_school:  { label: "Reference School",   icon: "ri-school-line",         color: "bg-indigo-100 text-indigo-800" },
  surface_system:    { label: "Surface System",     icon: "ri-layout-line",         color: "bg-cyan-100 text-cyan-800" },
  specimen:          { label: "Specimen",            icon: "ri-file-code-line",      color: "bg-rose-100 text-rose-800" },
  schema:            { label: "Schema",              icon: "ri-brackets-line",       color: "bg-violet-100 text-violet-800" },
  example:           { label: "Example",             icon: "ri-image-line",          color: "bg-pink-100 text-pink-800" },
};

const riskConfig: Record<string, { label: string; color: string }> = {
  low:    { label: "Low risk",    color: "bg-green-100 text-green-800" },
  medium: { label: "Medium risk", color: "bg-amber-100 text-amber-800" },
  high:   { label: "High risk",   color: "bg-red-100 text-red-800" },
};

const statusConfig: Record<string, { label: string; icon: string; color: string }> = {
  pending:       { label: "Pending",        icon: "ri-time-line",           color: "bg-gray-100 text-gray-800" },
  approved:      { label: "Approved",       icon: "ri-checkbox-circle-line",color: "bg-green-100 text-green-800" },
  rejected:      { label: "Rejected",       icon: "ri-close-circle-line",   color: "bg-red-100 text-red-800" },
  needs_changes: { label: "Needs Changes",  icon: "ri-pencil-line",         color: "bg-amber-100 text-amber-800" },
};

// Mapped item types (from the mapping pipeline)
const MAPPED_TYPES = new Set(["constitution", "taxonomy", "reference_school", "surface_system", "specimen", "schema", "example"]);

// ─── Page ─────────────────────────────────────────────────────

export default function ArtDirectionReviewPage() {
  const { organizationId } = useAuthGuard();
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [noteOpenId, setNoteOpenId] = useState<string | null>(null);
  const [drawerItem, setDrawerItem] = useState<ReviewQueueItem | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      if (!organizationId) {
        if (!mounted) return;
        setLoading(false);
        setError("No active organization selected.");
        setItems([]);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const { data, error: err } = await ArtDirectionService.listArtDirectionReviewItems(organizationId);

        if (!mounted) return;

        if (err) {
          setError(err);
          setItems([]);
        } else {
          setError(null);
          setItems(data ?? []);
        }
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Failed to load review queue.");
        setItems([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();

    return () => {
      mounted = false;
    };
  }, [organizationId]);

  const handleReview = async (id: string, action: "approve" | "reject" | "request_changes") => {
    setReviewing(id);
    const { data, error: err } = await ArtDirectionService.reviewArtDirectionItem(id, action, note);
    if (err) setError(err);
    else if (data) {
      setItems((prev) => prev.map((i) => (i.id === id ? data : i)));
      if (drawerItem?.id === id) setDrawerItem(data);
      setNoteOpenId(null);
      setNote("");
    }
    setReviewing(null);
  };

  const filteredItems = items.filter((item) => {
    const matchType = filterType === "all" || item.itemType === filterType || (filterType === "mapped" && MAPPED_TYPES.has(item.itemType));
    const matchStatus = filterStatus === "all" || item.status === filterStatus;
    return matchType && matchStatus;
  });

  const pendingCount = items.filter((i) => i.status === "pending" || i.status === "needs_changes").length;
  const mappedCount = items.filter((i) => MAPPED_TYPES.has(i.itemType)).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin block mb-3" />
          <p className="text-sm text-[#7a7068]">Loading review queue…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-inter">
      {/* Detail Drawer */}
      {drawerItem && (
        <ReviewDetailDrawer
          item={drawerItem}
          reviewing={reviewing}
          note={note}
          onNoteChange={setNote}
          onReview={handleReview}
          onClose={() => setDrawerItem(null)}
        />
      )}

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/studio/art-direction"
            className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4"
          >
            <i className="ri-arrow-left-s-line text-sm" />
            Back to Art Direction
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 flex items-center justify-center rounded-md bg-[#2a1810]">
                  <i className="ri-shield-line text-white text-sm" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">Review Queue</h1>
                {pendingCount > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#c45d3a] text-white text-xs font-inter font-medium">{pendingCount}</span>
                )}
              </div>
              <p className="text-sm text-[#7a7068]">
                Review imported research and mapped records before they affect any production systems.
                {mappedCount > 0 && <span className="text-[#c45d3a] ml-1 font-medium">{mappedCount} mapped items pending.</span>}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Activation note */}
        <div className="mb-5 p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-2.5">
          <i className="ri-information-line text-[#c45d3a] shrink-0 mt-0.5" />
          <p className="text-xs text-[#7a7068] font-inter">
            Approving items here does <strong className="text-[#2a1810]">not</strong> activate them in the engine. Mapped records only influence the art direction system after full activation is implemented in a future patch.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
          >
            <option value="all">All types</option>
            <option value="mapped">Mapped items only</option>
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

        {/* Empty state */}
        {filteredItems.length === 0 && (
          <div className="text-center py-16">
            <i className="ri-checkbox-circle-line text-green-600 text-4xl block mb-3" />
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">All caught up!</h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto">No items to review with the current filters.</p>
          </div>
        )}

        {/* Review items */}
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const type = typeConfig[item.itemType] || typeConfig.research_pack;
            const risk = riskConfig[item.riskLevel || "low"] || riskConfig.low;
            const statusCfg = statusConfig[item.status] || statusConfig.pending;
            const isMapped = MAPPED_TYPES.has(item.itemType);
            const isActionable = item.status === "pending" || item.status === "needs_changes";
            const isNoteOpen = noteOpenId === item.id;

            return (
              <div key={item.id} className="bg-white rounded-lg border border-[#eceae6] overflow-hidden">
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-9 h-9 flex items-center justify-center rounded-md bg-[#faf9f7] border border-[#eceae6] shrink-0">
                        <i className={`${type.icon} text-[#2a1810] text-sm`} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${type.color}`}>{type.label}</span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${risk.color}`}>{risk.label}</span>
                          {isMapped && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#c45d3a]/10 text-[#c45d3a]">
                              <i className="ri-git-branch-line text-[9px]" /> Mapped
                            </span>
                          )}
                          {item.confidence !== undefined && (
                            <span className="text-[10px] text-[#7a7068] font-inter">{Math.round(item.confidence * 100)}% confidence</span>
                          )}
                        </div>
                        <h3 className="font-inter font-semibold text-[#2a1810] text-sm mb-0.5 truncate">{item.itemName}</h3>
                        {item.source && <p className="text-xs text-[#7a7068] font-inter">Source: {item.source}</p>}
                        {item.sourcePath && <p className="text-xs text-[#7a7068]/70 font-inter font-mono">{item.sourcePath}</p>}
                        {item.createdBy && <p className="text-xs text-[#7a7068] font-inter">By {item.createdBy}</p>}
                        {item.validationWarnings && item.validationWarnings.length > 0 && (
                          <p className="text-xs text-amber-600 font-inter mt-0.5">
                            <i className="ri-alert-line mr-1" />
                            {item.validationWarnings.length} warning(s)
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${statusCfg.color}`}>
                        <i className={`${statusCfg.icon} text-[9px]`} />
                        {statusCfg.label}
                      </span>
                      <button
                        onClick={() => setDrawerItem(item)}
                        className="w-7 h-7 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer"
                        title="View details"
                      >
                        <i className="ri-eye-line text-xs" />
                      </button>
                    </div>
                  </div>

                  {/* Actions */}
                  {isActionable && (
                    <div className="mt-3 pt-3 border-t border-[#eceae6] flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setNoteOpenId(isNoteOpen ? null : item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <i className="ri-chat-1-line text-xs" />
                        Add Note
                      </button>
                      <button
                        onClick={() => handleReview(item.id, "request_changes")}
                        disabled={reviewing === item.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 text-xs font-inter font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        <i className="ri-pencil-line text-xs" />
                        Request Changes
                      </button>
                      <button
                        onClick={() => handleReview(item.id, "reject")}
                        disabled={reviewing === item.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-inter font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        <i className="ri-close-line text-xs" />
                        Reject
                      </button>
                      <button
                        onClick={() => handleReview(item.id, "approve")}
                        disabled={reviewing === item.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600 text-xs font-inter font-medium text-white hover:bg-green-700 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        {reviewing === item.id ? <i className="ri-loader-4-line animate-spin text-xs" /> : <i className="ri-check-line text-xs" />}
                        Approve
                      </button>
                    </div>
                  )}

                  {/* Note input */}
                  {isNoteOpen && (
                    <div className="mt-3">
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={2}
                        placeholder="Add review notes…"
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