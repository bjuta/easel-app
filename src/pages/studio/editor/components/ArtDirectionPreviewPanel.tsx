import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArtDirectionService, CanvasInstanceService } from "@/lib/easel-api";
import type { PromotedTemplateFamily, RenderPreviewOutput } from "@/lib/easel-api/artDirection";
import CanvasBlueprintPreview from "@/components/feature/CanvasBlueprintPreview";

// ═══════════════════════════════════════════════════════════════
// Art Direction Templates Preview Panel v0.9
// Shows active promoted template families as previewable.
// Allows creating canvas instances via "Use in Editor".
// ═══════════════════════════════════════════════════════════════

interface ArtDirectionPreviewPanelProps {
  organizationId: string | number | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function ArtDirectionPreviewPanel({
  organizationId,
  isOpen,
  onClose,
}: ArtDirectionPreviewPanelProps) {
  const navigate = useNavigate();
  const [families, setFamilies] = useState<PromotedTemplateFamily[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFamily, setSelectedFamily] = useState<PromotedTemplateFamily | null>(null);
  const [preview, setPreview] = useState<RenderPreviewOutput | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [renderMode, setRenderMode] = useState<"wireframe" | "styled_preview">("styled_preview");
  const [formatTarget, setFormatTarget] = useState("instagram_square");
  const [highlightedLayerId, setHighlightedLayerId] = useState<string | null>(null);
  const [creatingInstance, setCreatingInstance] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !organizationId) return;
    setLoading(true);
    ArtDirectionService.listPromotedTemplateFamilies(String(organizationId), "active").then(({ data, error }) => {
      if (!error && data) setFamilies(data);
      setLoading(false);
    });
  }, [isOpen, organizationId]);

  useEffect(() => {
    if (!selectedFamily) { setPreview(null); setPreviewError(null); return; }
    loadPreview(selectedFamily, formatTarget, renderMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFamily, formatTarget, renderMode]);

  async function handleUseInEditor(family: PromotedTemplateFamily) {
    if (!organizationId) return;
    setCreatingInstance(true);
    setCreateError(null);
    const result = await CanvasInstanceService.createCanvasInstance(family.id, {
      organizationId: String(organizationId),
      brandId: family.brandId,
      brandDesignSystemId: family.brandDesignSystemId,
      formatTarget,
      instanceName: `${family.displayName} — ${formatTarget}`,
      sampleContent: {
        headline: "The Future of Creative Work",
        subline: "How art direction systems transform visual consistency at scale.",
        cta: "Explore Now",
      },
    });
    setCreatingInstance(false);
    if (result.error) {
      setCreateError(result.error);
    } else if (result.data?.instanceId) {
      onClose();
      navigate(`/studio/editor/instance/${result.data.instanceId}`);
    }
  }

  async function loadPreview(family: PromotedTemplateFamily, fmt: string, mode: "wireframe" | "styled_preview") {
    setPreviewLoading(true);
    setPreviewError(null);
    const result = await ArtDirectionService.renderTemplateFamilyPreview(family.id, {
      formatTarget: fmt,
      renderMode: mode,
      sampleContent: {
        headline: "The Future of Creative Work",
        subline: "How art direction systems transform visual consistency at scale.",
        cta: "Explore Now",
      },
    });
    setPreviewLoading(false);
    if (result.error) {
      setPreviewError(result.error);
    } else if (result.data) {
      setPreview(result.data);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-soft-grey flex flex-col shadow-xl">
        {/* Header */}
        <div className="p-4 border-b border-soft-grey flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 flex items-center justify-center rounded-md bg-[#c45d3a]">
              <i className="ri-compass-3-line text-white text-xs" />
            </div>
            <div>
              <h2 className="font-garamond text-base font-semibold text-ink-black">Art Direction Templates</h2>
              <p className="text-[10px] text-metadata-grey font-inter">Read-only preview. Active promoted families only.</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md border border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-soft-grey/20 transition-colors cursor-pointer shrink-0">
            <i className="ri-close-line text-sm" />
          </button>
        </div>

        {/* Read-only notice */}
        <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-start gap-2 shrink-0">
          <i className="ri-eye-line text-amber-600 shrink-0 mt-0.5 text-xs" />
          <p className="text-[10px] text-amber-700 font-inter">
            Previewing active template families from the art direction system. These cannot be inserted into the canvas editor in this version. Full canvas integration comes in a future patch.
          </p>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Family list */}
          <div className={`border-r border-soft-grey overflow-y-auto shrink-0 ${selectedFamily ? "w-48" : "w-full"}`}>
            {loading && (
              <div className="flex items-center justify-center py-10">
                <i className="ri-loader-4-line text-[#c45d3a] text-xl animate-spin" />
              </div>
            )}

            {!loading && families.length === 0 && (
              <div className="p-5 text-center">
                <div className="w-12 h-12 flex items-center justify-center rounded-full bg-soft-grey/20 mx-auto mb-3">
                  <i className="ri-layout-3-line text-metadata-grey text-lg" />
                </div>
                <p className="text-sm font-inter font-semibold text-ink-black mb-1">No active template families</p>
                <p className="text-xs text-metadata-grey font-inter mb-4">Activate promoted template families to see them here.</p>
                <Link
                  to="/studio/art-direction/promoted-template-families"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2a1810] text-white text-xs font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
                >
                  <i className="ri-flashlight-line text-xs" />
                  Activate Families
                </Link>
              </div>
            )}

            {!loading && families.length > 0 && (
              <div className="p-2 space-y-1">
                {families.map((family) => (
                  <button
                    key={family.id}
                    onClick={() => setSelectedFamily(family)}
                    className={`w-full text-left p-2.5 rounded-lg transition-colors cursor-pointer ${selectedFamily?.id === family.id ? "bg-[#2a1810] text-white" : "hover:bg-soft-grey/20 text-ink-black"}`}
                  >
                    <p className="font-inter font-semibold text-xs truncate">{family.displayName}</p>
                    <p className={`text-[9px] font-inter mt-0.5 truncate ${selectedFamily?.id === family.id ? "text-white/60" : "text-metadata-grey"}`}>{family.surface} · {family.intent}</p>
                    {family.formatTargets?.length > 0 && (
                      <p className={`text-[9px] font-mono mt-0.5 truncate ${selectedFamily?.id === family.id ? "text-white/40" : "text-metadata-grey/60"}`}>{family.formatTargets[0]}</p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Preview area */}
          {selectedFamily && (
            <div className="flex-1 overflow-y-auto flex flex-col p-4 gap-4 min-w-0">
              {/* Controls */}
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={formatTarget}
                  onChange={(e) => setFormatTarget(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none cursor-pointer"
                >
                  {(selectedFamily.formatTargets?.length ? selectedFamily.formatTargets : ["instagram_square", "instagram_story", "facebook_feed"]).map((f) => (
                    <option key={f} value={f}>{f.replace(/_/g, " ")}</option>
                  ))}
                </select>
                <div className="flex items-center gap-1 bg-white rounded-lg border border-soft-grey p-0.5">
                  {(["styled_preview", "wireframe"] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setRenderMode(mode)}
                      className={`px-2 py-1 rounded text-[10px] font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${renderMode === mode ? "bg-ink-black text-white" : "text-metadata-grey hover:text-ink-black"}`}
                    >
                      {mode === "styled_preview" ? "Styled" : "Wireframe"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preview render */}
              {previewLoading && (
                <div className="flex items-center justify-center py-12">
                  <i className="ri-loader-4-line text-[#c45d3a] text-xl animate-spin" />
                </div>
              )}

              {previewError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2">
                  <i className="ri-error-warning-line text-red-500 shrink-0" />
                  <div>
                    <p className="text-xs font-inter font-semibold text-red-800">Preview failed</p>
                    <p className="text-[10px] text-red-700">{previewError}</p>
                  </div>
                </div>
              )}

              {!previewLoading && preview && (
                <>
                  <div className="flex justify-center">
                    <CanvasBlueprintPreview
                      canvasDocument={preview.canvasDocument}
                      renderMode={preview.renderMode}
                      displayWidth={340}
                      showSafeZones
                      showLabels={renderMode === "wireframe"}
                      onLayerHover={setHighlightedLayerId}
                      highlightedLayerId={highlightedLayerId}
                    />
                  </div>

                  {/* Warnings */}
                  {preview.warnings.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                      <p className="text-[10px] font-inter font-semibold text-amber-800 mb-1.5">Warnings ({preview.warnings.length})</p>
                      <ul className="space-y-1">
                        {preview.warnings.map((w, i) => (
                          <li key={i} className="flex items-start gap-1 text-[10px] text-amber-700 font-inter">
                            <i className="ri-alert-line shrink-0 mt-0.5 text-[10px]" />
                            {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Quality gates summary */}
                  {preview.qualityGateResults.length > 0 && (
                    <div>
                      <p className="text-[10px] font-inter font-semibold text-ink-black mb-2">Quality Gates</p>
                      <div className="space-y-1">
                        {preview.qualityGateResults.slice(0, 5).map((gate, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <i className={`${gate.passed ? "ri-checkbox-circle-line text-emerald-500" : gate.severity === "must" ? "ri-error-warning-line text-red-500" : "ri-alert-line text-amber-500"} text-xs shrink-0`} />
                            <p className="text-[10px] font-inter text-metadata-grey truncate">{gate.rule}</p>
                          </div>
                        ))}
                        {preview.qualityGateResults.length > 5 && (
                          <p className="text-[9px] text-metadata-grey font-inter pl-5">+{preview.qualityGateResults.length - 5} more gates</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Layer inspector */}
                  <div>
                    <p className="text-[10px] font-inter font-semibold text-ink-black mb-2">Layers ({preview.canvasDocument.layers.length})</p>
                    <div className="space-y-1">
                      {preview.canvasDocument.layers.map((layer) => (
                        <div
                          key={layer.id}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${highlightedLayerId === layer.id ? "bg-[#c45d3a]/10 border border-[#c45d3a]/20" : "hover:bg-soft-grey/20"}`}
                          onMouseEnter={() => setHighlightedLayerId(layer.id)}
                          onMouseLeave={() => setHighlightedLayerId(null)}
                        >
                          <span className="text-[9px] font-inter font-medium px-1 py-0.5 rounded bg-soft-grey/30 text-metadata-grey">{layer.type}</span>
                          <span className="text-[10px] font-inter font-semibold text-ink-black">{layer.id}</span>
                          <span className="text-[10px] text-metadata-grey font-inter">({layer.role})</span>
                          {layer.required && <span className="ml-auto text-[9px] text-red-600 font-inter">req</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {createError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2">
                  <i className="ri-error-warning-line text-red-500 text-xs shrink-0 mt-0.5" />
                  <p className="text-[10px] text-red-700 font-inter">{createError}</p>
                </div>
              )}

              <div className="mt-auto pt-4 border-t border-soft-grey">
                <div className="flex items-center gap-2">
                  {selectedFamily && (
                    <button
                      onClick={() => handleUseInEditor(selectedFamily)}
                      disabled={creatingInstance}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2a1810] text-white rounded-lg text-xs font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {creatingInstance ? <i className="ri-loader-4-line animate-spin text-xs" /> : <i className="ri-edit-box-line text-xs" />}
                      {creatingInstance ? "Creating…" : "Use in Editor"}
                    </button>
                  )}
                  <Link
                    to="/studio/art-direction/promoted-template-families"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 text-xs text-metadata-grey font-inter hover:text-ink-black transition-colors"
                  >
                    <i className="ri-external-link-line text-xs" />
                    Manage families
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}