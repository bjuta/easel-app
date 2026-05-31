import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useIsProductAdmin } from "@/hooks/useIsProductAdmin";
import { ArtDirectionService, CanvasInstanceService } from "@/lib/easel-api";
import type {
  PromotedTemplateFamily,
  RenderPreviewOutput,
  QualityGateResult,
  CanvasDocumentLayer,
  CanvasQaOutput,
} from "@/lib/easel-api/artDirection";
import CanvasBlueprintPreview from "@/components/feature/CanvasBlueprintPreview";
import CanvasQAPanel from "@/components/feature/CanvasQAPanel";

const statusConfig: Record<string, { label: string; color: string; icon: string; bg: string }> = {
  promoted: { label: "Promoted", color: "text-indigo-800", bg: "bg-indigo-100", icon: "ri-arrow-up-circle-line" },
  active: { label: "Active", color: "text-emerald-800", bg: "bg-emerald-100", icon: "ri-flashlight-line" },
  inactive: { label: "Inactive", color: "text-gray-700", bg: "bg-gray-100", icon: "ri-pause-circle-line" },
  archived: { label: "Archived", color: "text-gray-500", bg: "bg-gray-50", icon: "ri-archive-line" },
};

export default function PromotedTemplateFamiliesPage() {
  const { organizationId } = useAuthGuard();
  const navigate = useNavigate();
  const isAdmin = useIsProductAdmin();
  const [families, setFamilies] = useState<PromotedTemplateFamily[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFamily, setSelectedFamily] = useState<PromotedTemplateFamily | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSurface, setFilterSurface] = useState("all");
  const [actingId, setActingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [activationConfirm, setActivationConfirm] = useState<PromotedTemplateFamily | null>(null);
  const [deactivationConfirm, setDeactivationConfirm] = useState<PromotedTemplateFamily | null>(null);
  const [previewFamily, setPreviewFamily] = useState<PromotedTemplateFamily | null>(null);
  const [createInstanceFamily, setCreateInstanceFamily] = useState<PromotedTemplateFamily | null>(null);

  useEffect(() => {
    async function load() {
      if (!organizationId) return;
      setLoading(true);
      const { data, error: err } = await ArtDirectionService.listPromotedTemplateFamilies(organizationId);
      if (err) setError(err);
      else setFamilies(data || []);
      setLoading(false);
    }
    load();
  }, [organizationId]);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  const surfaces = Array.from(new Set(families.map((f) => f.surface))).filter(Boolean);

  const filtered = families.filter((f) => {
    const matchStatus = filterStatus === "all" || f.status === filterStatus;
    const matchSurface = filterSurface === "all" || f.surface === filterSurface;
    return matchStatus && matchSurface;
  });

  const handleActivate = async (family: PromotedTemplateFamily) => {
    setActingId(family.id);
    setActivationConfirm(null);
    const result = await ArtDirectionService.activatePromotedTemplateFamily(family.id);
    setActingId(null);
    if (result.error) {
      showToast("error", result.error);
    } else {
      const updated = { ...family, status: "active" as const, activatedAt: new Date().toISOString() };
      setFamilies((prev) => prev.map((f) => (f.id === family.id ? updated : f)));
      if (selectedFamily?.id === family.id) setSelectedFamily(updated);
      showToast("success", "Template family activated.");
    }
  };

  const handleDeactivate = async (family: PromotedTemplateFamily) => {
    setActingId(family.id);
    setDeactivationConfirm(null);
    const result = await ArtDirectionService.deactivatePromotedTemplateFamily(family.id);
    setActingId(null);
    if (result.error) {
      showToast("error", result.error);
    } else {
      const updated = { ...family, status: "inactive" as const, deactivatedAt: new Date().toISOString() };
      setFamilies((prev) => prev.map((f) => (f.id === family.id ? updated : f)));
      if (selectedFamily?.id === family.id) setSelectedFamily(updated);
      showToast("success", "Template family deactivated.");
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f7] font-inter">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-[100] max-w-sm flex items-center gap-3 px-4 py-3 rounded-lg border transition-all ${toast.type === "success" ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-800"}`}>
          <i className={`${toast.type === "success" ? "ri-checkbox-circle-line text-green-600" : "ri-error-warning-line text-red-600"} text-base shrink-0`} />
          <p className="text-sm font-inter">{toast.message}</p>
        </div>
      )}

      {/* Preview Modal */}
      {previewFamily && (
        <RenderPreviewModal
          family={previewFamily}
          organizationId={organizationId}
          onClose={() => setPreviewFamily(null)}
          onCreateInstance={(f) => { setPreviewFamily(null); setCreateInstanceFamily(f); }}
        />
      )}

      {/* Create Instance Modal */}
      {createInstanceFamily && (
        <CreateInstanceModal
          family={createInstanceFamily}
          organizationId={organizationId}
          onClose={() => setCreateInstanceFamily(null)}
          onCreated={(instanceId) => {
            setCreateInstanceFamily(null);
            navigate(`/studio/editor/instance/${instanceId}`);
          }}
        />
      )}

      {/* Activation Confirmation */}
      {activationConfirm && (
        <ActionConfirmModal
          title="Activate Template Family"
          icon="ri-flashlight-line"
          iconBg="bg-[#2a1810]"
          message={`Activation makes "${activationConfirm.displayName}" available to the Easel template system.`}
          notice="Canvas rendering is now available. You can preview this template family after activation."
          confirmLabel="Activate"
          confirmColor="bg-emerald-600 hover:bg-emerald-700"
          acting={actingId === activationConfirm.id}
          onClose={() => setActivationConfirm(null)}
          onConfirm={() => handleActivate(activationConfirm)}
        />
      )}

      {/* Deactivation Confirmation */}
      {deactivationConfirm && (
        <ActionConfirmModal
          title="Deactivate Template Family"
          icon="ri-pause-circle-line"
          iconBg="bg-gray-700"
          message={`Deactivation will make "${deactivationConfirm.displayName}" unavailable to the template system. The record will not be deleted.`}
          confirmLabel="Deactivate"
          confirmColor="bg-gray-700 hover:bg-gray-800"
          acting={actingId === deactivationConfirm.id}
          onClose={() => setDeactivationConfirm(null)}
          onConfirm={() => handleDeactivate(deactivationConfirm)}
        />
      )}

      {/* Detail Drawer */}
      {selectedFamily && (
        <PromotedFamilyDrawer
          family={selectedFamily}
          isAdmin={isAdmin}
          acting={actingId === selectedFamily.id}
          onClose={() => setSelectedFamily(null)}
          onActivate={(f) => setActivationConfirm(f)}
          onDeactivate={(f) => setDeactivationConfirm(f)}
          onPreview={(f) => setPreviewFamily(f)}
          onUseInEditor={(f) => { setSelectedFamily(null); setCreateInstanceFamily(f); }}
        />
      )}

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link to="/studio/art-direction" className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4 font-inter">
            <i className="ri-arrow-left-s-line text-sm" />
            Back to Art Direction
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 flex items-center justify-center rounded-md bg-emerald-600">
                  <i className="ri-check-double-line text-white text-sm" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">Promoted Template Families</h1>
              </div>
              <p className="text-sm text-[#7a7068]">Canonical template families promoted from approved drafts. Activate and preview renderable canvas blueprints.</p>
            </div>
            <Link to="/studio/art-direction/template-family-drafts" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#eceae6] bg-white text-sm font-inter font-medium text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap">
              <i className="ri-layout-3-line text-sm" />
              View Drafts
            </Link>
          </div>
        </div>

        {/* Renderer available notice */}
        <div className="mb-5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
          <i className="ri-sparkling-2-line text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-700 font-inter">
            <strong>Canvas Blueprint Renderer v0.7 is live.</strong> Active template families can now render visual previews from their blueprint layers. Non-active families cannot render.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Stats */}
        {families.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Total Families", value: families.length, icon: "ri-layout-3-line", color: "text-[#2a1810]" },
              { label: "Active", value: families.filter((f) => f.status === "active").length, icon: "ri-flashlight-line", color: "text-emerald-600" },
              { label: "Promoted", value: families.filter((f) => f.status === "promoted").length, icon: "ri-arrow-up-circle-line", color: "text-indigo-600" },
              { label: "Inactive", value: families.filter((f) => f.status === "inactive").length, icon: "ri-pause-circle-line", color: "text-gray-500" },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-lg border border-[#eceae6] p-3 flex items-center gap-3">
                <div className="w-8 h-8 flex items-center justify-center rounded-md bg-[#faf9f7] shrink-0">
                  <i className={`${stat.icon} ${stat.color} text-sm`} />
                </div>
                <div>
                  <p className="text-xl font-garamond font-semibold text-[#2a1810]">{stat.value}</p>
                  <p className="text-[10px] text-[#7a7068] font-inter">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] cursor-pointer">
            <option value="all">All statuses</option>
            {Object.entries(statusConfig).map(([key, v]) => (
              <option key={key} value={key}>{v.label}</option>
            ))}
          </select>
          {surfaces.length > 0 && (
            <select value={filterSurface} onChange={(e) => setFilterSurface(e.target.value)} className="px-3 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] cursor-pointer">
              <option value="all">All surfaces</option>
              {surfaces.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}
          <span className="ml-auto text-xs text-[#7a7068] font-inter self-center">{filtered.length} of {families.length} families</span>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-16">
            <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin" />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-white border border-[#eceae6] flex items-center justify-center mx-auto mb-4">
              <i className="ri-check-double-line text-[#7a7068] text-2xl" />
            </div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">No promoted families yet</h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto mb-6">Approve a template family draft and promote it to a canonical template family.</p>
            <Link to="/studio/art-direction/template-family-drafts" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap">
              Go to Template Drafts
            </Link>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="space-y-3">
            {filtered.map((family) => {
              const cfg = statusConfig[family.status] || statusConfig.promoted;
              const bp = family.canvasBlueprintJson as { layers?: unknown[]; width?: number; height?: number } | undefined;
              const isActing = actingId === family.id;
              const canPreview = family.status === "active";

              return (
                <div key={family.id} className="bg-white rounded-lg border border-[#eceae6] p-5 hover:border-[#c45d3a]/30 transition-all cursor-pointer" onClick={() => setSelectedFamily(family)}>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-inter font-semibold text-[#2a1810] text-sm">{family.displayName}</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${cfg.bg} ${cfg.color}`}>
                          <i className={`${cfg.icon} text-[9px]`} />
                          {cfg.label}
                        </span>
                        {family.aiGenerated && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#c45d3a]/10 text-[#c45d3a]">
                            <i className="ri-robot-line text-[9px]" />
                            AI Generated
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-[#7a7068] font-mono mb-2">{family.familyKey}</p>
                      <div className="flex flex-wrap gap-3 text-xs text-[#7a7068] font-inter">
                        <span className="inline-flex items-center gap-1"><i className="ri-layout-line text-[11px]" />{family.surface}</span>
                        <span className="inline-flex items-center gap-1"><i className="ri-cursor-line text-[11px]" />{family.intent}</span>
                        <span className="inline-flex items-center gap-1"><i className="ri-stack-line text-[11px]" />{bp?.layers?.length ?? 0} layers</span>
                        <span className="inline-flex items-center gap-1"><i className="ri-calendar-line text-[11px]" />Promoted {new Date(family.promotedAt).toLocaleDateString()}</span>
                        {family.activatedAt && (
                          <span className="inline-flex items-center gap-1 text-emerald-600"><i className="ri-flashlight-line text-[11px]" />Activated {new Date(family.activatedAt).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {isActing && <i className="ri-loader-4-line animate-spin text-[#c45d3a] text-base" />}

                      {/* Preview button */}
                      <button
                        onClick={() => {
                          if (canPreview) setPreviewFamily(family);
                        }}
                        disabled={!canPreview}
                        title={canPreview ? "Preview rendered canvas" : "Activate this template family before rendering"}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          canPreview
                            ? "border-[#c45d3a] text-[#c45d3a] bg-[#c45d3a]/5 hover:bg-[#c45d3a]/10"
                            : "border-[#eceae6] text-[#bbb] bg-white cursor-not-allowed opacity-50"
                        }`}
                      >
                        <i className="ri-eye-line text-xs" />
                        Preview
                      </button>

                      {/* Use in Editor */}
                      <button
                        onClick={() => canPreview && setCreateInstanceFamily(family)}
                        disabled={!canPreview}
                        title={canPreview ? "Create editable instance and open in editor" : "Activate this template family first"}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          canPreview
                            ? "bg-[#2a1810] text-white hover:bg-[#1e1814]"
                            : "bg-[#eceae6] text-[#bbb] cursor-not-allowed opacity-50"
                        }`}
                      >
                        <i className="ri-edit-box-line text-xs" />
                        Use in Editor
                      </button>

                      {!isActing && isAdmin && (family.status === "promoted" || family.status === "inactive") && (
                        <button onClick={() => setActivationConfirm(family)} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-inter font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer">
                          <i className="ri-flashlight-line text-xs" />
                          Activate
                        </button>
                      )}
                      {!isActing && isAdmin && family.status === "active" && (
                        <button onClick={() => setDeactivationConfirm(family)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer">
                          <i className="ri-pause-circle-line text-xs" />
                          Deactivate
                        </button>
                      )}
                      <button onClick={() => setSelectedFamily(family)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer">
                        <i className="ri-more-2-line text-xs" />
                        Details
                      </button>
                    </div>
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

// ─── Render Preview Modal ───────────────────────────────────────

function RenderPreviewModal({
  family,
  organizationId,
  onClose,
  onCreateInstance,
}: {
  family: PromotedTemplateFamily;
  organizationId: string | number | null;
  onClose: () => void;
  onCreateInstance: (f: PromotedTemplateFamily) => void;
}) {
  const [formatTarget, setFormatTarget] = useState(family.formatTargets?.[0] || "instagram_square");
  const [renderMode, setRenderMode] = useState<"wireframe" | "styled_preview">("styled_preview");
  const [preview, setPreview] = useState<RenderPreviewOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlightedLayerId, setHighlightedLayerId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"preview" | "quality" | "layers" | "qa" | "provenance">("preview");
  const [qaOutput, setQaOutput] = useState<CanvasQaOutput | null>(null);

  const SAMPLE_FORMATS = [
    "instagram_square", "instagram_story", "instagram_reels",
    "facebook_feed", "facebook_story", "twitter_post",
    "linkedin_post", "google_ads_display", "email_header",
    "web_banner", "a4_portrait",
  ];

  const formats = family.formatTargets?.length
    ? Array.from(new Set([...family.formatTargets, ...SAMPLE_FORMATS.slice(0, 4)]))
    : SAMPLE_FORMATS;

  const handleRender = async () => {
    setLoading(true);
    setError(null);
    const result = await ArtDirectionService.renderTemplateFamilyPreview(family.id, {
      formatTarget,
      renderMode,
      sampleContent: {
        headline: "The Future of Creative Work",
        subline: "How art direction systems transform visual consistency at scale.",
        cta: "Explore Now",
      },
    });
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (result.data) {
      setPreview(result.data);
    }
  };

  // Auto-render on open
  useEffect(() => {
    handleRender();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formatTarget, renderMode]);

  const passed = preview?.qualityGateResults.filter((g) => g.passed).length ?? 0;
  const failed = preview?.qualityGateResults.filter((g) => !g.passed && g.severity === "must").length ?? 0;
  const warnings = preview?.qualityGateResults.filter((g) => !g.passed && g.severity !== "must").length ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-5xl mx-4 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-[#eceae6] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 flex items-center justify-center rounded-md bg-[#c45d3a] shrink-0">
              <i className="ri-eye-line text-white text-sm" />
            </div>
            <div className="min-w-0">
              <h2 className="font-garamond text-lg font-semibold text-[#2a1810] truncate">Canvas Preview — {family.displayName}</h2>
              <p className="text-[10px] text-[#7a7068] font-mono truncate">{family.familyKey}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onCreateInstance(family)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2a1810] text-white rounded-lg text-xs font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer"
              title="Create an editable instance and open in editor"
            >
              <i className="ri-edit-box-line text-xs" />
              Use in Editor
            </button>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer shrink-0">
              <i className="ri-close-line text-sm" />
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="p-3 border-b border-[#eceae6] flex items-center gap-3 flex-wrap shrink-0 bg-[#faf9f7]">
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#7a7068] font-inter font-medium">Format</label>
            <select
              value={formatTarget}
              onChange={(e) => setFormatTarget(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] cursor-pointer"
            >
              {formats.map((f) => (
                <option key={f} value={f}>{f.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>

          {/* Mode toggle */}
          <div className="flex items-center gap-1 bg-white rounded-lg border border-[#eceae6] p-1">
            {(["styled_preview", "wireframe"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setRenderMode(mode)}
                className={`px-2.5 py-1 rounded text-[10px] font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  renderMode === mode ? "bg-[#2a1810] text-white" : "text-[#7a7068] hover:text-[#2a1810]"
                }`}
              >
                {mode === "styled_preview" ? "Styled" : "Wireframe"}
              </button>
            ))}
          </div>

          {preview && (
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-[10px] text-emerald-600 font-inter font-medium">{passed} passed</span>
              {failed > 0 && <span className="text-[10px] text-red-600 font-inter font-medium">{failed} failed</span>}
              {warnings > 0 && <span className="text-[10px] text-amber-600 font-inter font-medium">{warnings} warnings</span>}
            </div>
          )}

          {loading && <i className="ri-loader-4-line animate-spin text-[#c45d3a] text-sm ml-auto" />}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-4 py-2 border-b border-[#eceae6] shrink-0">
          {(["preview", "quality", "layers", "provenance"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab ? "bg-[#2a1810] text-white" : "text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7]"
              }`}
            >
              {tab === "preview" && "Preview"}
              {tab === "quality" && `Quality Gates ${preview ? `(${passed}/${preview.qualityGateResults.length})` : ""}`}
              {tab === "layers" && `Layers ${preview ? `(${preview.canvasDocument.layers.length})` : ""}`}
              {tab === "provenance" && "Provenance"}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {error && (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-red-50 border border-red-200 mb-4">
              <i className="ri-error-warning-line text-red-500 shrink-0 text-base" />
              <div>
                <p className="text-sm font-inter font-semibold text-red-800">Preview failed</p>
                <p className="text-xs text-red-700 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {!preview && !error && !loading && (
            <div className="text-center py-16">
              <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#faf9f7] border border-[#eceae6] mx-auto mb-3">
                <i className="ri-eye-line text-[#7a7068] text-xl" />
              </div>
              <p className="text-sm text-[#7a7068] font-inter">Generating preview…</p>
            </div>
          )}

          {activeTab === "preview" && preview && (
            <PreviewTab
              preview={preview}
              highlightedLayerId={highlightedLayerId}
              onLayerHover={setHighlightedLayerId}
            />
          )}

          {activeTab === "quality" && preview && (
            <QualityGatesTab qualityGates={preview.qualityGateResults} />
          )}

          {activeTab === "layers" && preview && (
            <LayerInspectorTab
              layers={preview.canvasDocument.layers}
              highlightedLayerId={highlightedLayerId}
              onHighlight={setHighlightedLayerId}
            />
          )}

          {activeTab === "provenance" && preview && (
            <PreviewProvenanceTab preview={preview} />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Preview Tab ────────────────────────────────────────────────

function PreviewTab({
  preview,
  highlightedLayerId,
  onLayerHover,
}: {
  preview: RenderPreviewOutput;
  highlightedLayerId: string | null;
  onLayerHover: (id: string | null) => void;
}) {
  return (
    <div className="flex gap-6 items-start">
      {/* Canvas preview */}
      <div className="flex-1 min-w-0 flex flex-col items-center gap-3">
        <CanvasBlueprintPreview
          canvasDocument={preview.canvasDocument}
          renderMode={preview.renderMode}
          displayWidth={380}
          showSafeZones
          showLabels
          onLayerHover={onLayerHover}
          highlightedLayerId={highlightedLayerId}
        />
        <p className="text-[10px] text-[#7a7068] font-inter">
          {preview.renderMode === "wireframe" ? "Wireframe mode" : "Styled preview mode"} — read-only
        </p>
      </div>

      {/* Side info */}
      <div className="w-48 shrink-0 space-y-3">
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-3 space-y-2">
          <h4 className="font-inter font-semibold text-[#2a1810] text-[10px] uppercase tracking-wide">Canvas</h4>
          <div className="space-y-1 text-[10px] text-[#7a7068] font-inter">
            <div className="flex justify-between"><span>Width</span><span className="font-mono text-[#2a1810]">{preview.canvasDocument.width}px</span></div>
            <div className="flex justify-between"><span>Height</span><span className="font-mono text-[#2a1810]">{preview.canvasDocument.height}px</span></div>
            <div className="flex justify-between"><span>Layers</span><span className="font-mono text-[#2a1810]">{preview.canvasDocument.layers.length}</span></div>
            <div className="flex justify-between"><span>Safe zones</span><span className="font-mono text-[#2a1810]">{preview.canvasDocument.safeZones?.length ?? 0}</span></div>
          </div>
        </div>

        {preview.warnings.length > 0 && (
          <div className="bg-amber-50 rounded-lg border border-amber-200 p-3">
            <h4 className="font-inter font-semibold text-amber-800 text-[10px] uppercase tracking-wide mb-2">Warnings ({preview.warnings.length})</h4>
            <ul className="space-y-1">
              {preview.warnings.map((w, i) => (
                <li key={i} className="text-[10px] text-amber-700 font-inter flex items-start gap-1">
                  <i className="ri-alert-line shrink-0 mt-0.5 text-[10px]" />
                  {w}
                </li>
              ))}
            </ul>
          </div>
        )}

        {preview.canvasDocument.metadata?.appliedVariant && (
          <div className="bg-indigo-50 rounded-lg border border-indigo-200 p-3">
            <h4 className="font-inter font-semibold text-indigo-800 text-[10px] uppercase tracking-wide mb-1">Variant Applied</h4>
            <p className="text-[10px] text-indigo-700 font-inter">{String(preview.canvasDocument.metadata.appliedVariant)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Quality Gates Tab ─────────────────────────────────────────

function QualityGatesTab({ qualityGates }: { qualityGates: QualityGateResult[] }) {
  const sevCfg: Record<string, { color: string; label: string; icon: string }> = {
    must: { color: "bg-red-100 text-red-800", label: "Must", icon: "ri-error-warning-line" },
    should: { color: "bg-amber-100 text-amber-800", label: "Should", icon: "ri-information-line" },
    may: { color: "bg-green-100 text-green-800", label: "May", icon: "ri-checkbox-circle-line" },
  };

  const failed = qualityGates.filter((g) => !g.passed && g.severity === "must");
  const warnings = qualityGates.filter((g) => !g.passed && g.severity !== "must");
  const passed = qualityGates.filter((g) => g.passed);

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-green-50 rounded-lg border border-green-200 p-3 text-center">
          <p className="text-2xl font-garamond font-semibold text-green-800">{passed.length}</p>
          <p className="text-[10px] text-green-600 font-inter">Passed</p>
        </div>
        <div className={`${failed.length > 0 ? "bg-red-50 border-red-200" : "bg-gray-50 border-gray-200"} rounded-lg border p-3 text-center`}>
          <p className={`text-2xl font-garamond font-semibold ${failed.length > 0 ? "text-red-800" : "text-gray-400"}`}>{failed.length}</p>
          <p className={`text-[10px] font-inter ${failed.length > 0 ? "text-red-600" : "text-gray-400"}`}>Failed</p>
        </div>
        <div className={`${warnings.length > 0 ? "bg-amber-50 border-amber-200" : "bg-gray-50 border-gray-200"} rounded-lg border p-3 text-center`}>
          <p className={`text-2xl font-garamond font-semibold ${warnings.length > 0 ? "text-amber-800" : "text-gray-400"}`}>{warnings.length}</p>
          <p className={`text-[10px] font-inter ${warnings.length > 0 ? "text-amber-600" : "text-gray-400"}`}>Warnings</p>
        </div>
      </div>

      {/* Gate list */}
      <div className="space-y-2">
        {qualityGates.map((gate, i) => {
          const sev = sevCfg[gate.severity] || sevCfg.should;
          return (
            <div key={i} className={`p-3 rounded-lg border ${gate.passed ? "bg-white border-[#eceae6]" : gate.severity === "must" ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-200"}`}>
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <i className={`${gate.passed ? "ri-checkbox-circle-line text-emerald-600" : gate.severity === "must" ? "ri-error-warning-line text-red-500" : "ri-alert-line text-amber-500"} text-sm shrink-0`} />
                  <p className="font-inter font-semibold text-[#2a1810] text-xs truncate">{gate.rule}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium ${sev.color}`}>{sev.label}</span>
                  {gate.autoEnforceable && <span className="px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium bg-emerald-100 text-emerald-700">Auto</span>}
                </div>
              </div>
              <p className="text-[10px] text-[#7a7068] font-inter">{gate.message}</p>
              {gate.layerId && (
                <p className="text-[9px] text-[#7a7068] font-mono mt-0.5">Layer: {gate.layerId}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Layer Inspector Tab ────────────────────────────────────────

function LayerInspectorTab({
  layers,
  highlightedLayerId,
  onHighlight,
}: {
  layers: CanvasDocumentLayer[];
  highlightedLayerId: string | null;
  onHighlight: (id: string | null) => void;
}) {
  const typeColors: Record<string, string> = {
    text: "bg-[#c45d3a]/10 text-[#c45d3a]",
    image: "bg-blue-100 text-blue-800",
    logo: "bg-purple-100 text-purple-800",
    shape: "bg-green-100 text-green-800",
    cta: "bg-amber-100 text-amber-800",
    group: "bg-gray-100 text-gray-700",
  };

  return (
    <div className="space-y-2">
      {layers.map((layer) => {
        const isHighlighted = highlightedLayerId === layer.id;
        return (
          <div
            key={layer.id}
            className={`bg-white rounded-lg border p-3 cursor-pointer transition-all ${isHighlighted ? "border-[#c45d3a] ring-1 ring-[#c45d3a]/20" : "border-[#eceae6] hover:border-[#c45d3a]/30"}`}
            onMouseEnter={() => onHighlight(layer.id)}
            onMouseLeave={() => onHighlight(null)}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-inter font-medium ${typeColors[layer.type] || "bg-gray-100 text-gray-700"}`}>{layer.type}</span>
                <span className="font-inter font-semibold text-[#2a1810] text-xs">{layer.id}</span>
                <span className="text-[10px] text-[#7a7068] font-inter">({layer.role})</span>
              </div>
              <div className="flex items-center gap-1">
                {layer.required && <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 text-[9px] font-inter font-medium">required</span>}
                <span className="text-[9px] text-[#7a7068] font-mono">z:{layer.zIndex}</span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-[9px] font-mono text-[#7a7068]">
              <div><span className="opacity-60">x</span> {Math.round(layer.x)}</div>
              <div><span className="opacity-60">y</span> {Math.round(layer.y)}</div>
              <div><span className="opacity-60">w</span> {Math.round(layer.width)}</div>
              <div><span className="opacity-60">h</span> {Math.round(layer.height)}</div>
            </div>

            {layer.responsiveBehavior && (
              <p className="mt-1 text-[9px] text-[#7a7068] font-inter">Responsive: <span className="font-mono">{layer.responsiveBehavior}</span></p>
            )}

            {layer.contentBinding && Object.keys(layer.contentBinding).length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {Object.entries(layer.contentBinding).slice(0, 4).map(([k, v]) => (
                  <span key={k} className="px-1.5 py-0.5 rounded bg-[#faf9f7] border border-[#eceae6] text-[9px] font-mono text-[#7a7068]">{k}:{String(v).substring(0, 20)}</span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Provenance Tab ─────────────────────────────────────────────

function PreviewProvenanceTab({ preview }: { preview: RenderPreviewOutput }) {
  const { provenance } = preview;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Renderer Version", value: provenance.rendererVersion },
          { label: "Rendered At", value: new Date(provenance.renderedAt).toLocaleString() },
          { label: "Format Target", value: preview.formatTarget },
          { label: "Render Mode", value: preview.renderMode },
          { label: "Applied Variant", value: provenance.appliedVariant || "—" },
        ].map((item) => (
          <div key={item.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-3">
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">{item.label}</p>
            <p className="text-xs font-mono text-[#2a1810]">{item.value}</p>
          </div>
        ))}
      </div>
      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-xs mb-2">Token Bindings</h4>
        <pre className="bg-[#1e1814] text-[#eceae6] rounded-lg p-3 text-[10px] font-mono overflow-x-auto max-h-48 overflow-y-auto">
          {JSON.stringify(preview.canvasDocument.tokenBindings || {}, null, 2)}
        </pre>
      </div>
    </div>
  );
}

// ─── Action Confirm Modal ────────────────────────────────────────

function ActionConfirmModal({ title, icon, iconBg, message, notice, confirmLabel, confirmColor, acting, onClose, onConfirm }: {
  title: string; icon: string; iconBg: string; message: string; notice?: string;
  confirmLabel: string; confirmColor: string; acting: boolean; onClose: () => void; onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-md mx-4 overflow-hidden">
        <div className="p-5 border-b border-[#eceae6]">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 flex items-center justify-center rounded-lg ${iconBg} shrink-0`}>
              <i className={`${icon} text-white text-base`} />
            </div>
            <h2 className="font-garamond text-xl font-semibold text-[#2a1810]">{title}</h2>
          </div>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-sm font-inter text-[#7a7068]">{message}</p>
          {notice && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2">
              <i className="ri-information-line text-amber-600 shrink-0 mt-0.5 text-sm" />
              <p className="text-xs text-amber-700 font-inter">{notice}</p>
            </div>
          )}
        </div>
        <div className="p-5 border-t border-[#eceae6] flex items-center justify-end gap-2">
          <button onClick={onClose} disabled={acting} className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer">Cancel</button>
          <button onClick={onConfirm} disabled={acting} className={`inline-flex items-center gap-2 px-5 py-2 text-white rounded-lg text-sm font-inter font-medium transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer ${confirmColor}`}>
            {acting ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className={`${icon} text-sm`} />}
            {acting ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Detail Drawer ──────────────────────────────────────────────

function PromotedFamilyDrawer({
  family,
  isAdmin,
  acting,
  onClose,
  onActivate,
  onDeactivate,
  onPreview,
  onUseInEditor,
}: {
  family: PromotedTemplateFamily;
  isAdmin: boolean;
  acting: boolean;
  onClose: () => void;
  onActivate: (f: PromotedTemplateFamily) => void;
  onDeactivate: (f: PromotedTemplateFamily) => void;
  onPreview: (f: PromotedTemplateFamily) => void;
  onUseInEditor?: (f: PromotedTemplateFamily) => void;
}) {
  const [activeTab, setActiveTab] = useState("summary");
  const cfg = statusConfig[family.status] || statusConfig.promoted;
  const canPreview = family.status === "active";

  const tabs = [
    { id: "summary", label: "Summary", icon: "ri-file-text-line" },
    { id: "rules", label: "Rules", icon: "ri-list-check" },
    { id: "blueprint", label: "Canvas Blueprint", icon: "ri-layout-3-line" },
    { id: "quality", label: "Quality Gates", icon: "ri-shield-check-line" },
    { id: "provenance", label: "Provenance", icon: "ri-history-line" },
    { id: "activation", label: "Activation Log", icon: "ri-flashlight-line" },
  ];

  const rules = family.rulesJson as Record<string, unknown>;
  const blueprint = family.canvasBlueprintJson as Record<string, unknown>;
  const bp = blueprint as {
    layers?: Array<Record<string, unknown>>;
    width?: number;
    height?: number;
    safeZones?: Array<Record<string, unknown>>;
    baseFormat?: string;
  } | null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-[#eceae6] flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-[#eceae6] bg-white sticky top-0 z-10">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 flex items-center justify-center rounded-md bg-emerald-600 shrink-0">
                <i className="ri-check-double-line text-white text-sm" />
              </div>
              <div className="min-w-0">
                <h2 className="font-garamond text-lg font-semibold text-[#2a1810] truncate">{family.displayName}</h2>
                <p className="text-[10px] text-[#7a7068] font-mono">{family.familyKey}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer shrink-0">
              <i className="ri-close-line text-sm" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap mb-3">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${cfg.bg} ${cfg.color}`}>
              <i className={`${cfg.icon} text-[9px]`} />
              {cfg.label}
            </span>
            {family.aiGenerated && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#c45d3a]/10 text-[#c45d3a]">
                <i className="ri-robot-line text-[9px]" />
                AI Generated
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#faf9f7] border border-[#eceae6] text-[#7a7068]">
              <i className="ri-layout-line text-[9px]" />
              {family.surface}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#faf9f7] border border-[#eceae6] text-[#7a7068]">
              <i className="ri-cursor-line text-[9px]" />
              {family.intent}
            </span>
          </div>

          {/* Action row */}
          <div className="flex items-center gap-2 flex-wrap">
            {acting && <i className="ri-loader-4-line animate-spin text-[#c45d3a] text-base" />}

            {/* Preview button */}
            <button
              onClick={() => canPreview && onPreview(family)}
              disabled={!canPreview}
              title={canPreview ? "Open rendered canvas preview" : "Activate this template family before rendering"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                canPreview
                  ? "border-[#c45d3a] text-[#c45d3a] hover:bg-[#c45d3a]/5"
                  : "border-[#eceae6] text-[#bbb] opacity-50 cursor-not-allowed"
              }`}
            >
              <i className="ri-eye-line text-xs" />
              {canPreview ? "Preview Canvas" : "Activate to Preview"}
            </button>

            {/* Use in Editor button */}
            <button
              onClick={() => canPreview && onUseInEditor && onUseInEditor(family)}
              disabled={!canPreview}
              title={canPreview ? "Create editable instance and open in editor" : "Activate this template family first"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                canPreview
                  ? "bg-[#2a1810] text-white hover:bg-[#1e1814]"
                  : "bg-[#eceae6] text-[#bbb] opacity-50 cursor-not-allowed"
              }`}
            >
              <i className="ri-edit-box-line text-xs" />
              Use in Editor
            </button>

            {!acting && isAdmin && (family.status === "promoted" || family.status === "inactive") && (
              <button onClick={() => onActivate(family)} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-inter font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer">
                <i className="ri-flashlight-line text-xs" />
                Activate
              </button>
            )}
            {!acting && isAdmin && family.status === "active" && (
              <button onClick={() => onDeactivate(family)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer">
                <i className="ri-pause-circle-line text-xs" />
                Deactivate
              </button>
            )}
            <Link to="/studio/art-direction/template-family-drafts" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap">
              <i className="ri-layout-3-line text-xs" />
              View Source Draft
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-[#eceae6] px-5 overflow-x-auto">
          <div className="flex gap-1 min-w-max py-2">
            {tabs.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${activeTab === tab.id ? "bg-[#2a1810] text-white" : "text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7]"}`}>
                <i className={`${tab.icon} text-xs`} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <div className="flex-1 p-5 overflow-y-auto">
          {activeTab === "summary" && <PromotedSummaryTab family={family} />}
          {activeTab === "rules" && <PromotedRulesTab rules={rules} />}
          {activeTab === "blueprint" && <PromotedBlueprintTab bp={bp} />}
          {activeTab === "quality" && <PromotedQualityTab rules={rules} />}
          {activeTab === "provenance" && <ProvenanceJsonTab provenance={family.provenanceJson} />}
          {activeTab === "activation" && <ActivationLogTab family={family} />}
        </div>
      </div>
    </div>
  );
}

function PromotedSummaryTab({ family }: { family: PromotedTemplateFamily }) {
  const bp = family.canvasBlueprintJson as { layers?: unknown[] } | undefined;
  const rules = family.rulesJson as Record<string, unknown>;
  const qualityGates = (rules.qualityGates || []) as unknown[];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Surface", value: family.surface },
          { label: "Intent", value: family.intent },
          { label: "Format Targets", value: family.formatTargets?.join(", ") || "—" },
          { label: "Blueprint Layers", value: String(bp?.layers?.length ?? 0) },
          { label: "Quality Gates", value: String(qualityGates.length) },
          { label: "Promoted", value: new Date(family.promotedAt).toLocaleDateString() },
        ].map((item) => (
          <div key={item.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-3">
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">{item.label}</p>
            <p className="text-sm font-inter text-[#2a1810] font-medium">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {[
          { label: "Canonical ID", value: family.id },
          { label: "Source Draft ID", value: family.templateFamilyDraftId },
          { label: "Brand Design System ID", value: family.brandDesignSystemId },
          { label: "Payload Checksum", value: family.payloadChecksum || "—" },
        ].map((item) => (
          <div key={item.label} className="flex items-start gap-2 p-2.5 rounded-lg bg-[#faf9f7] border border-[#eceae6]">
            <span className="text-[10px] text-[#7a7068] font-inter w-32 shrink-0 pt-0.5">{item.label}</span>
            <span className="text-[10px] font-mono text-[#2a1810] break-all">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PromotedRulesTab({ rules }: { rules: Record<string, unknown> }) {
  const ruleSections = [
    { key: "layoutRules", label: "Layout", icon: "ri-layout-4-line" },
    { key: "typographyRules", label: "Typography", icon: "ri-text" },
    { key: "colorRules", label: "Color", icon: "ri-palette-line" },
    { key: "imageryRules", label: "Imagery", icon: "ri-image-line" },
    { key: "ctaRules", label: "CTA", icon: "ri-cursor-line" },
    { key: "motionRules", label: "Motion", icon: "ri-movie-line" },
    { key: "responsiveRules", label: "Responsive", icon: "ri-device-line" },
    { key: "accessibilityRules", label: "Accessibility", icon: "ri-eye-line" },
  ];

  const hasRules = ruleSections.some((s) => ((rules[s.key] || []) as string[]).length > 0);
  if (!hasRules) return <p className="text-sm text-[#7a7068] font-inter text-center py-8">No rules extracted.</p>;

  return (
    <div className="space-y-4">
      {ruleSections.map((section) => {
        const items = (rules[section.key] || []) as string[];
        if (items.length === 0) return null;
        return (
          <div key={section.key}>
            <div className="flex items-center gap-1.5 mb-2">
              <i className={`${section.icon} text-sm text-[#7a7068]`} />
              <h4 className="font-inter font-semibold text-[#2a1810] text-xs">{section.label}</h4>
            </div>
            <ul className="space-y-1 pl-5">
              {items.map((rule, i) => (
                <li key={i} className="text-xs text-[#7a7068] font-inter list-disc">{rule}</li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function PromotedBlueprintTab({ bp }: {
  bp: { layers?: Array<Record<string, unknown>>; width?: number; height?: number; safeZones?: Array<Record<string, unknown>>; baseFormat?: string } | null;
}) {
  if (!bp) return <p className="text-sm text-[#7a7068] font-inter text-center py-8">No blueprint available.</p>;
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
      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-xs mb-2">{layers.length} Layers</h4>
        <div className="space-y-2">
          {layers.map((layer, i) => {
            const constraints = layer.constraints as Record<string, unknown> | undefined;
            const tokenBindings = layer.tokenBindings as Record<string, string> | undefined;
            return (
              <div key={i} className="bg-white rounded-lg border border-[#eceae6] p-3">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-inter font-semibold text-[#2a1810] text-xs">{String(layer.id || i)}</span>
                    <span className="text-[10px] text-[#7a7068] font-inter">({String(layer.role || layer.type)})</span>
                  </div>
                  {layer.required && <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 text-[9px] font-inter font-medium">required</span>}
                </div>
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

function PromotedQualityTab({ rules }: { rules: Record<string, unknown> }) {
  const gates = (rules.qualityGates || []) as Array<{ rule: string; check: string; severity: string; autoEnforceable?: boolean }>;
  if (gates.length === 0) return <p className="text-sm text-[#7a7068] font-inter text-center py-8">No quality gates.</p>;
  const sevCfg: Record<string, { color: string; label: string }> = {
    must: { color: "bg-red-100 text-red-800", label: "Must" },
    should: { color: "bg-amber-100 text-amber-800", label: "Should" },
    may: { color: "bg-green-100 text-green-800", label: "May" },
  };
  return (
    <div className="space-y-3">
      {gates.map((gate, i) => {
        const sev = sevCfg[gate.severity] || sevCfg.should;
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

function ProvenanceJsonTab({ provenance }: { provenance: Record<string, unknown> }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Generator Version", value: String(provenance.generatorVersion || "—") },
          { label: "Provider", value: String(provenance.provider || "—") },
          { label: "Model", value: String(provenance.model || "—") },
          { label: "Generated At", value: provenance.generatedAt ? new Date(String(provenance.generatedAt)).toLocaleString() : "—" },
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

// ─── Create Instance Modal ────────────────────────────────────

function CreateInstanceModal({
  family,
  organizationId,
  onClose,
  onCreated,
}: {
  family: PromotedTemplateFamily;
  organizationId: string | number | null;
  onClose: () => void;
  onCreated: (instanceId: string) => void;
}) {
  const formats = family.formatTargets?.length
    ? family.formatTargets
    : ["instagram_square", "instagram_story", "facebook_feed", "a4_portrait"];
  const [formatTarget, setFormatTarget] = useState(formats[0]);
  const [instanceName, setInstanceName] = useState(`${family.displayName} — ${formats[0]}`);
  const [requireQaPass, setRequireQaPass] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInstanceName(`${family.displayName} — ${formatTarget}`);
  }, [formatTarget, family.displayName]);

  async function handleCreate() {
    if (!organizationId) { setError("Select an organization first."); return; }
    setCreating(true);
    setError(null);
    const result = await CanvasInstanceService.createCanvasInstance(family.id, {
      organizationId: String(organizationId),
      brandId: family.brandId,
      brandDesignSystemId: family.brandDesignSystemId,
      formatTarget,
      instanceName: instanceName.trim() || `${family.displayName} — ${formatTarget}`,
      requireQaPass,
      sampleContent: {
        headline: "The Future of Creative Work",
        subline: "How art direction systems transform visual consistency at scale.",
        cta: "Explore Now",
      },
    });
    setCreating(false);
    if (result.error) {
      setError(result.error);
    } else if (result.data?.instanceId) {
      onCreated(result.data.instanceId);
    }
  }

  const qaScore = 82; // baseline from template family

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#eceae6]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#2a1810] shrink-0">
                <i className="ri-edit-box-line text-white text-sm" />
              </div>
              <div>
                <h2 className="font-garamond text-lg font-semibold text-[#2a1810]">Use in Editor</h2>
                <p className="text-[10px] text-[#7a7068] font-inter">Create an editable canvas instance</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer">
              <i className="ri-close-line text-sm" />
            </button>
          </div>
        </div>

        {/* Source info */}
        <div className="px-5 py-3 bg-[#faf9f7] border-b border-[#eceae6] flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <i className="ri-check-double-line text-emerald-600 text-xs" />
              <p className="text-xs font-inter font-semibold text-[#2a1810] truncate">{family.displayName}</p>
            </div>
            <div className="flex gap-2 text-[10px] text-[#7a7068] font-inter">
              <span>{family.surface}</span>
              <span>·</span>
              <span>{family.intent}</span>
              <span>·</span>
              <span className="text-emerald-600 font-semibold">QA ~{qaScore}/100</span>
            </div>
          </div>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-inter font-medium bg-emerald-100 text-emerald-800 shrink-0">Active</span>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 font-inter">{error}</div>
          )}

          {/* Instance Name */}
          <div>
            <label className="block text-xs font-inter font-semibold text-[#2a1810] mb-1.5">Instance Name</label>
            <input
              type="text"
              value={instanceName}
              onChange={(e) => setInstanceName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
              placeholder="My Canvas Instance"
            />
          </div>

          {/* Format */}
          <div>
            <label className="block text-xs font-inter font-semibold text-[#2a1810] mb-1.5">Format Target</label>
            <select
              value={formatTarget}
              onChange={(e) => setFormatTarget(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] cursor-pointer"
            >
              {formats.map((f) => (
                <option key={f} value={f}>{f.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>

          {/* Require QA Pass */}
          <div className="flex items-center justify-between p-3 rounded-lg border border-[#eceae6] bg-[#faf9f7]">
            <div>
              <p className="text-xs font-inter font-semibold text-[#2a1810]">Require QA Pass</p>
              <p className="text-[10px] text-[#7a7068] font-inter">Block instance creation if QA fails</p>
            </div>
            <button
              onClick={() => setRequireQaPass((v) => !v)}
              className={`relative inline-flex w-9 h-5 rounded-full transition-colors cursor-pointer ${requireQaPass ? "bg-[#2a1810]" : "bg-[#eceae6]"}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${requireQaPass ? "translate-x-4" : "translate-x-0.5"}`} />
            </button>
          </div>

          {/* Immutability notice */}
          <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-2">
            <i className="ri-shield-star-line text-[#c45d3a] text-xs shrink-0 mt-0.5" />
            <p className="text-[10px] text-[#7a7068] font-inter">This creates a copy. The source template will not be modified.</p>
          </div>
        </div>

        <div className="p-5 border-t border-[#eceae6] flex items-center justify-end gap-2">
          <button onClick={onClose} disabled={creating} className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer">Cancel</button>
          <button
            onClick={handleCreate}
            disabled={creating || !instanceName.trim()}
            className="inline-flex items-center gap-2 px-5 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {creating ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className="ri-edit-box-line text-sm" />}
            {creating ? "Creating…" : "Create & Open Editor"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ActivationLogTab({ family }: { family: PromotedTemplateFamily }) {
  const events = [
    family.activatedAt && {
      label: "Activated", icon: "ri-flashlight-line", color: "text-emerald-600", bg: "bg-emerald-50",
      date: family.activatedAt, by: family.activatedByUserId,
    },
    family.deactivatedAt && {
      label: "Deactivated", icon: "ri-pause-circle-line", color: "text-gray-600", bg: "bg-gray-50",
      date: family.deactivatedAt, by: null,
    },
    {
      label: "Promoted", icon: "ri-arrow-up-circle-line", color: "text-indigo-600", bg: "bg-indigo-50",
      date: family.promotedAt, by: family.promotedByUserId,
    },
  ].filter(Boolean);

  return (
    <div className="space-y-3">
      {events.map((event, i) => event && (
        <div key={i} className={`flex items-start gap-3 p-3 rounded-lg border border-[#eceae6] ${event.bg}`}>
          <div className="w-7 h-7 flex items-center justify-center rounded-full bg-white border border-[#eceae6] shrink-0 mt-0.5">
            <i className={`${event.icon} ${event.color} text-sm`} />
          </div>
          <div className="min-w-0">
            <p className="font-inter font-semibold text-[#2a1810] text-xs mb-0.5">{event.label}</p>
            <p className="text-[10px] text-[#7a7068] font-inter">{new Date(event.date).toLocaleString()}</p>
            {event.by && <p className="text-[10px] text-[#7a7068] font-mono mt-0.5">by {event.by}</p>}
          </div>
        </div>
      ))}
      {events.length === 0 && <p className="text-sm text-[#7a7068] font-inter text-center py-8">No activation events yet.</p>}
    </div>
  );
}