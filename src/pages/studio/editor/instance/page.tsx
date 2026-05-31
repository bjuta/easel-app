import { useState, useCallback, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { CanvasInstanceService } from "@/lib/easel-api";
import type { CanvasTemplateInstance, CanvasInstanceQaResult, CanvasInstanceVersion, VersionComparisonResult } from "@/lib/easel-api/canvasInstances";
import CanvasBlueprintPreview from "@/components/feature/CanvasBlueprintPreview";
import CanvasQAPanel from "@/components/feature/CanvasQAPanel";
import type { CanvasDocument, CanvasDocumentLayer, QaViolation } from "@/lib/easel-api/artDirection";

// ═══════════════════════════════════════════════════════════════
// Canvas Instance Editor — /studio/editor/instance/:id
// Loads an existing canvas instance and provides editing.
// v1.0 — Version history, save modal, unsaved guard, compare, restore.
// Never mutates the source template family.
// ═══════════════════════════════════════════════════════════════

function InstanceEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [instance, setInstance] = useState<CanvasTemplateInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // QA state
  const [qaResults, setQaResults] = useState<CanvasInstanceQaResult | null>(null);
  const [qaRunning, setQaRunning] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);
  const [showQaPanel, setShowQaPanel] = useState(false);

  // Version history state
  const [versions, setVersions] = useState<CanvasInstanceVersion[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [selectedVersionIds, setSelectedVersionIds] = useState<[string, string] | null>(null);
  const [compareResult, setCompareResult] = useState<VersionComparisonResult | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [restoreVersionId, setRestoreVersionId] = useState<string | null>(null);
  const [restoreLoading, setRestoreLoading] = useState(false);

  // Save modal state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveVersionLabel, setSaveVersionLabel] = useState("");
  const [saveChangeSummary, setSaveChangeSummary] = useState("");
  const [saveVersionEnabled, setSaveVersionEnabled] = useState(true);
  const [includeQaSnapshot, setIncludeQaSnapshot] = useState(true);

  // Unsaved changes guard
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [pendingNav, setPendingNav] = useState<string | null>(null);

  // Layer state
  const [editableLayers, setEditableLayers] = useState<Record<string, unknown>[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [highlightedLayerId, setHighlightedLayerId] = useState<string | null>(null);
  const [renderMode, setRenderMode] = useState<"wireframe" | "styled_preview">("styled_preview");

  // Active panel
  const [activePanel, setActivePanel] = useState<"layers" | "qa" | "versions" | "provenance">("layers");

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }

  useEffect(() => {
    if (!id) {
      setLoadError("No instance ID provided.");
      setLoading(false);
      return;
    }
    loadInstance(id);
  }, [id]);

  // Unsaved changes browser guard
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (unsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [unsavedChanges]);

  async function loadInstance(instanceId: string) {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await CanvasInstanceService.getCanvasInstance(instanceId);
    if (error || !data) {
      setLoadError(error || "Instance not found.");
      setLoading(false);
      return;
    }

    if (data.status === "archived") {
      setLoadError("This instance has been archived and cannot be edited.");
      setLoading(false);
      return;
    }

    setInstance(data);
    const editableDoc = data.editableDocumentJson as Record<string, unknown>;
    const layers = (editableDoc?.layers as Record<string, unknown>[]) || [];
    setEditableLayers(layers);
    setLoading(false);
    loadVersions(instanceId);
  }

  async function loadVersions(instanceId: string) {
    setVersionsLoading(true);
    const { data, error } = await CanvasInstanceService.listVersions(instanceId);
    if (!error && data) {
      setVersions(data);
    }
    setVersionsLoading(false);
  }

  const modifiedLayerIds = editableLayers
    .filter((l) => l.userModified)
    .map((l) => String(l.id));

  useEffect(() => {
    setUnsavedChanges(modifiedLayerIds.length > 0);
  }, [modifiedLayerIds.length]);

  const originalDoc = instance?.canvasDocumentJson as Record<string, unknown> | undefined;
  const editableDoc = instance?.editableDocumentJson as Record<string, unknown> | undefined;
  const provenance = instance?.provenanceJson as Record<string, unknown> | undefined;
  const qaSnapshot = instance?.qaSnapshotJson as Record<string, unknown> | undefined;
  const editableMeta = editableDoc?.editableMetadata as Record<string, unknown> | undefined;
  const lastSavedAt = editableMeta?.lastSavedAt as string | undefined;
  const currentVersionNumber = versions.length > 0 ? versions[versions.length - 1].versionNumber : 0;

  const canvasForDisplay: CanvasDocument = {
    id: String(originalDoc?.id || ""),
    width: (originalDoc?.width as number) || 1080,
    height: (originalDoc?.height as number) || 1080,
    background: originalDoc?.background as Record<string, unknown> | undefined,
    safeZones: originalDoc?.safeZones as CanvasDocument["safeZones"],
    layers: editableLayers.map((l) => ({
      id: String(l.id),
      type: l.type as CanvasDocumentLayer["type"],
      role: String(l.role || ""),
      required: Boolean(l.required),
      x: (l.x as number) || 0,
      y: (l.y as number) || 0,
      width: (l.width as number) || 100,
      height: (l.height as number) || 100,
      rotation: (l.rotation as number) || 0,
      zIndex: (l.zIndex as number) || 0,
      styles: l.styles as Record<string, unknown> | undefined,
      contentBinding: l.contentBinding as Record<string, unknown> | undefined,
    })),
    tokenBindings: originalDoc?.tokenBindings as Record<string, unknown> | undefined,
  };

  const handleLayerToggleVisibility = useCallback((layerId: string) => {
    setEditableLayers((prev) =>
      prev.map((l) =>
        String(l.id) === layerId
          ? { ...l, visible: !l.visible, userModified: true }
          : l
      )
    );
  }, []);

  const handleLayerToggleLock = useCallback((layerId: string) => {
    setEditableLayers((prev) =>
      prev.map((l) =>
        String(l.id) === layerId
          ? { ...l, locked: !l.locked, userModified: true }
          : l
      )
    );
  }, []);

  const handleLayerResetToBaseline = useCallback((layerId: string) => {
    const originalLayers = (originalDoc?.layers as Record<string, unknown>[]) || [];
    const originalLayer = originalLayers.find((l) => String(l.id) === layerId);
    if (!originalLayer) return;
    setEditableLayers((prev) =>
      prev.map((l) =>
        String(l.id) === layerId
          ? {
              ...originalLayer,
              visible: true,
              locked: false,
              userModified: false,
              sourceBlueprintLayerId: String(l.sourceBlueprintLayerId || layerId),
              userOverrides: {},
            }
          : l
      )
    );
    showToast("success", `Layer "${layerId}" reset to system default.`);
  }, [originalDoc]);

  const handleResetFullInstance = useCallback(() => {
    const originalLayers = (originalDoc?.layers as Record<string, unknown>[]) || [];
    setEditableLayers(
      originalLayers.map((l) => ({
        ...l,
        visible: true,
        locked: false,
        userModified: false,
        sourceBlueprintLayerId: String(l.id),
        userOverrides: {},
      }))
    );
    showToast("success", "Instance reset to generated baseline.");
  }, [originalDoc]);

  function openSaveModal() {
    setSaveVersionLabel("");
    setSaveChangeSummary("");
    setSaveVersionEnabled(true);
    setIncludeQaSnapshot(true);
    setSaveModalOpen(true);
  }

  async function handleSaveWithVersion() {
    if (!id || !instance) return;
    setSaving(true);
    setSaveError(null);
    setSaveModalOpen(false);

    const updatedEditableDoc = {
      ...editableDoc,
      layers: editableLayers,
      editableMetadata: {
        version: "0.9.0",
        createdAt: String((editableDoc?.editableMetadata as Record<string, unknown>)?.createdAt || new Date().toISOString()),
        modifiedLayers: modifiedLayerIds,
        lastSavedAt: new Date().toISOString(),
      },
    };

    const qaSnap = includeQaSnapshot && qaResults
      ? {
          originalScore: qaResults.score,
          originalStatus: qaResults.status,
          originalViolations: qaResults.violations,
          runAt: new Date().toISOString(),
        }
      : undefined;

    const result = await CanvasInstanceService.updateCanvasInstance(id, {
      editableDocumentJson: updatedEditableDoc,
      ...(qaSnap ? { qaSnapshotJson: qaSnap } : {}),
      saveVersion: saveVersionEnabled,
      versionLabel: saveVersionLabel || undefined,
      changeSummary: saveChangeSummary || undefined,
    });

    setSaving(false);
    if (result.error) {
      setSaveError(result.error);
    } else {
      if (result.data?.instance) setInstance(result.data.instance);
      showToast("success", result.data?.versionId ? `Saved as version ${currentVersionNumber + 1}` : "Instance saved.");
      loadVersions(id);
    }
  }

  async function handleRunQa() {
    if (!id) return;
    setQaRunning(true);
    setQaError(null);
    const result = await CanvasInstanceService.runCanvasInstanceQa(id);
    setQaRunning(false);
    if (result.error) {
      setQaError(result.error);
    } else if (result.data) {
      setQaResults(result.data);
      setActivePanel("qa");
      setShowQaPanel(true);
    }
  }

  async function handleCompareVersions() {
    if (!id || !selectedVersionIds) return;
    setCompareLoading(true);
    const result = await CanvasInstanceService.compareVersions(id, selectedVersionIds[0], selectedVersionIds[1]);
    setCompareLoading(false);
    if (result.error) {
      showToast("error", result.error);
    } else if (result.data) {
      setCompareResult(result.data);
    }
  }

  async function handleRestoreVersion() {
    if (!id || !restoreVersionId) return;
    setRestoreLoading(true);
    const result = await CanvasInstanceService.restoreVersion(id, restoreVersionId);
    setRestoreLoading(false);
    setRestoreModalOpen(false);
    setRestoreVersionId(null);
    if (result.error) {
      showToast("error", result.error);
    } else if (result.data) {
      showToast("success", `Restored from version. Reloading instance…`);
      loadInstance(id);
    }
  }

  // Navigation guard
  const handleNavClick = useCallback((path: string) => {
    if (unsavedChanges) {
      setPendingNav(path);
      setLeaveConfirmOpen(true);
      return false;
    }
    navigate(path);
    return true;
  }, [unsavedChanges, navigate]);

  const handleDiscardAndLeave = useCallback(() => {
    setLeaveConfirmOpen(false);
    if (pendingNav) {
      navigate(pendingNav);
      setPendingNav(null);
    }
  }, [pendingNav, navigate]);

  const handleSaveAndLeave = useCallback(async () => {
    setLeaveConfirmOpen(false);
    await handleSaveWithVersion();
    if (pendingNav) {
      navigate(pendingNav);
      setPendingNav(null);
    }
  }, [pendingNav, navigate, handleSaveWithVersion]);

  // Map QA results violations to the format expected by CanvasQAPanel
  const qaViolations = (qaResults?.violations || []) as unknown as QaViolation[];

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#faf9f7]">
        <div className="text-center">
          <i className="ri-loader-4-line text-[#c45d3a] text-3xl animate-spin mb-3 block" />
          <p className="text-sm text-[#7a7068] font-inter">Loading instance…</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#faf9f7]">
        <div className="text-center max-w-md px-6">
          <div className="w-16 h-16 flex items-center justify-center rounded-full bg-red-50 border border-red-200 mx-auto mb-4">
            <i className="ri-error-warning-line text-red-500 text-2xl" />
          </div>
          <h2 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">Cannot load instance</h2>
          <p className="text-sm text-[#7a7068] font-inter mb-4">{loadError}</p>
          <div className="flex items-center justify-center gap-2">
            <Link to="/studio/art-direction/canvas-instances" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap">
              <i className="ri-arrow-left-line text-xs" />
              Canvas Instances
            </Link>
            <Link to="/studio/art-direction/promoted-template-families" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c45d3a] text-white text-sm font-inter font-medium hover:bg-[#b0512f] transition-colors whitespace-nowrap">
              Template Families
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!instance) return null;

  return (
    <div className="h-screen flex flex-col bg-[#faf9f7] font-inter overflow-hidden">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-[100] max-w-sm flex items-center gap-3 px-4 py-3 rounded-lg border ${toast.type === "success" ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-800"}`}>
          <i className={`${toast.type === "success" ? "ri-checkbox-circle-line text-green-600" : "ri-error-warning-line text-red-600"} text-base shrink-0`} />
          <p className="text-sm font-inter">{toast.message}</p>
        </div>
      )}

      {/* Save Modal */}
      {saveModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSaveModalOpen(false)} />
          <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-md mx-4 overflow-hidden">
            <div className="p-5 border-b border-[#eceae6]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#c45d3a] shrink-0">
                  <i className="ri-save-line text-white text-base" />
                </div>
                <h2 className="font-garamond text-xl font-semibold text-[#2a1810]">Save Draft</h2>
              </div>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-1.5 block">Change summary</label>
                <textarea
                  value={saveChangeSummary}
                  onChange={(e) => setSaveChangeSummary(e.target.value)}
                  maxLength={500}
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-[#eceae6] text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] resize-none"
                  placeholder="Briefly describe what changed (e.g., 'Moved CTA to bottom right')"
                />
              </div>
              <div>
                <label className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-1.5 block">Version label (optional)</label>
                <input
                  type="text"
                  value={saveVersionLabel}
                  onChange={(e) => setSaveVersionLabel(e.target.value)}
                  maxLength={50}
                  className="w-full px-3 py-2 rounded-lg border border-[#eceae6] text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  placeholder="e.g., 'Final headline draft'"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="saveVersion"
                  type="checkbox"
                  checked={saveVersionEnabled}
                  onChange={(e) => setSaveVersionEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-[#eceae6] text-[#c45d3a] focus:ring-[#c45d3a]"
                />
                <label htmlFor="saveVersion" className="text-xs font-inter text-[#2a1810] cursor-pointer">Save as new version</label>
              </div>
              {qaResults && (
                <div className="flex items-center gap-2">
                  <input
                    id="includeQa"
                    type="checkbox"
                    checked={includeQaSnapshot}
                    onChange={(e) => setIncludeQaSnapshot(e.target.checked)}
                    className="w-4 h-4 rounded border-[#eceae6] text-[#c45d3a] focus:ring-[#c45d3a]"
                  />
                  <label htmlFor="includeQa" className="text-xs font-inter text-[#2a1810] cursor-pointer">Include latest QA snapshot</label>
                </div>
              )}
              {modifiedLayerIds.length > 0 && (
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200">
                  <p className="text-[10px] text-amber-700 font-inter">{modifiedLayerIds.length} layer{modifiedLayerIds.length > 1 ? "s" : ""} modified: {modifiedLayerIds.join(", ")}</p>
                </div>
              )}
            </div>
            <div className="p-5 border-t border-[#eceae6] flex items-center justify-end gap-2">
              <button onClick={() => setSaveModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer">Cancel</button>
              <button
                onClick={handleSaveWithVersion}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 text-white bg-[#2a1810] hover:bg-[#1e1814] rounded-lg text-sm font-inter font-medium transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {saving ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className="ri-save-line text-sm" />}
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Confirmation Modal */}
      {leaveConfirmOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-sm mx-4 overflow-hidden">
            <div className="p-5 border-b border-[#eceae6]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-amber-50 border border-amber-200 shrink-0">
                  <i className="ri-alert-line text-amber-600 text-base" />
                </div>
                <h2 className="font-garamond text-xl font-semibold text-[#2a1810]">Unsaved Changes</h2>
              </div>
            </div>
            <div className="p-5">
              <p className="text-sm font-inter text-[#7a7068]">You have unsaved changes. Save before leaving, or discard them.</p>
            </div>
            <div className="p-5 border-t border-[#eceae6] flex items-center justify-end gap-2">
              <button onClick={() => setLeaveConfirmOpen(false)} className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer">Stay</button>
              <button onClick={handleDiscardAndLeave} className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer">Discard</button>
              <button onClick={handleSaveAndLeave} className="inline-flex items-center gap-2 px-5 py-2 text-white bg-[#2a1810] hover:bg-[#1e1814] rounded-lg text-sm font-inter font-medium transition-colors whitespace-nowrap cursor-pointer">
                <i className="ri-save-line text-sm" />
                Save & Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restore Confirm Modal */}
      {restoreModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setRestoreModalOpen(false)} />
          <div className="relative bg-white rounded-xl border border-[#eceae6] w-full max-w-sm mx-4 overflow-hidden">
            <div className="p-5 border-b border-[#eceae6]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#c45d3a]/10 border border-[#c45d3a]/20 shrink-0">
                  <i className="ri-time-line text-[#c45d3a] text-base" />
                </div>
                <h2 className="font-garamond text-xl font-semibold text-[#2a1810]">Restore Version</h2>
              </div>
            </div>
            <div className="p-5">
              <p className="text-sm font-inter text-[#7a7068]">Restoring this version will create a new current version. It will not delete later versions.</p>
            </div>
            <div className="p-5 border-t border-[#eceae6] flex items-center justify-end gap-2">
              <button onClick={() => setRestoreModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer">Cancel</button>
              <button onClick={handleRestoreVersion} disabled={restoreLoading} className="inline-flex items-center gap-2 px-5 py-2 text-white bg-[#c45d3a] hover:bg-[#b0512f] rounded-lg text-sm font-inter font-medium transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer">
                {restoreLoading ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className="ri-restart-line text-sm" />}
                Restore
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <header className="h-12 shrink-0 flex items-center gap-3 px-4 border-b border-[#eceae6] bg-white">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-1.5 text-xs text-[#7a7068] font-inter min-w-0">
          <button onClick={() => handleNavClick("/studio/art-direction")} className="hover:text-[#2a1810] transition-colors whitespace-nowrap cursor-pointer text-left">Art Direction</button>
          <i className="ri-arrow-right-s-line text-[11px] shrink-0" />
          <button onClick={() => handleNavClick("/studio/art-direction/canvas-instances")} className="hover:text-[#2a1810] transition-colors whitespace-nowrap cursor-pointer text-left">Canvas Instances</button>
          <i className="ri-arrow-right-s-line text-[11px] shrink-0" />
          <span className="text-[#2a1810] font-semibold truncate max-w-[200px]">{instance.name}</span>
          <i className="ri-arrow-right-s-line text-[11px] shrink-0" />
          <span className="text-[#c45d3a] font-medium whitespace-nowrap">Editor</span>
        </div>

        {/* Art Direction badge */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#c45d3a]/10 border border-[#c45d3a]/20 shrink-0">
          <i className="ri-compass-3-line text-[#c45d3a] text-xs" />
          <span className="text-[10px] font-inter font-semibold text-[#c45d3a]">Art Direction</span>
        </div>

        {/* Version badge */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#faf9f7] border border-[#eceae6] shrink-0">
          <i className="ri-stack-line text-[#7a7068] text-xs" />
          <span className="text-[10px] font-inter text-[#7a7068]">v{currentVersionNumber}</span>
          {lastSavedAt && <span className="text-[10px] text-[#7a7068] font-inter">· {new Date(lastSavedAt).toLocaleTimeString()}</span>}
        </div>

        {/* QA score */}
        {qaResults && (
          <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-inter font-semibold shrink-0 ${qaResults.score >= 80 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : qaResults.score >= 60 ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
            <i className="ri-shield-check-line text-xs" />
            QA {qaResults.score}/{qaResults.originalScore} (+{qaResults.scoreDelta ?? 0})
          </div>
        )}
        {!qaResults && qaSnapshot?.originalScore !== undefined && (
          <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-inter shrink-0 ${Number(qaSnapshot.originalScore) >= 80 ? "text-emerald-700 border border-emerald-200 bg-emerald-50" : Number(qaSnapshot.originalScore) >= 60 ? "text-amber-700 border border-amber-200 bg-amber-50" : "text-red-700 border border-red-200 bg-red-50"}`}>
            <i className="ri-shield-line text-xs" />
            QA {qaSnapshot.originalScore}/100 (baseline)
          </div>
        )}

        {/* Modified layers count */}
        {modifiedLayerIds.length > 0 && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-inter font-semibold shrink-0">
            <i className="ri-edit-line text-xs" />
            {modifiedLayerIds.length} modified
            {unsavedChanges && <span className="ml-1 w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />}
          </div>
        )}

        <div className="flex-1" />

        {/* Source info */}
        <div className="hidden sm:flex items-center gap-2 text-[10px] text-[#7a7068] font-inter shrink-0">
          <span className="font-mono text-[#c45d3a]">{String(provenance?.sourceTemplateFamilyKey || "").slice(0, 30)}</span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {modifiedLayerIds.length > 0 && (
            <button
              onClick={handleResetFullInstance}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
            >
              <i className="ri-refresh-line text-xs" />
              Reset All
            </button>
          )}

          <button
            onClick={handleRunQa}
            disabled={qaRunning}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {qaRunning ? <i className="ri-loader-4-line animate-spin text-xs" /> : <i className="ri-shield-check-line text-xs" />}
            Run QA
          </button>

          <button
            onClick={openSaveModal}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#2a1810] text-white rounded-lg text-xs font-inter font-semibold hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            {saving ? <i className="ri-loader-4-line animate-spin text-xs" /> : <i className="ri-save-line text-xs" />}
            Save Draft
          </button>
        </div>
      </header>

      {/* Main */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel */}
        <aside className="w-64 shrink-0 bg-white border-r border-[#eceae6] overflow-y-auto flex flex-col">
          {/* Instance info */}
          <div className="p-3 border-b border-[#eceae6]">
            <h3 className="font-inter font-semibold text-[#2a1810] text-xs mb-1 truncate">{instance.name}</h3>
            <div className="flex flex-wrap gap-1 text-[9px] font-inter text-[#7a7068]">
              <span className="px-1.5 py-0.5 rounded bg-[#faf9f7] border border-[#eceae6]">{instance.surface}</span>
              <span className="px-1.5 py-0.5 rounded bg-[#faf9f7] border border-[#eceae6]">{instance.formatTarget.replace(/_/g, " ")}</span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-2 border-b border-[#eceae6]">
            {(["layers", "qa", "versions", "provenance"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActivePanel(tab)}
                className={`flex-1 py-1.5 rounded text-[10px] font-inter font-medium transition-colors cursor-pointer whitespace-nowrap ${activePanel === tab ? "bg-[#2a1810] text-white" : "text-[#7a7068] hover:text-[#2a1810]"}`}
              >
                {tab === "layers" ? "Layers" : tab === "qa" ? "QA" : tab === "versions" ? "Versions" : "Provenance"}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {activePanel === "layers" && (
              <LayerPanel
                layers={editableLayers}
                selectedLayerId={selectedLayerId}
                highlightedLayerId={highlightedLayerId}
                onSelect={setSelectedLayerId}
                onHover={setHighlightedLayerId}
                onToggleVisibility={handleLayerToggleVisibility}
                onToggleLock={handleLayerToggleLock}
                onResetLayer={handleLayerResetToBaseline}
              />
            )}
            {activePanel === "qa" && (
              <QaPanelSidebar
                qaResults={qaResults}
                qaRunning={qaRunning}
                qaError={qaError}
                originalScore={Number(qaSnapshot?.originalScore ?? 0)}
                onRunQa={handleRunQa}
                onLayerHighlight={setHighlightedLayerId}
              />
            )}
            {activePanel === "versions" && (
              <VersionHistoryPanel
                versions={versions}
                loading={versionsLoading}
                currentVersionNumber={currentVersionNumber}
                instanceId={instance.id}
                onCompare={(v1, v2) => {
                  setSelectedVersionIds([v1, v2]);
                  setCompareResult(null);
                }}
                onRestore={(vid) => {
                  setRestoreVersionId(vid);
                  setRestoreModalOpen(true);
                }}
                compareResult={compareResult}
                compareLoading={compareLoading}
                onRunCompare={handleCompareVersions}
                selectedVersionIds={selectedVersionIds}
                onClearCompare={() => {
                  setSelectedVersionIds(null);
                  setCompareResult(null);
                }}
              />
            )}
            {activePanel === "provenance" && (
              <ProvenancePanel
                instance={instance}
                provenance={provenance}
                qaSnapshot={qaSnapshot}
                currentVersionNumber={currentVersionNumber}
                versions={versions}
              />
            )}
          </div>
        </aside>

        {/* Canvas */}
        <main className="flex-1 overflow-hidden relative bg-[#f0ede8] flex items-center justify-center">
          {/* Controls */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 bg-white/90 rounded-full px-2 py-1 border border-[#eceae6] shadow-sm">
            {(["styled_preview", "wireframe"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setRenderMode(mode)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${renderMode === mode ? "bg-[#2a1810] text-white" : "text-[#7a7068] hover:text-[#2a1810]"}`}
              >
                {mode === "styled_preview" ? "Styled" : "Wireframe"}
              </button>
            ))}
          </div>

          {/* Baseline badge */}
          <div className="absolute top-3 left-3 z-10">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white/90 rounded-full text-[10px] font-inter text-[#7a7068] border border-[#eceae6]">
              <i className="ri-edit-box-line text-[#c45d3a] text-xs" />
              Editable Instance
              {modifiedLayerIds.length > 0 && (
                <span className="ml-1 font-semibold text-amber-600">{modifiedLayerIds.length} modified</span>
              )}
            </div>
          </div>

          <div className="max-h-full max-w-full overflow-auto flex items-center justify-center p-8">
            <CanvasBlueprintPreview
              canvasDocument={canvasForDisplay}
              renderMode={renderMode}
              displayWidth={460}
              showSafeZones
              showLabels={renderMode === "wireframe"}
              onLayerHover={setHighlightedLayerId}
              highlightedLayerId={highlightedLayerId}
              violations={qaViolations}
              qaFailed={qaResults ? qaResults.status === "fail" : false}
            />
          </div>
        </main>

        {/* Right Panel: Layer edit detail */}
        {selectedLayerId && (
          <aside className="w-64 shrink-0 bg-white border-l border-[#eceae6] overflow-y-auto p-4">
            <LayerEditDetail
              layer={editableLayers.find((l) => String(l.id) === selectedLayerId) || null}
              originalLayer={(originalDoc?.layers as Record<string, unknown>[])?.find((l) => String(l.id) === selectedLayerId) || null}
              onClose={() => setSelectedLayerId(null)}
              onReset={() => handleLayerResetToBaseline(selectedLayerId)}
            />
          </aside>
        )}
      </div>

      {/* Save error */}
      {saveError && (
        <div className="shrink-0 bg-red-50 border-t border-red-200 px-4 py-2 flex items-center gap-2">
          <i className="ri-error-warning-line text-red-500 text-sm shrink-0" />
          <p className="text-xs text-red-700 font-inter flex-1">{saveError}</p>
          <button onClick={() => setSaveError(null)} className="text-[10px] text-red-600 font-inter hover:text-red-800 px-2 py-1 rounded hover:bg-red-100 transition-colors cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* No export notice */}
      <div className="shrink-0 bg-amber-50 border-t border-amber-200 px-4 py-2 flex items-center gap-2">
        <i className="ri-information-line text-amber-600 text-xs shrink-0" />
        <p className="text-[10px] text-amber-700 font-inter">Export for Art Direction template instances comes in a future patch. Editing, saving, and QA are available now.</p>
      </div>
    </div>
  );
}

// ─── Layer Panel ────────────────────────────────────────────────

function LayerPanel({
  layers,
  selectedLayerId,
  highlightedLayerId,
  onSelect,
  onHover,
  onToggleVisibility,
  onToggleLock,
  onResetLayer,
}: {
  layers: Record<string, unknown>[];
  selectedLayerId: string | null;
  highlightedLayerId: string | null;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onResetLayer: (id: string) => void;
}) {
  const typeColors: Record<string, string> = {
    text: "text-[#c45d3a]",
    image: "text-blue-500",
    logo: "text-purple-500",
    shape: "text-green-500",
    cta: "text-amber-500",
    group: "text-gray-400",
  };

  return (
    <div className="space-y-1">
      {layers.map((layer) => {
        const layerId = String(layer.id);
        const isSelected = selectedLayerId === layerId;
        const isHighlighted = highlightedLayerId === layerId;
        const isModified = Boolean(layer.userModified);
        const isLocked = Boolean(layer.locked);
        const isHidden = layer.visible === false;

        return (
          <div
            key={layerId}
            className={`rounded-lg border cursor-pointer transition-all ${
              isSelected
                ? "border-[#c45d3a] bg-[#c45d3a]/5"
                : isHighlighted
                ? "border-[#c45d3a]/30 bg-[#faf9f7]"
                : "border-transparent hover:border-[#eceae6] hover:bg-[#faf9f7]"
            } ${isHidden ? "opacity-50" : ""}`}
            onMouseEnter={() => onHover(layerId)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onSelect(isSelected ? null : layerId)}
          >
            <div className="px-2 py-1.5 flex items-center gap-1.5">
              <i className={`ri-${getLayerIcon(String(layer.type))} text-[11px] shrink-0 ${typeColors[String(layer.type)] || "text-gray-400"}`} />
              <span className="text-[10px] font-inter font-semibold text-[#2a1810] flex-1 truncate">{layerId}</span>
              {isModified && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title="Modified from system" />
              )}
              {layer.required && (
                <span className="text-[8px] text-red-500 font-inter shrink-0">req</span>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); onToggleVisibility(layerId); }}
                className="w-4 h-4 flex items-center justify-center text-[#7a7068] hover:text-[#2a1810] transition-colors cursor-pointer"
                title={isHidden ? "Show layer" : "Hide layer"}
              >
                <i className={`${isHidden ? "ri-eye-off-line" : "ri-eye-line"} text-[10px]`} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onToggleLock(layerId); }}
                className="w-4 h-4 flex items-center justify-center text-[#7a7068] hover:text-[#2a1810] transition-colors cursor-pointer"
                title={isLocked ? "Unlock layer" : "Lock layer"}
              >
                <i className={`${isLocked ? "ri-lock-line" : "ri-lock-unlock-line"} text-[10px]`} />
              </button>
            </div>
            {isModified && isSelected && (
              <div className="px-2 pb-1.5 flex items-center justify-between gap-1">
                <span className="text-[9px] text-amber-600 font-inter">Modified from system</span>
                <button
                  onClick={(e) => { e.stopPropagation(); onResetLayer(layerId); }}
                  className="text-[9px] text-[#c45d3a] font-inter font-medium hover:underline cursor-pointer"
                >
                  Reset to default
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function getLayerIcon(type: string): string {
  const icons: Record<string, string> = {
    text: "text-line",
    image: "image-line",
    logo: "image-edit-line",
    shape: "shape-line",
    cta: "cursor-line",
    group: "group-line",
  };
  return icons[type] || "layout-line";
}

// ─── Layer Edit Detail ─────────────────────────────────────────

function LayerEditDetail({
  layer,
  originalLayer,
  onClose,
  onReset,
}: {
  layer: Record<string, unknown> | null;
  originalLayer: Record<string, unknown> | null;
  onClose: () => void;
  onReset: () => void;
}) {
  if (!layer) return null;
  const isModified = Boolean(layer.userModified);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-inter font-semibold text-[#2a1810] text-sm">{String(layer.id)}</h3>
          <p className="text-[10px] text-[#7a7068] font-inter">{String(layer.type)} · {String(layer.role)}</p>
        </div>
        <button onClick={onClose} className="w-6 h-6 flex items-center justify-center text-[#7a7068] hover:text-[#2a1810] cursor-pointer">
          <i className="ri-close-line text-sm" />
        </button>
      </div>

      {isModified && (
        <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
          <p className="text-[10px] text-amber-700 font-inter">Modified from system</p>
          <button onClick={onReset} className="text-[10px] text-[#c45d3a] font-inter font-medium hover:underline cursor-pointer whitespace-nowrap">Reset</button>
        </div>
      )}

      <div>
        <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-2">Position</h4>
        <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-[#7a7068]">
          <div className="bg-[#faf9f7] border border-[#eceae6] rounded px-2 py-1.5"><span className="opacity-60">x </span>{Math.round(Number(layer.x) || 0)}</div>
          <div className="bg-[#faf9f7] border border-[#eceae6] rounded px-2 py-1.5"><span className="opacity-60">y </span>{Math.round(Number(layer.y) || 0)}</div>
          <div className="bg-[#faf9f7] border border-[#eceae6] rounded px-2 py-1.5"><span className="opacity-60">w </span>{Math.round(Number(layer.width) || 0)}</div>
          <div className="bg-[#faf9f7] border border-[#eceae6] rounded px-2 py-1.5"><span className="opacity-60">h </span>{Math.round(Number(layer.height) || 0)}</div>
        </div>
      </div>

      <div>
        <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-2">Properties</h4>
        <div className="space-y-1">
          {[
            { key: "zIndex", label: "Z-Index" },
            { key: "required", label: "Required" },
            { key: "visible", label: "Visible" },
            { key: "locked", label: "Locked" },
            { key: "responsiveBehavior", label: "Responsive" },
          ].map((prop) => (
            <div key={prop.key} className="flex justify-between text-[10px] font-inter">
              <span className="text-[#7a7068]">{prop.label}</span>
              <span className="font-mono text-[#2a1810]">{String(layer[prop.key] ?? "—")}</span>
            </div>
          ))}
        </div>
      </div>

      {layer.tokenBindings && Object.keys(layer.tokenBindings as Record<string, unknown>).length > 0 && (
        <div>
          <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-2">Token Bindings</h4>
          <div className="flex flex-wrap gap-1">
            {Object.entries(layer.tokenBindings as Record<string, string>).map(([k, v]) => (
              <span key={k} className="px-1.5 py-0.5 rounded bg-[#c45d3a]/10 text-[#c45d3a] text-[9px] font-mono">{k}:{v}</span>
            ))}
          </div>
        </div>
      )}

      {isModified && originalLayer && (
        <div>
          <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-2">vs. Generated Baseline</h4>
          <div className="grid grid-cols-2 gap-1 text-[9px] font-mono">
            {(["x", "y", "width", "height"] as const).map((key) => {
              const current = Math.round(Number(layer[key]) || 0);
              const original = Math.round(Number(originalLayer[key]) || 0);
              const changed = current !== original;
              return (
                <div key={key} className={`rounded px-1.5 py-1 ${changed ? "bg-amber-50 border border-amber-200" : "bg-[#faf9f7] border border-[#eceae6]"}`}>
                  <span className="text-[#7a7068] opacity-60">{key} </span>
                  {changed ? <><span className="line-through text-red-400">{original}</span><span className="text-amber-600 ml-1">{current}</span></> : <span>{current}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── QA Panel Sidebar ──────────────────────────────────────────

function QaPanelSidebar({
  qaResults,
  qaRunning,
  qaError,
  originalScore,
  onRunQa,
  onLayerHighlight,
}: {
  qaResults: CanvasInstanceQaResult | null;
  qaRunning: boolean;
  qaError: string | null;
  originalScore: number;
  onRunQa: () => void;
  onLayerHighlight: (id: string | null) => void;
}) {
  return (
    <div className="space-y-3">
      {!qaResults && !qaRunning && !qaError && (
        <div className="text-center py-6">
          <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#faf9f7] border border-[#eceae6] mx-auto mb-2">
            <i className="ri-shield-check-line text-[#7a7068] text-lg" />
          </div>
          <p className="text-xs text-[#7a7068] font-inter mb-3">Run QA to check brand safety and compliance</p>
          <button
            onClick={onRunQa}
            disabled={qaRunning}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2a1810] text-white rounded-lg text-xs font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-shield-check-line text-xs" />
            Run QA Check
          </button>
          {originalScore > 0 && (
            <p className="text-[10px] text-[#7a7068] font-inter mt-2">Baseline score: {originalScore}/100</p>
          )}
        </div>
      )}

      {qaRunning && (
        <div className="text-center py-6">
          <i className="ri-loader-4-line text-[#c45d3a] text-xl animate-spin block mx-auto mb-2" />
          <p className="text-xs text-[#7a7068] font-inter">Running QA check…</p>
        </div>
      )}

      {qaError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200">
          <p className="text-xs font-inter text-red-700">{qaError}</p>
          <button onClick={onRunQa} className="mt-2 text-[10px] text-[#c45d3a] font-inter font-medium hover:underline cursor-pointer">Retry</button>
        </div>
      )}

      {qaResults && !qaRunning && (
        <div className="space-y-3">
          <div className={`p-3 rounded-lg border ${qaResults.score >= 80 ? "bg-emerald-50 border-emerald-200" : qaResults.score >= 60 ? "bg-amber-50 border-amber-200" : "bg-red-50 border-red-200"}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-inter font-semibold text-[#2a1810]">QA Score</span>
              <span className={`text-sm font-garamond font-bold ${qaResults.score >= 80 ? "text-emerald-700" : qaResults.score >= 60 ? "text-amber-700" : "text-red-700"}`}>{qaResults.score}/100</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-inter">
              <span className="text-[#7a7068]">Baseline: {originalScore}</span>
              {qaResults.scoreDelta !== undefined && (
                <span className={qaResults.scoreDelta >= 0 ? "text-emerald-600" : "text-red-600"}>
                  {qaResults.scoreDelta >= 0 ? "+" : ""}{qaResults.scoreDelta}
                </span>
              )}
            </div>
            {qaResults.resolvedViolations !== undefined && qaResults.resolvedViolations > 0 && (
              <p className="text-[10px] text-emerald-600 font-inter mt-1">{qaResults.resolvedViolations} violations resolved</p>
            )}
            {qaResults.newViolations !== undefined && qaResults.newViolations > 0 && (
              <p className="text-[10px] text-red-600 font-inter mt-1">{qaResults.newViolations} new violations</p>
            )}
          </div>

          {qaResults.violations.length > 0 && (
            <div>
              <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-1.5">Violations ({qaResults.violations.length})</h4>
              <div className="space-y-1.5">
                {(qaResults.violations as Array<Record<string, unknown>>).map((v, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-lg border border-[#eceae6] bg-white cursor-pointer hover:border-[#c45d3a]/30 transition-colors"
                    onMouseEnter={() => v.layerId && onLayerHighlight(String(v.layerId))}
                    onMouseLeave={() => onLayerHighlight(null)}
                  >
                    <div className="flex items-center gap-1 mb-0.5">
                      <i className={`${v.severity === "critical" || v.severity === "error" ? "ri-error-warning-line text-red-500" : v.severity === "warning" ? "ri-alert-line text-amber-500" : "ri-information-line text-blue-500"} text-[10px] shrink-0`} />
                      <span className="text-[9px] font-inter font-semibold text-[#2a1810]">{String(v.category)}</span>
                      {v.layerId && <span className="text-[9px] font-mono text-[#7a7068] ml-auto">{String(v.layerId)}</span>}
                    </div>
                    <p className="text-[10px] text-[#7a7068] font-inter">{String(v.message)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={onRunQa}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#eceae6] text-[10px] font-inter text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer"
          >
            <i className="ri-refresh-line text-xs" />
            Re-run QA
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Version History Panel ─────────────────────────────────────

function VersionHistoryPanel({
  versions,
  loading,
  currentVersionNumber,
  instanceId,
  onCompare,
  onRestore,
  compareResult,
  compareLoading,
  onRunCompare,
  selectedVersionIds,
  onClearCompare,
}: {
  versions: CanvasInstanceVersion[];
  loading: boolean;
  currentVersionNumber: number;
  instanceId: string;
  onCompare: (v1: string, v2: string) => void;
  onRestore: (versionId: string) => void;
  compareResult: VersionComparisonResult | null;
  compareLoading: boolean;
  onRunCompare: () => void;
  selectedVersionIds: [string, string] | null;
  onClearCompare: () => void;
}) {
  if (loading) {
    return (
      <div className="text-center py-6">
        <i className="ri-loader-4-line text-[#c45d3a] text-xl animate-spin block mx-auto mb-2" />
        <p className="text-xs text-[#7a7068] font-inter">Loading versions…</p>
      </div>
    );
  }

  if (versions.length === 0) {
    return (
      <div className="text-center py-6">
        <div className="w-10 h-10 flex items-center justify-center rounded-full bg-[#faf9f7] border border-[#eceae6] mx-auto mb-2">
          <i className="ri-stack-line text-[#7a7068] text-lg" />
        </div>
        <p className="text-xs text-[#7a7068] font-inter">No versions yet. Save the instance to create the first version.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Compare controls */}
      <div className="p-2 rounded-lg border border-[#eceae6] bg-[#faf9f7]">
        <p className="text-[10px] font-inter font-semibold text-[#2a1810] mb-2">Compare versions</p>
        {selectedVersionIds ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[10px] font-inter text-[#7a7068]">
              <span className="px-1.5 py-0.5 rounded bg-[#c45d3a]/10 text-[#c45d3a] font-mono">v{versions.find((v) => v.id === selectedVersionIds[0])?.versionNumber}</span>
              <i className="ri-arrow-right-line text-xs" />
              <span className="px-1.5 py-0.5 rounded bg-[#c45d3a]/10 text-[#c45d3a] font-mono">v{versions.find((v) => v.id === selectedVersionIds[1])?.versionNumber}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={onRunCompare} disabled={compareLoading} className="flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 bg-[#2a1810] text-white rounded text-[10px] font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50">
                {compareLoading ? <i className="ri-loader-4-line animate-spin text-xs" /> : <i className="ri-git-pull-request-line text-xs" />}
                Compare
              </button>
              <button onClick={onClearCompare} className="px-2 py-1.5 rounded border border-[#eceae6] text-[10px] font-inter text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer">
                <i className="ri-close-line text-xs" />
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[10px] text-[#7a7068] font-inter">Select two versions below to compare.</p>
        )}
      </div>

      {/* Compare result */}
      {compareResult && (
        <div className="p-2 rounded-lg border border-[#eceae6] bg-white space-y-2">
          <p className="text-[10px] font-inter font-semibold text-[#2a1810]">Comparison</p>
          <p className="text-[10px] text-[#7a7068] font-inter">{compareResult.summary}</p>
          <div className="grid grid-cols-2 gap-1 text-[9px] font-inter">
            {compareResult.addedLayers.length > 0 && <div className="text-emerald-600">+{compareResult.addedLayers.length} added</div>}
            {compareResult.removedLayers.length > 0 && <div className="text-red-600">-{compareResult.removedLayers.length} removed</div>}
            {compareResult.modifiedLayers.length > 0 && <div className="text-amber-600">~{compareResult.modifiedLayers.length} modified</div>}
            {compareResult.textChanges.length > 0 && <div className="text-blue-600">{compareResult.textChanges.length} text</div>}
            {compareResult.positionChanges.length > 0 && <div className="text-purple-600">{compareResult.positionChanges.length} position</div>}
            {compareResult.visibilityChanges.length > 0 && <div className="text-gray-600">{compareResult.visibilityChanges.length} visibility</div>}
          </div>
          {compareResult.qaScoreDelta !== undefined && (
            <div className={`text-[10px] font-inter font-semibold ${compareResult.qaScoreDelta >= 0 ? "text-emerald-600" : "text-red-600"}`}>
              QA score delta: {compareResult.qaScoreDelta >= 0 ? "+" : ""}{compareResult.qaScoreDelta}
            </div>
          )}
        </div>
      )}

      {/* Version list */}
      <div className="space-y-1.5">
        {versions.map((version) => {
          const isCurrent = version.versionNumber === currentVersionNumber;
          const qaScore = (version.qaSnapshotJson as Record<string, unknown>)?.originalScore as number | undefined;
          const modifiedCount = (version.modifiedLayersJson || []).length;
          const isSelected = selectedVersionIds && (selectedVersionIds[0] === version.id || selectedVersionIds[1] === version.id);

          return (
            <div
              key={version.id}
              className={`rounded-lg border p-2 transition-all ${isSelected ? "border-[#c45d3a]/30 bg-[#c45d3a]/5" : "border-[#eceae6] bg-white hover:border-[#c45d3a]/20"}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="w-6 h-6 flex items-center justify-center rounded-full bg-[#faf9f7] text-[#2a1810] text-[10px] font-garamond font-semibold">{version.versionNumber}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-inter font-semibold text-[#2a1810] truncate">{version.versionLabel || `Version ${version.versionNumber}`}</p>
                  <p className="text-[9px] text-[#7a7068] font-inter truncate">{version.changeSummary || "No description"}</p>
                </div>
                {isCurrent && (
                  <span className="px-1.5 py-0.5 rounded bg-[#c45d3a]/10 text-[#c45d3a] text-[9px] font-inter font-semibold shrink-0">Current</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[9px] text-[#7a7068] font-inter mb-1.5">
                {qaScore !== undefined && (
                  <span className={`inline-flex items-center gap-1 ${qaScore >= 80 ? "text-emerald-600" : qaScore >= 60 ? "text-amber-600" : "text-red-500"}`}>
                    <i className="ri-shield-check-line" /> QA {qaScore}
                  </span>
                )}
                {modifiedCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-600">
                    <i className="ri-edit-line" /> {modifiedCount} modified
                  </span>
                )}
                <span>{new Date(version.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-1">
                {/* Compare selection */}
                <button
                  onClick={() => {
                    if (!selectedVersionIds) {
                      onCompare(version.id, version.id);
                    } else if (selectedVersionIds[0] === version.id) {
                      onClearCompare();
                    } else if (selectedVersionIds[1] === version.id) {
                      onCompare(selectedVersionIds[0], selectedVersionIds[0]);
                    } else {
                      onCompare(selectedVersionIds[0], version.id);
                    }
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-[#eceae6] text-[9px] font-inter text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer"
                >
                  <i className="ri-git-pull-request-line text-[10px]" />
                  {selectedVersionIds?.includes(version.id) ? "Selected" : "Compare"}
                </button>
                {!isCurrent && (
                  <button
                    onClick={() => onRestore(version.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#eceae6] text-[9px] font-inter text-[#7a7068] hover:text-[#c45d3a] hover:bg-[#c45d3a]/5 transition-colors cursor-pointer"
                  >
                    <i className="ri-restart-line text-[10px]" />
                    Restore
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Provenance Panel ────────────────────────────────────────

function ProvenancePanel({
  instance,
  provenance,
  qaSnapshot,
  currentVersionNumber,
  versions,
}: {
  instance: CanvasTemplateInstance;
  provenance: Record<string, unknown> | undefined;
  qaSnapshot: Record<string, unknown> | undefined;
  currentVersionNumber: number;
  versions: CanvasInstanceVersion[];
}) {
  return (
    <div className="space-y-3">
      <div className="p-3 rounded-lg border border-[#eceae6] bg-white">
        <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-2">Source</h4>
        <div className="space-y-1.5 text-[10px] font-inter">
          <div className="flex justify-between"><span className="text-[#7a7068]">Template Family</span><span className="font-mono text-[#c45d3a]">{String(provenance?.sourceTemplateFamilyKey || "—")}</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">BDS</span><span className="font-mono text-[#c45d3a]">{String(provenance?.sourceBrandDesignSystemId || "—")}</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">Render Engine</span><span className="font-mono text-[#2a1810]">{String(provenance?.renderEngineVersion || "—")}</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">QA Engine</span><span className="font-mono text-[#2a1810]">{String(provenance?.qaEngineVersion || "—")}</span></div>
        </div>
      </div>

      <div className="p-3 rounded-lg border border-[#eceae6] bg-white">
        <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-2">Instance Identity</h4>
        <div className="space-y-1.5 text-[10px] font-inter">
          <div className="flex justify-between"><span className="text-[#7a7068]">Instance ID</span><span className="font-mono text-[#2a1810]">{instance.id}</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">Current Version</span><span className="font-mono text-[#2a1810]">v{currentVersionNumber}</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">Total Versions</span><span className="font-mono text-[#2a1810]">{versions.length}</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">Created</span><span className="text-[#2a1810]">{new Date(instance.createdAt).toLocaleString()}</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">Updated</span><span className="text-[#2a1810]">{new Date(instance.updatedAt).toLocaleString()}</span></div>
        </div>
      </div>

      <div className="p-3 rounded-lg border border-[#eceae6] bg-white">
        <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-2">Latest QA</h4>
        <div className="space-y-1.5 text-[10px] font-inter">
          <div className="flex justify-between"><span className="text-[#7a7068]">Baseline Score</span><span className={`font-mono ${(qaSnapshot?.originalScore as number) >= 80 ? "text-emerald-600" : (qaSnapshot?.originalScore as number) >= 60 ? "text-amber-600" : "text-red-500"}`}>{String(qaSnapshot?.originalScore || "—")}/100</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">Baseline Status</span><span className="font-mono text-[#2a1810]">{String(qaSnapshot?.originalStatus || "—")}</span></div>
          <div className="flex justify-between"><span className="text-[#7a7068]">Last QA Run</span><span className="text-[#2a1810]">{String(qaSnapshot?.runAt ? new Date(String(qaSnapshot.runAt)).toLocaleString() : "—")}</span></div>
        </div>
      </div>

      <div className="p-3 rounded-lg border border-[#eceae6] bg-white">
        <h4 className="text-[10px] font-inter font-semibold text-[#2a1810] uppercase tracking-wide mb-2">Generated Baseline Version</h4>
        <p className="text-[10px] text-[#7a7068] font-inter">Version 1 was created automatically when this instance was generated from the template family.</p>
      </div>
    </div>
  );
}

export default InstanceEditorPage;