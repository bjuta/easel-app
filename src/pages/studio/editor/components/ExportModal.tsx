import { useState, useCallback } from "react";
import {
  X,
  Download,
  FileImage,
  FileCode,
  FileText,
  Smartphone,
  Monitor,
  Share2,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import type { EditorState } from "../page";
import { rasterizeAsset, triggerDownload } from "@/lib/assetExport";
import { ExportService } from "@/lib/easel-api/exports";
import { easelApiConfig } from "@/lib/easel-api/config";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  editorState: EditorState;
  assetTitle?: string;
}

const PLATFORMS = [
  { key: "instagram", label: "Instagram", formats: ["feed", "portrait", "story"] },
  { key: "twitter", label: "Twitter/X", formats: ["feed"] },
  { key: "tiktok", label: "TikTok", formats: ["portrait", "story"] },
  { key: "linkedin", label: "LinkedIn", formats: ["feed", "portrait"] },
];

const FORMAT_LABELS: Record<string, string> = {
  feed: "1:1 Feed",
  portrait: "4:5 Portrait",
  story: "9:16 Story",
};

const ASPECT_RATIOS: Record<string, { w: number; h: number }> = {
  feed: { w: 400, h: 400 },
  portrait: { w: 400, h: 500 },
  story: { w: 360, h: 640 },
  banner: { w: 640, h: 360 },
  carousel: { w: 400, h: 400 },
};

export default function ExportModal({
  isOpen,
  onClose,
  editorState,
  assetTitle,
}: ExportModalProps) {
  const { getLogoLight, getLogoDark, organizationId } = useBrandConfig();
  const { canRemoveWatermark } = useSubscription(organizationId);
  const isLight = editorState.colorMode === "Clean Editorial White" || editorState.colorMode === "Object Gallery" || editorState.colorMode === "Paper";
  const logoUrl = isLight ? getLogoDark() : getLogoLight();
  const [selectedPlatform, setSelectedPlatform] = useState("instagram");
  const [selectedFormats, setSelectedFormats] = useState<string[]>(["feed"]);
  const [imageFormat, setImageFormat] = useState<"png" | "jpg" | "pdf">("png");
  const [resolution, setResolution] = useState<"1x" | "2x" | "3x">("2x");
  const [includeJson, setIncludeJson] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const pixelRatio = resolution === "1x" ? 1 : resolution === "2x" ? 2 : 3;

  const toggleFormat = useCallback(
    (fmt: string) => {
      setSelectedFormats((prev) =>
        prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]
      );
    },
    []
  );

  async function doLocalExport() {
    for (const fmt of selectedFormats) {
      try {
        const mimeType = imageFormat === "jpg" ? "image/jpeg" : "image/png";
        const dataUrl = await rasterizeAsset({
          headline: editorState.headline,
          subline: editorState.subline,
          cta: editorState.cta,
          metadata: editorState.metadata,
          compositionType: editorState.compositionType,
          colorMode: editorState.colorMode,
          typographyMode: editorState.typographyMode,
          format: fmt,
          imageUrl: editorState.imageUrl,
          imageRole: editorState.imageRole,
          focalX: editorState.focalX,
          focalY: editorState.focalY,
          cropZoom: editorState.cropZoom,
          logoUrl,
          entityType: editorState.entityType,
          primaryIntent: editorState.primaryIntent,
          pixelRatio,
          mimeType,
          quality: imageFormat === "jpg" ? 0.92 : 1,
          canRemoveWatermark,
        });

        const ext = imageFormat === "pdf" ? "png" : imageFormat;
        const fileNameBase = `${assetTitle || "easel-asset"}-${fmt}-${Date.now()}`;
        triggerDownload(dataUrl, `${fileNameBase}.${ext}`);
      } catch (e) {
        console.error("Export failed:", e);
      }
    }
  }

  async function handleHttpExport() {
    const format = imageFormat === "pdf" ? "pdf" : imageFormat;
    setExportStatus("Export queued");
    const createRes = await ExportService.createExportJob({
      organizationId: organizationId || "unknown",
      sourceType: "editor",
      format,
      options: {
        scale: pixelRatio,
        includeSafeZones: false,
        quality: imageFormat === "jpg" ? 0.92 : 1,
      },
      metadata: {
        selectedFormats,
        templateFamily: editorState.templateFamily,
      },
    });

    if (!createRes.data) {
      setExportError(createRes.error || "Could not create export job.");
      throw new Error(createRes.error || "Could not create export job.");
    }

    const jobId = createRes.data.id;
    const startedAt = Date.now();

    while (true) {
      const jobRes = await ExportService.getExportJob(jobId);
      if (!jobRes.data) {
        throw new Error(jobRes.error || "Could not load export status.");
      }

      if (jobRes.data.status === "queued") {
        setExportStatus("Export queued");
        if (jobRes.data.progress === 0 && Date.now() - startedAt > 30_000) {
          throw new Error("Export worker did not pick up this job. Try again or use local export.");
        }
      }

      if (jobRes.data.status === "running") {
        setExportStatus("Preparing export");
      }

      if (jobRes.data.status === "failed" || jobRes.data.status === "cancelled") {
        throw new Error("Export failed. Try again or use local export.");
      }

      if (jobRes.data.status === "completed") {
        const dlRes = await ExportService.getExportDownloadUrl(jobId);
        if (!dlRes.data?.downloadUrl) {
          throw new Error(dlRes.error || "Could not load download URL.");
        }
        setExportStatus("Export ready");
        window.open(dlRes.data.downloadUrl, "_blank", "noopener,noreferrer");
        break;
      }

      await new Promise((r) => setTimeout(r, 1200));
    }
  }

  async function handleExport() {
    setExporting(true);
    setExportError(null);
    setExportStatus(null);

    try {
      if (easelApiConfig.isExportRenderingHttp) {
        await handleHttpExport();
      } else {
        await doLocalExport();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "HTTP export unavailable";
      setExportError(message);
      setExportStatus("Export failed");
    }

    if (includeJson) {
      const snapshot = {
        headline: editorState.headline,
        subline: editorState.subline,
        cta: editorState.cta,
        metadata: editorState.metadata,
        templateFamily: editorState.templateFamily,
        colorMode: editorState.colorMode,
        typographyMode: editorState.typographyMode,
        format: editorState.format,
        imageUrl: editorState.imageUrl,
        imageRole: editorState.imageRole,
        entityType: editorState.entityType,
        primaryIntent: editorState.primaryIntent,
        logoPosition: editorState.logoPosition,
        density: editorState.density,
        titleScale: editorState.titleScale,
        imageScale: editorState.imageScale,
        greenUsage: editorState.greenUsage,
        cropZoom: editorState.cropZoom,
        focalX: editorState.focalX,
        focalY: editorState.focalY,
        exportedAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
        type: "application/json",
      });
      const link = document.createElement("a");
      link.download = `${assetTitle || "easel-asset"}-${Date.now()}.json`;
      link.href = URL.createObjectURL(blob);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    setExporting(false);
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  }

  if (!isOpen) return null;

  const platform = PLATFORMS.find((p) => p.key === selectedPlatform);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[95vh] flex flex-col overflow-hidden mx-2 sm:mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-soft-grey shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-paper flex items-center justify-center">
              <Download className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h2 className="font-garamond text-lg font-semibold text-ink-black">
                Export Asset
              </h2>
              <p className="text-xs text-metadata-grey font-inter">
                Download in your preferred format and platform size
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Platform */}
          <div>
            <label className="text-xs font-inter font-medium text-metadata-grey uppercase tracking-wider mb-3 block">
              Platform
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PLATFORMS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => {
                    setSelectedPlatform(p.key);
                    setSelectedFormats([p.formats[0]]);
                  }}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-inter font-medium transition-all ${
                    selectedPlatform === p.key
                      ? "border-easel-green bg-easel-green/5 text-ink-black"
                      : "border-soft-grey text-metadata-grey hover:border-deep-charcoal/30 hover:text-ink-black"
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Formats */}
          <div>
            <label className="text-xs font-inter font-medium text-metadata-grey uppercase tracking-wider mb-3 block">
              Aspect Ratios
            </label>
            <div className="flex gap-2">
              {platform?.formats.map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => toggleFormat(fmt)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-inter transition-all ${
                    selectedFormats.includes(fmt)
                      ? "border-easel-green bg-easel-green/5 text-ink-black"
                      : "border-soft-grey text-metadata-grey hover:border-deep-charcoal/30"
                  }`}
                >
                  {fmt === "feed" ? (
                    <Monitor className="w-3.5 h-3.5" />
                  ) : (
                    <Smartphone className="w-3.5 h-3.5" />
                  )}
                  {FORMAT_LABELS[fmt]}
                </button>
              ))}
            </div>
          </div>

          {/* Image format */}
          <div>
            <label className="text-xs font-inter font-medium text-metadata-grey uppercase tracking-wider mb-3 block">
              Image Format
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setImageFormat("png")}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-inter transition-all ${
                  imageFormat === "png"
                    ? "border-easel-green bg-easel-green/5 text-ink-black"
                    : "border-soft-grey text-metadata-grey hover:border-deep-charcoal/30"
                }`}
              >
                <FileImage className="w-3.5 h-3.5" />
                PNG (Lossless)
              </button>
              <button
                onClick={() => setImageFormat("jpg")}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-inter transition-all ${
                  imageFormat === "jpg"
                    ? "border-easel-green bg-easel-green/5 text-ink-black"
                    : "border-soft-grey text-metadata-grey hover:border-deep-charcoal/30"
                }`}
              >
                <FileImage className="w-3.5 h-3.5" />
                JPG (Compressed)
              </button>
              <button
                onClick={() => setImageFormat("pdf")}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-inter transition-all ${
                  imageFormat === "pdf"
                    ? "border-easel-green bg-easel-green/5 text-ink-black"
                    : "border-soft-grey text-metadata-grey hover:border-deep-charcoal/30"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                PDF
              </button>
            </div>
          </div>

          {/* Resolution */}
          <div>
            <label className="text-xs font-inter font-medium text-metadata-grey uppercase tracking-wider mb-3 block">
              Resolution
            </label>
            <div className="flex gap-2">
              {(["1x", "2x", "3x"] as const).map((res) => (
                <button
                  key={res}
                  onClick={() => setResolution(res)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-inter transition-all ${
                    resolution === res
                      ? "border-easel-green bg-easel-green/5 text-ink-black"
                      : "border-soft-grey text-metadata-grey hover:border-deep-charcoal/30"
                  }`}
                >
                  {res === "1x" ? "Standard" : res === "2x" ? "Retina" : "Print"}
                  <span className="text-[10px] text-metadata-grey/70 ml-0.5">
                    {res}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* JSON export */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIncludeJson(!includeJson)}
              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                includeJson
                  ? "bg-easel-green border-easel-green"
                  : "border-soft-grey"
              }`}
            >
              {includeJson && <CheckCircle2 className="w-3 h-3 text-white" />}
            </button>
            <label
              className="text-xs font-inter text-ink-black cursor-pointer"
              onClick={() => setIncludeJson(!includeJson)}
            >
              <FileCode className="w-3.5 h-3.5 inline mr-1 text-metadata-grey" />
              Include JSON snapshot
            </label>
          </div>

          {/* Export status */}
          {exportStatus && (
            <div className="p-3 bg-paper rounded-lg border border-soft-grey">
              <p className="text-[11px] text-ink-black font-inter">{exportStatus}</p>
              {exportError && (
                <>
                  <p className="text-[11px] text-red-600 font-inter mt-1">{exportError}</p>
                  {easelApiConfig.isExportRenderingHttp && (
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => void doLocalExport()} className="px-2 py-1 rounded border border-soft-grey text-[11px]">Use local export</button>
                      <button onClick={() => void handleExport()} className="px-2 py-1 rounded border border-soft-grey text-[11px]">Retry</button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Preview note */}
          <div className="p-3 bg-paper rounded-lg border border-soft-grey">
            <p className="text-[11px] text-metadata-grey font-inter">
              Will export{" "}
              <strong className="text-ink-black">
                {selectedFormats.length}
              </strong>{" "}
              format{selectedFormats.length > 1 ? "s" : ""} at{" "}
              <strong className="text-ink-black">{resolution}</strong> resolution
              ({imageFormat.toUpperCase()}).{" "}
                  {includeJson && " JSON metadata included."}
            </p>
            {editorState.animation.enabled && editorState.animation.presetId && (
              <div className="mt-2 pt-2 border-t border-soft-grey">
                <p className="text-[11px] text-amber-700">
                  <strong>Animation note:</strong> Export captures the current canvas frame. To export the full animation, scrub the timeline to your desired frame before exporting.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-soft-grey flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={exporting || selectedFormats.length === 0}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-inter font-medium transition-all ${
              exported
                ? "bg-easel-green text-white"
                : "bg-ink-black text-white hover:bg-soft-black"
            } disabled:opacity-50`}
          >
            {exporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Exporting...
              </>
            ) : exported ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Exported!
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                Export {selectedFormats.length > 0 && `(${selectedFormats.length})`}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}