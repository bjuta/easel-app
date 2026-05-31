import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useIsProductAdmin } from "@/hooks/useIsProductAdmin";
import { ArtDirectionService } from "@/lib/easel-api";
import type { TemplateFamilyDraft, PromoteTemplateFamilyResult } from "@/lib/easel-api/artDirection";

const statusConfig: Record<string, { label: string; color: string; icon: string }> = {
  draft: { label: "Draft", color: "bg-amber-100 text-amber-800", icon: "ri-edit-line" },
  needs_review: { label: "Needs Review", color: "bg-orange-100 text-orange-800", icon: "ri-time-line" },
  approved: { label: "Approved", color: "bg-green-100 text-green-800", icon: "ri-checkbox-circle-line" },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800", icon: "ri-close-circle-line" },
  archived: { label: "Archived", color: "bg-gray-100 text-gray-800", icon: "ri-archive-line" },
};

export default function TemplateFamilyDraftsPage() {
  const { organizationId } = useAuthGuard();
  const isAdmin = useIsProductAdmin();
  const [drafts, setDrafts] = useState<TemplateFamilyDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDraft, setSelectedDraft] = useState<TemplateFamilyDraft | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSurface, setFilterSurface] = useState("all");
  const [promotionModal, setPromotionModal] = useState<TemplateFamilyDraft | null>(null);
  const [activationModal, setActivationModal] = useState<{ id: string; displayName: string } | null>(null);
  const [promoting, setPromoting] = useState(false);
  const [activating, setActivating] = useState(false);
  const [promotionResult, setPromotionResult] = useState<PromoteTemplateFamilyResult | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    async function load() {
      if (!organizationId) return;
      setLoading(true);
      const { data, error: err } = await ArtDirectionService.listTemplateFamilyDrafts(organizationId);
      if (err) setError(err);
      else setDrafts(data || []);
      setLoading(false);
    }
    load();
  }, [organizationId]);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const surfaces = Array.from(new Set(drafts.map((d) => d.surface))).filter(Boolean);
  const filtered = drafts.filter((d) => {
    const matchStatus = filterStatus === "all" || d.status === filterStatus;
    const matchSurface = filterSurface === "all" || d.surface === filterSurface;
    return matchStatus && matchSurface;
  });

  const handleAction = async (id: string, action: "submit" | "approve" | "reject" | "request_changes") => {
    let result;
    if (action === "submit") result = await ArtDirectionService.submitTemplateFamilyDraftForReview(id);
    else if (action === "approve") result = await ArtDirectionService.approveTemplateFamilyDraft(id);
    else if (action === "reject") result = await ArtDirectionService.rejectTemplateFamilyDraft(id);
    else result = await ArtDirectionService.requestTemplateFamilyDraftChanges(id);

    if (result.data) {
      setDrafts((prev) => prev.map((d) => (d.id === id ? result.data! : d)));
      if (selectedDraft?.id === id) setSelectedDraft(result.data);
    }
  };

  const handlePromote = async (replaceExisting?: boolean) => {
    if (!promotionModal) return;
    setPromoting(true);
    const result = await ArtDirectionService.promoteTemplateFamilyDraft(promotionModal.id, { replaceExisting });
    setPromoting(false);

    if (result.error) {
      showToast('error', result.error);
    } else if (result.data) {
      setPromotionResult(result.data);
      if (!result.data.conflictReport?.blocked) {
        setPromotionModal(null);
        showToast('success', result.data.skipped
          ? 'Already promoted — identical payload, skipped.'
          : 'Successfully promoted to canonical template family.');
      }
    }
  };

  const handleActivateFromPromotion = async (promotedId: string) => {
    setActivating(true);
    const result = await ArtDirectionService.activatePromotedTemplateFamily(promotedId);
    setActivating(false);
    setActivationModal(null);
    if (result.error) {
      showToast('error', result.error);
    } else {
      showToast('success', 'Template family activated. Available for template system inspection.');
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f7] font-inter">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-[100] max-w-sm flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border transition-all ${toast.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          <i className={`${toast.type === 'success' ? 'ri-checkbox-circle-line text-green-600' : 'ri-error-warning-line text-red-600'} text-base shrink-0`} />
          <p className="text-sm font-inter">{toast.message}</p>
        </div>
      )}

      {/* Promotion Confirmation Modal */}
      {promotionModal && (
        <PromotionModal
          draft={promotionModal}
          promoting={promoting}
          conflictReport={promotionResult?.conflictReport}
          onClose={() => { setPromotionModal(null); setPromotionResult(null); }}
          onPromote={handlePromote}
        />
      )}

      {/* Activation Confirmation Modal */}
      {activationModal && (
        <ActivationModal
          id={activationModal.id}
          displayName={activationModal.displayName}
          activating={activating}
          onClose={() => setActivationModal(null)}
          onActivate={handleActivateFromPromotion}
        />
      )}

      {/* Detail Drawer */}
      {selectedDraft && (
        <TemplateFamilyDraftDrawer
          draft={selectedDraft}
          isAdmin={isAdmin}
          onClose={() => setSelectedDraft(null)}
          onAction={handleAction}
          onPromote={(draft) => { setPromotionModal(draft); setPromotionResult(null); }}
          onActivate={(id, name) => setActivationModal({ id, displayName: name })}
        />
      )}

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/studio/art-direction"
            className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4 font-inter"
          >
            <i className="ri-arrow-left-s-line text-sm" />
            Back to Art Direction
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 flex items-center justify-center rounded-md bg-[#2a1810]">
                  <i className="ri-layout-3-line text-white text-sm" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">Template Family Drafts</h1>
              </div>
              <p className="text-sm text-[#7a7068]">
                Draft template families generated from approved brand design systems. Review and approve before promoting.
              </p>
            </div>
            {isAdmin && (
              <Link
                to="/studio/art-direction/promoted-template-families"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#eceae6] bg-white text-sm font-inter font-medium text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
              >
                <i className="ri-check-double-line text-sm text-emerald-600" />
                View Promoted Families
              </Link>
            )}
          </div>
        </div>

        {/* Info banner */}
        <div className="mb-5 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5">
          <i className="ri-information-line text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 font-inter">
            Approved drafts can be <strong>promoted</strong> to canonical template families, then <strong>activated</strong> for the template system.
            Canvas rendering is not yet supported and will be implemented in a future patch.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] cursor-pointer"
          >
            <option value="all">All statuses</option>
            {Object.entries(statusConfig).map(([key, v]) => (
              <option key={key} value={key}>{v.label}</option>
            ))}
          </select>
          {surfaces.length > 0 && (
            <select
              value={filterSurface}
              onChange={(e) => setFilterSurface(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] cursor-pointer"
            >
              <option value="all">All surfaces</option>
              {surfaces.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}
          <span className="ml-auto text-xs text-[#7a7068] font-inter self-center">{filtered.length} of {drafts.length} drafts</span>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-16">
            <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin" />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-white border border-[#eceae6] flex items-center justify-center mx-auto mb-4">
              <i className="ri-layout-3-line text-[#7a7068] text-2xl" />
            </div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">No drafts yet</h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto mb-6">
              Open an approved Brand Design System and use the Template Generation tab to generate template family drafts.
            </p>
            <Link
              to="/studio/art-direction"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
            >
              Go to Art Direction
            </Link>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((draft) => {
              const status = statusConfig[draft.status] || statusConfig.draft;
              const canPromote = isAdmin && (draft.status === 'approved' || draft.reviewStatus === 'approved');
              return (
                <div
                  key={draft.id}
                  onClick={() => setSelectedDraft(draft)}
                  className="bg-white rounded-lg border border-[#eceae6] p-5 hover:border-[#c45d3a]/30 cursor-pointer transition-all group"
                >
                  {/* Wireframe preview */}
                  <div className="h-28 rounded-lg bg-[#faf9f7] border border-[#eceae6] mb-4 flex items-center justify-center relative overflow-hidden">
                    <TemplateFamilyWireframe blueprint={draft.canvasBlueprintJson} />
                  </div>

                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-inter font-semibold text-[#2a1810] text-sm group-hover:text-[#c45d3a] transition-colors line-clamp-2">{draft.name}</h3>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium shrink-0 ${status.color}`}>
                      <i className={`${status.icon} text-[9px]`} />
                      {status.label}
                    </span>
                  </div>

                  <p className="text-[10px] text-[#7a7068] font-mono mb-2">{draft.key}</p>

                  <div className="flex flex-wrap gap-2 text-xs text-[#7a7068] font-inter mb-3">
                    <span className="inline-flex items-center gap-1">
                      <i className="ri-layout-line text-[11px]" />
                      {draft.surface}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <i className="ri-cursor-line text-[11px]" />
                      {draft.intent}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#eceae6]">
                    <span className="text-[10px] text-[#7a7068] font-inter">
                      {draft.formatTargets?.length || 0} formats · {(draft.canvasBlueprintJson as { layers?: unknown[] })?.layers?.length || 0} layers
                    </span>
                    {canPromote && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setPromotionModal(draft); setPromotionResult(null); }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded-md text-[10px] font-inter font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <i className="ri-arrow-up-circle-line text-[10px]" />
                        Promote
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

// ─── Wireframe Preview ───────────────────────────────────────
function TemplateFamilyWireframe({ blueprint }: { blueprint: unknown }) {
  const bp = blueprint as { layers?: Array<{ type: string; role: string; required: boolean; positionRule: string }>; width?: number; height?: number } | null;
  if (!bp || !bp.layers) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <i className="ri-layout-3-line text-[#7a7068] text-2xl" />
      </div>
    );
  }

  const layers = bp.layers.slice(0, 6);
  const roleColors: Record<string, string> = {
    background: "bg-[#eceae6]",
    image: "bg-[#ddd8d2]",
    headline: "bg-[#2a1810]/20",
    subheadline: "bg-[#2a1810]/10",
    body: "bg-[#2a1810]/10",
    cta: "bg-[#c45d3a]/30",
    logo: "bg-[#c45d3a]/20",
    disclaimer: "bg-[#7a7068]/20",
  };

  return (
    <div className="w-full h-full p-2 relative">
      <div className="w-full h-full border border-dashed border-[#eceae6] rounded relative overflow-hidden bg-[#faf9f7]">
        {layers.map((layer, i) => {
          const color = roleColors[layer.role] || "bg-gray-200";
          const isBackground = layer.role === "background" || layer.role === "image";
          const isCta = layer.role === "cta";
          const isHeadline = layer.role === "headline" || layer.role === "subheadline";

          return (
            <div
              key={i}
              className={`absolute ${isBackground ? "inset-0" : ""} ${color} rounded-sm`}
              style={!isBackground ? {
                left: isCta ? "50%" : "8px",
                transform: isCta ? "translateX(-50%)" : undefined,
                right: isCta ? undefined : "8px",
                bottom: isCta ? "8px" : undefined,
                top: `${8 + i * 16}px`,
                height: isCta ? "16px" : isHeadline ? "14px" : "10px",
                width: isCta ? "48px" : undefined,
              } : undefined}
              title={`${layer.role}: ${layer.positionRule}`}
            />
          );
        })}
        <div className="absolute bottom-1 right-1 text-[8px] text-[#7a7068] font-mono bg-white/80 px-1 rounded">
          {bp.width}×{bp.height}
        </div>
      </div>
    </div>
  );
}

// ─── Promotion Modal ─────────────────────────────────────────
function PromotionModal({
  draft,
  promoting,
  conflictReport,
  onClose,
  onPromote,
}: {
  draft: TemplateFamilyDraft;
  promoting: boolean;
  conflictReport?: PromoteTemplateFamilyResult['conflictReport'];
  onClose: () => void;
  onPromote: (replaceExisting?: boolean) => void;
}) {
  const bp = draft.canvasBlueprintJson as { layers?: unknown[]; width?: number; height?: number } | undefined;
  const payload = draft.payloadJson as Record<string, unknown>;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-lg mx-4 overflow-hidden">
        <div className="p-5 border-b border-[#eceae6]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-emerald-600 shrink-0">
                <i className="ri-arrow-up-circle-line text-white text-base" />
              </div>
              <div>
                <h2 className="font-garamond text-xl font-semibold text-[#2a1810]">Promote to Template Family</h2>
                <p className="text-xs text-[#7a7068] font-inter mt-0.5">Create a canonical template family from this approved draft</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer shrink-0">
              <i className="ri-close-line text-sm" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Notice */}
          <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] text-xs text-[#7a7068] font-inter">
            Promotion creates a canonical template family from this approved draft. It will not become available in the canvas until canvas rendering support is implemented in a future patch.
          </div>

          {/* Draft summary */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Name", value: draft.name },
              { label: "Key", value: draft.key },
              { label: "Surface", value: draft.surface },
              { label: "Intent", value: draft.intent },
              { label: "Format targets", value: draft.formatTargets?.join(", ") || "—" },
              { label: "Canvas layers", value: String(bp?.layers?.length ?? 0) },
              { label: "Quality gates", value: String((payload?.qualityGates as unknown[] | undefined)?.length ?? 0) },
            ].map((item) => (
              <div key={item.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-2.5">
                <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-0.5">{item.label}</p>
                <p className="text-xs font-inter font-medium text-[#2a1810] truncate">{item.value}</p>
              </div>
            ))}
          </div>

          {/* Conflict report */}
          {conflictReport && (
            <div className={`p-3 rounded-lg border ${conflictReport.blocked ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="flex items-center gap-1.5 mb-1.5">
                <i className={`${conflictReport.blocked ? 'ri-error-warning-line text-red-600' : 'ri-alert-line text-amber-600'} text-sm`} />
                <p className={`text-xs font-inter font-semibold ${conflictReport.blocked ? 'text-red-800' : 'text-amber-800'}`}>
                  {conflictReport.identical ? 'Identical payload already promoted' : 'Conflict detected: different payload exists'}
                </p>
              </div>
              <p className={`text-xs font-inter ${conflictReport.blocked ? 'text-red-700' : 'text-amber-700'}`}>{conflictReport.reason}</p>
              {conflictReport.blocked && (
                <button
                  onClick={() => onPromote(true)}
                  disabled={promoting}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-inter font-medium hover:bg-amber-700 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <i className="ri-refresh-line text-xs" />
                  Replace Existing
                </button>
              )}
            </div>
          )}
        </div>

        <div className="p-5 border-t border-[#eceae6] flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={promoting}
            className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            Cancel
          </button>
          {!conflictReport?.blocked && (
            <button
              onClick={() => onPromote()}
              disabled={promoting}
              className="inline-flex items-center gap-2 px-5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-inter font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {promoting ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className="ri-arrow-up-circle-line text-sm" />}
              {promoting ? 'Promoting…' : 'Promote to Template Family'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Activation Modal ────────────────────────────────────────
function ActivationModal({
  id,
  displayName,
  activating,
  onClose,
  onActivate,
}: {
  id: string;
  displayName: string;
  activating: boolean;
  onClose: () => void;
  onActivate: (id: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-md mx-4 overflow-hidden">
        <div className="p-5 border-b border-[#eceae6]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#2a1810] shrink-0">
                <i className="ri-flashlight-line text-white text-base" />
              </div>
              <div>
                <h2 className="font-garamond text-xl font-semibold text-[#2a1810]">Activate Template Family</h2>
                <p className="text-xs text-[#7a7068] font-inter mt-0.5">Make this family available to the template system</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] cursor-pointer shrink-0">
              <i className="ri-close-line text-sm" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm font-inter text-[#7a7068]">
            Activation makes <strong className="text-[#2a1810]">{displayName}</strong> available to the Easel template system.
          </p>

          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5">
            <i className="ri-information-line text-amber-600 text-sm shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 font-inter">
              Available for template system inspection only. Canvas rendering support comes in a future patch.
            </p>
          </div>
        </div>

        <div className="p-5 border-t border-[#eceae6] flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={activating}
            className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={() => onActivate(id)}
            disabled={activating}
            className="inline-flex items-center gap-2 px-5 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {activating ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className="ri-flashlight-line text-sm" />}
            {activating ? 'Activating…' : 'Activate'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Draft Detail Drawer ─────────────────────────────────────
function TemplateFamilyDraftDrawer({
  draft,
  isAdmin,
  onClose,
  onAction,
  onPromote,
  onActivate,
}: {
  draft: TemplateFamilyDraft;
  isAdmin: boolean;
  onClose: () => void;
  onAction: (id: string, action: "submit" | "approve" | "reject" | "request_changes") => void;
  onPromote: (draft: TemplateFamilyDraft) => void;
  onActivate: (id: string, name: string) => void;
}) {
  const [activeTab, setActiveTab] = useState("summary");
  const [acting, setActing] = useState(false);
  const payload = draft.payloadJson as Record<string, unknown>;

  const handleAction = async (action: "submit" | "approve" | "reject" | "request_changes") => {
    setActing(true);
    await onAction(draft.id, action);
    setActing(false);
  };

  const tabs = [
    { id: "summary", label: "Summary", icon: "ri-file-text-line" },
    { id: "rules", label: "Rules", icon: "ri-list-check" },
    { id: "blueprint", label: "Canvas Blueprint", icon: "ri-layout-3-line" },
    { id: "variants", label: "Variants", icon: "ri-stack-line" },
    { id: "quality", label: "Quality Gates", icon: "ri-shield-check-line" },
    { id: "provenance", label: "Provenance", icon: "ri-history-line" },
  ];

  const statusCfg = statusConfig[draft.status] || statusConfig.draft;
  const isActionable = draft.status === "draft" || draft.status === "needs_review";
  const canPromote = isAdmin && (draft.status === 'approved' || draft.reviewStatus === 'approved');

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-[#eceae6] flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-[#eceae6] bg-white sticky top-0 z-10">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 flex items-center justify-center rounded-md bg-[#2a1810] shrink-0">
                <i className="ri-layout-3-line text-white text-sm" />
              </div>
              <div className="min-w-0">
                <h2 className="font-garamond text-lg font-semibold text-[#2a1810] truncate">{draft.name}</h2>
                <p className="text-[10px] text-[#7a7068] font-mono">{draft.key}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer shrink-0"
            >
              <i className="ri-close-line text-sm" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap mb-3">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${statusCfg.color}`}>
              <i className={`${statusCfg.icon} text-[9px]`} />
              {statusCfg.label}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#faf9f7] border border-[#eceae6] text-[#7a7068]">
              <i className="ri-layout-line text-[9px]" />
              {draft.surface}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#faf9f7] border border-[#eceae6] text-[#7a7068]">
              <i className="ri-cursor-line text-[9px]" />
              {draft.intent}
            </span>
            {draft.confidence !== undefined && (
              <span className="text-[10px] text-[#7a7068] font-inter">{Math.round(draft.confidence * 100)}% confidence</span>
            )}
          </div>

          {/* Action row */}
          <div className="flex items-center gap-2 flex-wrap">
            {isActionable && !acting && (
              <>
                {draft.status === "draft" && (
                  <button
                    onClick={() => handleAction("submit")}
                    disabled={acting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2a1810] text-white rounded-lg text-xs font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <i className="ri-send-plane-line text-xs" />
                    Submit for Review
                  </button>
                )}
                {draft.status === "needs_review" && (
                  <>
                    <button
                      onClick={() => handleAction("request_changes")}
                      disabled={acting}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 text-xs font-inter font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <i className="ri-chat-1-line text-xs" />
                      Request Changes
                    </button>
                    <button
                      onClick={() => handleAction("reject")}
                      disabled={acting}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-inter font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <i className="ri-close-line text-xs" />
                      Reject
                    </button>
                    <button
                      onClick={() => handleAction("approve")}
                      disabled={acting}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-inter font-medium hover:bg-green-700 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <i className="ri-check-line text-xs" />
                      Approve
                    </button>
                  </>
                )}
              </>
            )}
            {acting && <i className="ri-loader-4-line animate-spin text-[#c45d3a] text-base" />}
            {canPromote && (
              <button
                onClick={() => onPromote(draft)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-inter font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer ml-auto"
              >
                <i className="ri-arrow-up-circle-line text-xs" />
                Promote to Template Family
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-[#eceae6] px-5 overflow-x-auto">
          <div className="flex gap-1 min-w-max py-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[#2a1810] text-white"
                    : "text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7]"
                }`}
              >
                <i className={`${tab.icon} text-xs`} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-5 overflow-y-auto">
          {activeTab === "summary" && <SummaryTab draft={draft} payload={payload} />}
          {activeTab === "rules" && <RulesTab payload={payload} />}
          {activeTab === "blueprint" && <BlueprintTab blueprint={draft.canvasBlueprintJson} />}
          {activeTab === "variants" && <VariantsTab payload={payload} />}
          {activeTab === "quality" && <QualityGatesTab payload={payload} />}
          {activeTab === "provenance" && <ProvenanceTab provenance={draft.provenanceJson} />}
        </div>
      </div>
    </div>
  );
}

// ─── Tab Components ─────────────────────────────────────────

function SummaryTab({ draft, payload }: { draft: TemplateFamilyDraft; payload: Record<string, unknown> }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Surface", value: draft.surface },
          { label: "Intent", value: draft.intent },
          { label: "Composition", value: String(payload.compositionType || "—") },
          { label: "Formats", value: draft.formatTargets?.join(", ") || "—" },
        ].map((item) => (
          <div key={item.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-3">
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">{item.label}</p>
            <p className="text-sm font-inter text-[#2a1810] font-medium">{item.value}</p>
          </div>
        ))}
      </div>

      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-xs mb-2">Content Types</h4>
        <div className="flex flex-wrap gap-1">
          {((payload.supportedContentTypes || []) as string[]).map((t) => (
            <span key={t} className="px-2 py-1 rounded-md bg-[#c45d3a]/10 text-[#c45d3a] text-[11px] font-inter">{t}</span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-xs mb-2">Required Elements</h4>
          <ul className="space-y-1">
            {((payload.requiredElements || []) as string[]).map((el) => (
              <li key={el} className="flex items-center gap-1.5 text-xs text-[#2a1810] font-inter">
                <i className="ri-checkbox-circle-line text-green-600 text-xs shrink-0" />
                {el}
              </li>
            ))}
          </ul>
        </div>
        {payload.forbiddenElements && (
          <div>
            <h4 className="font-inter font-semibold text-[#2a1810] text-xs mb-2">Forbidden Elements</h4>
            <ul className="space-y-1">
              {((payload.forbiddenElements || []) as string[]).map((el) => (
                <li key={el} className="flex items-center gap-1.5 text-xs text-red-700 font-inter">
                  <i className="ri-close-circle-line text-red-500 text-xs shrink-0" />
                  {el}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {(payload.risks as string[] | undefined)?.length ? (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
          <h4 className="font-inter font-semibold text-amber-800 text-xs mb-2">Risks</h4>
          <ul className="space-y-1">
            {(payload.risks as string[]).map((r, i) => (
              <li key={i} className="text-xs text-amber-700 font-inter">{r}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function RulesTab({ payload }: { payload: Record<string, unknown> }) {
  const ruleSections = [
    { key: "layoutRules", label: "Layout Rules", icon: "ri-layout-4-line", color: "text-indigo-600" },
    { key: "typographyRules", label: "Typography Rules", icon: "ri-text", color: "text-amber-600" },
    { key: "colorRules", label: "Color Rules", icon: "ri-palette-line", color: "text-[#c45d3a]" },
    { key: "imageryRules", label: "Imagery Rules", icon: "ri-image-line", color: "text-teal-600" },
    { key: "ctaRules", label: "CTA Rules", icon: "ri-cursor-line", color: "text-orange-600" },
    { key: "motionRules", label: "Motion Rules", icon: "ri-movie-line", color: "text-violet-600" },
    { key: "responsiveRules", label: "Responsive Rules", icon: "ri-device-line", color: "text-cyan-600" },
    { key: "accessibilityRules", label: "Accessibility Rules", icon: "ri-eye-line", color: "text-emerald-600" },
  ];

  return (
    <div className="space-y-4">
      {ruleSections.map((section) => {
        const rules = (payload[section.key] || []) as string[];
        if (rules.length === 0) return null;
        return (
          <div key={section.key}>
            <div className="flex items-center gap-1.5 mb-2">
              <i className={`${section.icon} text-sm ${section.color}`} />
              <h4 className="font-inter font-semibold text-[#2a1810] text-xs">{section.label}</h4>
            </div>
            <ul className="space-y-1 pl-5">
              {rules.map((rule, i) => (
                <li key={i} className="text-xs text-[#7a7068] font-inter list-disc">{rule}</li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function BlueprintTab({ blueprint }: { blueprint: unknown }) {
  const bp = blueprint as { layers?: Array<Record<string, unknown>>; width?: number; height?: number; safeZones?: Array<Record<string, unknown>>; baseFormat?: string } | null;
  if (!bp) {
    return <p className="text-sm text-[#7a7068] font-inter text-center py-8">No canvas blueprint available.</p>;
  }

  const layers = (bp.layers || []) as Array<Record<string, unknown>>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Format", value: String(bp.baseFormat || "—") },
          { label: "Width", value: bp.width ? `${bp.width}px` : "—" },
          { label: "Height", value: bp.height ? `${bp.height}px` : "—" },
        ].map((item) => (
          <div key={item.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-3 text-center">
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">{item.label}</p>
            <p className="text-sm font-inter font-semibold text-[#2a1810]">{item.value}</p>
          </div>
        ))}
      </div>

      {bp.safeZones && (bp.safeZones as Array<Record<string, unknown>>).length > 0 && (
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-xs mb-2">Safe Zones</h4>
          <div className="space-y-1">
            {(bp.safeZones as Array<Record<string, unknown>>).map((sz, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#faf9f7] border border-[#eceae6] text-xs font-inter">
                <span className="font-medium text-[#2a1810]">{String(sz.name || "Zone")}</span>
                <span className="text-[#7a7068] font-mono">T:{sz.top} B:{sz.bottom} L:{sz.left} R:{sz.right}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-xs mb-2">{layers.length} Layers</h4>
        <div className="space-y-2">
          {layers.map((layer, i) => {
            const type = String(layer.type || "unknown");
            const typeIcon: Record<string, string> = { text: "ri-text", image: "ri-image-line", shape: "ri-shape-line", cta: "ri-cursor-line", group: "ri-group-line", spacer: "ri-split-cells-horizontal" };
            const constraints = layer.constraints as Record<string, unknown> | undefined;
            const tokenBindings = layer.tokenBindings as Record<string, string> | undefined;
            return (
              <div key={i} className="bg-white rounded-lg border border-[#eceae6] p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <i className={`${typeIcon[type] || "ri-file-line"} text-[#7a7068] text-sm`} />
                    <span className="font-inter font-semibold text-[#2a1810] text-xs">{String(layer.id || i)}</span>
                    <span className="text-[10px] text-[#7a7068] font-inter">({String(layer.role || type)})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {layer.required && <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 text-[9px] font-inter font-medium">required</span>}
                    {layer.zIndex !== undefined && <span className="px-1.5 py-0.5 rounded bg-[#faf9f7] text-[#7a7068] text-[9px] font-mono">z:{String(layer.zIndex)}</span>}
                  </div>
                </div>
                <p className="text-[10px] text-[#7a7068] font-inter mb-1">
                  <span className="font-medium text-[#2a1810]">Position:</span> {String(layer.positionRule || "—")}
                </p>
                {tokenBindings && Object.keys(tokenBindings).length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(tokenBindings).map(([k, v]) => (
                      <span key={k} className="px-1.5 py-0.5 rounded bg-[#c45d3a]/10 text-[#c45d3a] text-[9px] font-mono">{k}:{v}</span>
                    ))}
                  </div>
                )}
                {constraints && Object.keys(constraints).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {Object.entries(constraints).map(([k, v]) => (
                      <span key={k} className="px-1.5 py-0.5 rounded bg-[#faf9f7] border border-[#eceae6] text-[9px] font-mono text-[#7a7068]">{k}:{String(v)}</span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function VariantsTab({ payload }: { payload: Record<string, unknown> }) {
  const variants = (payload.variants || []) as Array<Record<string, unknown>>;
  if (variants.length === 0) {
    return <p className="text-sm text-[#7a7068] font-inter text-center py-8">No variants defined.</p>;
  }

  return (
    <div className="space-y-3">
      {variants.map((variant, i) => {
        const bp = variant.canvasBlueprint as { width?: number; height?: number; baseFormat?: string } | undefined;
        const mods = (variant.modifications || []) as Array<{ layerId: string; change: string; reason: string }>;
        return (
          <div key={i} className="bg-white rounded-lg border border-[#eceae6] overflow-hidden">
            <div className="bg-[#faf9f7] px-4 py-3 border-b border-[#eceae6] flex items-center justify-between">
              <div>
                <h4 className="font-inter font-semibold text-[#2a1810] text-sm">{String(variant.name || "Variant")}</h4>
                <p className="text-[10px] text-[#7a7068] font-mono">{String(variant.formatTarget || "")}</p>
              </div>
              {bp && <span className="text-[10px] text-[#7a7068] font-mono">{bp.width}×{bp.height}</span>}
            </div>
            {mods.length > 0 && (
              <div className="p-4">
                <h5 className="text-[10px] uppercase tracking-wider text-[#7a7068] font-inter mb-2">Modifications from base</h5>
                <div className="space-y-1">
                  {mods.map((mod, j) => (
                    <div key={j} className="text-xs font-inter text-[#7a7068]">
                      <span className="font-medium text-[#2a1810]">[{mod.layerId}]</span> {mod.change}
                      {mod.reason && <span className="text-[#7a7068]/70 ml-1">— {mod.reason}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function QualityGatesTab({ payload }: { payload: Record<string, unknown> }) {
  const gates = (payload.qualityGates || []) as Array<{ rule: string; check: string; severity: string; autoEnforceable?: boolean }>;
  if (gates.length === 0) {
    return <p className="text-sm text-[#7a7068] font-inter text-center py-8">No quality gates defined.</p>;
  }

  const severityConfig: Record<string, { color: string; label: string }> = {
    must: { color: "bg-red-100 text-red-800", label: "Must" },
    should: { color: "bg-amber-100 text-amber-800", label: "Should" },
    may: { color: "bg-green-100 text-green-800", label: "May" },
  };

  return (
    <div className="space-y-3">
      {gates.map((gate, i) => {
        const sev = severityConfig[gate.severity] || severityConfig.should;
        return (
          <div key={i} className="bg-white rounded-lg border border-[#eceae6] p-4">
            <div className="flex items-start justify-between gap-2 mb-2">
              <p className="font-inter font-semibold text-[#2a1810] text-sm">{gate.rule}</p>
              <div className="flex items-center gap-1 shrink-0">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${sev.color}`}>{sev.label}</span>
                {gate.autoEnforceable && <span className="px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-emerald-100 text-emerald-800">Auto</span>}
              </div>
            </div>
            <p className="text-[10px] text-[#7a7068] font-mono bg-[#faf9f7] border border-[#eceae6] rounded px-2 py-1">{gate.check}</p>
          </div>
        );
      })}
    </div>
  );
}

function ProvenanceTab({ provenance }: { provenance: Record<string, unknown> }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Generator Version", value: String(provenance.generatorVersion || "—") },
          { label: "Prompt Version", value: String(provenance.promptVersion || "—") },
          { label: "Provider", value: String(provenance.provider || "—") },
          { label: "Model", value: String(provenance.model || "—") },
        ].map((item) => (
          <div key={item.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-3">
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">{item.label}</p>
            <p className="text-xs font-mono text-[#2a1810]">{item.value}</p>
          </div>
        ))}
      </div>
      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-xs mb-2">Full Provenance JSON</h4>
        <pre className="bg-[#1e1814] text-[#eceae6] rounded-lg p-3 text-[11px] font-mono overflow-x-auto max-h-64 overflow-y-auto">
          {JSON.stringify(provenance, null, 2)}
        </pre>
      </div>
    </div>
  );
}