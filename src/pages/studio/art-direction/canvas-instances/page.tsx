import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { CanvasInstanceService } from "@/lib/easel-api";
import type { CanvasTemplateInstance } from "@/lib/easel-api/canvasInstances";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  draft: { label: "Draft", color: "text-gray-700", bg: "bg-gray-100", icon: "ri-draft-line" },
  in_review: { label: "In Review", color: "text-amber-800", bg: "bg-amber-100", icon: "ri-eye-line" },
  approved: { label: "Approved", color: "text-emerald-800", bg: "bg-emerald-100", icon: "ri-checkbox-circle-line" },
  archived: { label: "Archived", color: "text-gray-500", bg: "bg-gray-50", icon: "ri-archive-line" },
};

export default function CanvasInstancesPage() {
  const { organizationId } = useAuthGuard();
  const navigate = useNavigate();
  const [instances, setInstances] = useState<CanvasTemplateInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [archiveConfirmId, setArchiveConfirmId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!organizationId) return;
      setLoading(true);
      const { data, error: err } = await CanvasInstanceService.listCanvasInstances(String(organizationId));
      if (err) setError(err);
      else setInstances(data || []);
      setLoading(false);
    }
    load();
  }, [organizationId]);

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  }

  const filtered = instances.filter((i) =>
    filterStatus === "all" ? i.status !== "archived" : i.status === filterStatus
  );

  async function handleDuplicate(instance: CanvasTemplateInstance) {
    setActingId(instance.id);
    const result = await CanvasInstanceService.duplicateCanvasInstance(instance.id);
    setActingId(null);
    if (result.error) {
      showToast("error", result.error);
    } else {
      showToast("success", "Instance duplicated.");
      if (result.data?.instanceId) {
        const { data } = await CanvasInstanceService.listCanvasInstances(String(organizationId));
        if (data) setInstances(data);
      }
    }
  }

  async function handleArchive(id: string) {
    setActingId(id);
    setArchiveConfirmId(null);
    const result = await CanvasInstanceService.archiveCanvasInstance(id);
    setActingId(null);
    if (result.error) {
      showToast("error", result.error);
    } else {
      setInstances((prev) => prev.map((i) => (i.id === id ? { ...i, status: "archived" as const } : i)));
      showToast("success", "Instance archived.");
    }
  }

  const total = instances.filter((i) => i.status !== "archived").length;
  const draftCount = instances.filter((i) => i.status === "draft").length;
  const approvedCount = instances.filter((i) => i.status === "approved").length;
  const archivedCount = instances.filter((i) => i.status === "archived").length;

  return (
    <div className="min-h-screen bg-[#faf9f7] font-inter">
      {toast && (
        <div className={`fixed top-4 right-4 z-[100] max-w-sm flex items-center gap-3 px-4 py-3 rounded-lg border transition-all ${toast.type === "success" ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-800"}`}>
          <i className={`${toast.type === "success" ? "ri-checkbox-circle-line text-green-600" : "ri-error-warning-line text-red-600"} text-base shrink-0`} />
          <p className="text-sm font-inter">{toast.message}</p>
        </div>
      )}

      {archiveConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setArchiveConfirmId(null)} />
          <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-sm mx-4 overflow-hidden">
            <div className="p-5 border-b border-[#eceae6]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-gray-700 shrink-0">
                  <i className="ri-archive-line text-white text-base" />
                </div>
                <h2 className="font-garamond text-xl font-semibold text-[#2a1810]">Archive Instance</h2>
              </div>
            </div>
            <div className="p-5">
              <p className="text-sm font-inter text-[#7a7068]">This instance will be archived and no longer editable. The source template family will not be affected.</p>
            </div>
            <div className="p-5 border-t border-[#eceae6] flex items-center justify-end gap-2">
              <button onClick={() => setArchiveConfirmId(null)} className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer">Cancel</button>
              <button onClick={() => handleArchive(archiveConfirmId)} disabled={actingId === archiveConfirmId} className="inline-flex items-center gap-2 px-5 py-2 text-white bg-gray-700 hover:bg-gray-800 rounded-lg text-sm font-inter font-medium transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer">
                {actingId === archiveConfirmId ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className="ri-archive-line text-sm" />}
                Archive
              </button>
            </div>
          </div>
        </div>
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
                <div className="w-8 h-8 flex items-center justify-center rounded-md bg-[#c45d3a]">
                  <i className="ri-edit-box-line text-white text-sm" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">Canvas Instances</h1>
              </div>
              <p className="text-sm text-[#7a7068]">Editable canvas instances created from active promoted template families. Each instance is an independent copy — the source template is never modified.</p>
            </div>
            <Link to="/studio/art-direction/promoted-template-families" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#eceae6] bg-white text-sm font-inter font-medium text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap">
              <i className="ri-add-line text-sm" />
              Create Instance
            </Link>
          </div>
        </div>

        {/* Immutability notice */}
        <div className="mb-5 p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-2.5">
          <i className="ri-shield-star-line text-[#c45d3a] shrink-0 mt-0.5" />
          <p className="text-xs text-[#7a7068] font-inter">
            <strong className="text-[#2a1810]">Core principle:</strong> Canvas instances are editable copies. The source template family, brand design system, and research packs are <em>never</em> modified when you edit an instance.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Stats */}
        {instances.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Total Active", value: total, icon: "ri-edit-box-line", color: "text-[#2a1810]" },
              { label: "Draft", value: draftCount, icon: "ri-draft-line", color: "text-gray-600" },
              { label: "Approved", value: approvedCount, icon: "ri-checkbox-circle-line", color: "text-emerald-600" },
              { label: "Archived", value: archivedCount, icon: "ri-archive-line", color: "text-gray-400" },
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
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] cursor-pointer"
          >
            <option value="all">Active instances</option>
            <option value="draft">Draft</option>
            <option value="in_review">In Review</option>
            <option value="approved">Approved</option>
            <option value="archived">Archived</option>
          </select>
          <span className="ml-auto text-xs text-[#7a7068] font-inter self-center">{filtered.length} instances</span>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-16">
            <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin" />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-white border border-[#eceae6] flex items-center justify-center mx-auto mb-4">
              <i className="ri-edit-box-line text-[#7a7068] text-2xl" />
            </div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">No canvas instances yet</h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto mb-6">
              Create an instance from an active promoted template family to start editing.
            </p>
            <Link to="/studio/art-direction/promoted-template-families" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#c45d3a] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#b0512f] transition-colors whitespace-nowrap">
              <i className="ri-check-double-line text-sm" />
              Browse Template Families
            </Link>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="space-y-3">
            {filtered.map((instance) => {
              const cfg = STATUS_CONFIG[instance.status] || STATUS_CONFIG.draft;
              const isActing = actingId === instance.id;
              const editableDoc = instance.editableDocumentJson as Record<string, unknown>;
              const editableMeta = editableDoc?.editableMetadata as Record<string, unknown> | undefined;
              const modifiedLayers = (editableMeta?.modifiedLayers as string[]) || [];
              const lastSavedAt = editableMeta?.lastSavedAt as string | undefined;
              const provenance = instance.provenanceJson as Record<string, unknown>;
              const qaSnapshot = instance.qaSnapshotJson as Record<string, unknown>;
              const isUnsaved = modifiedLayers.length > 0 && !lastSavedAt;

              return (
                <div key={instance.id} className="bg-white rounded-lg border border-[#eceae6] p-5 hover:border-[#c45d3a]/30 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-inter font-semibold text-[#2a1810] text-sm truncate max-w-xs">{instance.name}</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${cfg.bg} ${cfg.color}`}>
                          <i className={`${cfg.icon} text-[9px]`} />
                          {cfg.label}
                        </span>
                        {modifiedLayers.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-amber-100 text-amber-800">
                            <i className="ri-edit-line text-[9px]" />
                            {modifiedLayers.length} modified
                          </span>
                        )}
                        {modifiedLayers.length === 0 && instance.status !== "archived" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#faf9f7] border border-[#eceae6] text-[#7a7068]">
                            <i className="ri-check-line text-[9px]" />
                            Unmodified
                          </span>
                        )}
                        {isUnsaved && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-red-50 text-red-700">
                            <i className="ri-error-warning-line text-[9px]" />
                            Unsaved
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-[#7a7068] font-inter mt-1.5">
                        <span className="inline-flex items-center gap-1"><i className="ri-layout-line text-[11px]" />{instance.surface}</span>
                        <span className="inline-flex items-center gap-1"><i className="ri-image-line text-[11px]" />{instance.formatTarget.replace(/_/g, " ")}</span>
                        {qaSnapshot.originalScore !== undefined && (
                          <span className={`inline-flex items-center gap-1 ${Number(qaSnapshot.originalScore) >= 80 ? "text-emerald-600" : Number(qaSnapshot.originalScore) >= 60 ? "text-amber-600" : "text-red-500"}`}>
                            <i className="ri-shield-check-line text-[11px]" />
                            QA {qaSnapshot.originalScore}/100
                          </span>
                        )}
                        {lastSavedAt && (
                          <span className="inline-flex items-center gap-1">
                            <i className="ri-save-line text-[11px]" />
                            Saved {new Date(lastSavedAt).toLocaleDateString()}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1"><i className="ri-calendar-line text-[11px]" />{new Date(instance.createdAt).toLocaleDateString()}</span>
                      </div>
                      {provenance.sourceTemplateFamilyKey && (
                        <p className="text-[10px] text-[#7a7068] font-mono mt-1.5">from <span className="text-[#c45d3a]">{String(provenance.sourceTemplateFamilyKey)}</span></p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {isActing && <i className="ri-loader-4-line animate-spin text-[#c45d3a] text-base" />}

                      {instance.status !== "archived" && (
                        <button
                          onClick={() => navigate(`/studio/editor/instance/${instance.id}`)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2a1810] text-white rounded-lg text-xs font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <i className="ri-edit-box-line text-xs" />
                          Open in Editor
                        </button>
                      )}

                      {!isActing && instance.status !== "archived" && (
                        <button
                          onClick={() => handleDuplicate(instance)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <i className="ri-file-copy-line text-xs" />
                          Duplicate
                        </button>
                      )}

                      {!isActing && instance.status !== "archived" && (
                        <button
                          onClick={() => setArchiveConfirmId(instance.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <i className="ri-archive-line text-xs" />
                          Archive
                        </button>
                      )}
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