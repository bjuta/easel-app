import { useState } from "react";
import type { ComponentType } from "react";
import {
  Wand2,
  Loader2,
  Trash2,
  Download,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Monitor,
  Square,
  RectangleHorizontal,
  RectangleVertical,
  Copy,
} from "lucide-react";
import type { EditorState } from "../page";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { useSupabaseMutation } from "@/hooks/useSupabaseMutation";
import type { FormatVariant } from "@/types/formatVariant";
import { supabase } from "@/lib/supabase";

const ASPECT_RATIOS: Record<string, { w: number; h: number; label: string; icon: ComponentType<any> }> = {
  feed: { w: 400, h: 400, label: "1:1 Feed", icon: Square },
  portrait: { w: 400, h: 500, label: "4:5 Portrait", icon: RectangleVertical },
  story: { w: 360, h: 640, label: "9:16 Story", icon: Smartphone },
  banner: { w: 640, h: 360, label: "16:9 Banner", icon: RectangleHorizontal },
  carousel: { w: 400, h: 400, label: "Carousel", icon: Copy },
};

/** Heuristic responsive rules: which composition works best per format */
const RESPONSIVE_RULES: Record<string, {
  compositionType: string;
  colorMode: string;
  typographyMode: string;
}> = {
  story: {
    compositionType: "hero_text_bottom",
    colorMode: "Image Full-Bleed",
    typographyMode: "Inter Bold",
  },
  banner: {
    compositionType: "editorial_split",
    colorMode: "Editorial Black",
    typographyMode: "Inter + Garamond",
  },
  portrait: {
    compositionType: "announcement_banner",
    colorMode: "Clean Editorial White",
    typographyMode: "Garamond + Inter",
  },
  feed: {
    compositionType: "centered_minimal",
    colorMode: "Clean Editorial White",
    typographyMode: "Mixed",
  },
};

const TARGET_FORMATS = ["story", "banner", "portrait", "feed"];

interface FormatVariantsPanelProps {
  state: EditorState;
  assetId: string | null;
  konvaExportApi?: { current: { getDataURL: (opts: { pixelRatio: number; mimeType: string; quality?: number }) => string | null } | null };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function FormatVariantsPanel({ state, assetId, konvaExportApi }: FormatVariantsPanelProps) {
  const {
    data: variants,
    loading,
    error,
    refresh: fetchVariants,
    setData: setVariants,
  } = useSupabaseQuery<FormatVariant>({
    table: "studio_format_variants",
    eq: assetId ? { parent_asset_id: parseInt(assetId, 10) } : undefined,
    orderColumn: "created_at",
    orderAscending: false,
    enabled: !!assetId,
  });

  const mutation = useSupabaseMutation("studio_format_variants");

  async function createVariant(
    variant: Omit<FormatVariant, "id" | "created_at" | "updated_at">
  ) {
    const { data: result, error: err } = await mutation.insert(variant);
    if (err) {
      console.error(err);
      return null;
    }
    const created = result?.[0] as FormatVariant | undefined;
    if (created) {
      setVariants((prev) => [created, ...prev]);
    }
    return created || null;
  }

  async function deleteVariant(id: number) {
    const { error: err } = await mutation.remove({ id });
    if (!err) {
      setVariants((prev) => prev.filter((v) => v.id !== id));
      return true;
    }
    return false;
  }
  const [generating, setGenerating] = useState(false);
  const [generatingFormat, setGeneratingFormat] = useState<string | null>(null);
  const [exportingId, setExportingId] = useState<number | null>(null);
  const [justGenerated, setJustGenerated] = useState<string | null>(null);

  async function handleGenerateVariant(targetFormat: string) {
    if (!assetId) {
      setJustGenerated("error-save-first");
      setTimeout(() => setJustGenerated(null), 3000);
      return;
    }
    setGenerating(true);
    setGeneratingFormat(targetFormat);

    // Apply responsive rules for this format
    const rules = RESPONSIVE_RULES[targetFormat] || RESPONSIVE_RULES.feed;

    // Build snapshot from current state with adjustments
    const snapshot: Record<string, unknown> = {
      headline: state.headline,
      subline: state.subline,
      cta: state.cta,
      metadata: state.metadata,
      templateFamily: state.templateFamily,
      colorMode: rules.colorMode,
      typographyMode: rules.typographyMode,
      format: targetFormat,
      imageUrl: state.imageUrl,
      imageRole: state.imageRole,
      logoPosition: state.logoPosition,
      density: state.density,
      titleScale: state.titleScale,
      imageScale: state.imageScale,
      greenUsage: state.greenUsage,
      cropZoom: state.cropZoom,
      focalX: state.focalX,
      focalY: state.focalY,
      entityType: state.entityType,
      primaryIntent: state.primaryIntent,
      compositionType: rules.compositionType,
      itemImages: state.itemImages,
    };

    // Generate a mini-preview data URL if Konva is available
    let previewUrl: string | null = null;
    if (konvaExportApi?.current?.getDataURL) {
      // Temporarily switch format for the preview
      const originalFormat = state.format;
      state.setFormat(targetFormat);
      state.setCompositionType(rules.compositionType);
      state.setColorMode(rules.colorMode);
      state.setTypographyMode(rules.typographyMode);

      // Allow a render cycle
      await new Promise((r) => setTimeout(r, 400));

      const result = konvaExportApi.current.getDataURL({
        pixelRatio: 1,
        mimeType: "image/png",
      });
      if (result) previewUrl = result;

      // Restore master state
      state.setFormat(originalFormat);
      fetchVariants();
    }

    await createVariant({
      parent_asset_id: parseInt(assetId),
      format: targetFormat,
      composition_type: rules.compositionType,
      snapshot,
      preview_url: previewUrl,
      created_by: null,
    });

    setGenerating(false);
    setGeneratingFormat(null);
    setJustGenerated(targetFormat);
    setTimeout(() => setJustGenerated(null), 2000);
  }

  async function handleGenerateAll() {
    for (const fmt of TARGET_FORMATS) {
      // Skip if already exists
      if (variants.some((v) => v.format === fmt)) continue;
      await handleGenerateVariant(fmt);
    }
  }

  function handleLoadVariant(variant: FormatVariant) {
    const s = variant.snapshot;
    if (typeof s.headline === "string") state.setHeadline(s.headline);
    if (typeof s.subline === "string") state.setSubline(s.subline);
    if (typeof s.cta === "string") state.setCta(s.cta);
    if (Array.isArray(s.metadata)) state.setMetadata(s.metadata as string[]);
    if (typeof s.compositionType === "string") state.setCompositionType(s.compositionType);
    if (typeof s.colorMode === "string") state.setColorMode(s.colorMode);
    if (typeof s.typographyMode === "string") state.setTypographyMode(s.typographyMode);
    if (typeof s.format === "string") state.setFormat(s.format);
    if (typeof s.imageUrl === "string") state.setImageUrl(s.imageUrl);
    if (typeof s.imageRole === "string") state.setImageRole(s.imageRole);
    if (typeof s.logoPosition === "string") state.setLogoPosition(s.logoPosition);
    if (typeof s.density === "string") state.setDensity(s.density);
    if (typeof s.titleScale === "string") state.setTitleScale(s.titleScale);
    if (typeof s.imageScale === "string") state.setImageScale(s.imageScale);
    if (typeof s.greenUsage === "string") state.setGreenUsage(s.greenUsage);
    if (typeof s.cropZoom === "number") state.setCropZoom(s.cropZoom);
    if (typeof s.focalX === "number") state.setFocalX(s.focalX);
    if (typeof s.focalY === "number") state.setFocalY(s.focalY);
  }

  async function handleExportVariant(variant: FormatVariant) {
    setExportingId(variant.id);

    // Build a temporary state object for export
    const s = variant.snapshot;
    const ar = ASPECT_RATIOS[variant.format] || ASPECT_RATIOS.feed;

    // Try to export using a hidden Konva stage approach
    // For now, export JSON + placeholder image
    const fileNameBase = `variant-${variant.format}-${Date.now()}`;

    // If we have a preview_url, download it
    if (variant.preview_url) {
      const link = document.createElement("a");
      link.download = `${fileNameBase}.png`;
      link.href = variant.preview_url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Fallback: export JSON snapshot
      const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.download = `${fileNameBase}.json`;
      link.href = URL.createObjectURL(blob);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    setExportingId(null);
  }

  const masterFormat = state.format;
  const missingFormats = TARGET_FORMATS.filter((f) => !variants.some((v) => v.format === f));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-1">
          Format Variants
        </h3>
        <p className="text-[11px] text-wk-metaGrey font-inter leading-relaxed">
          Generate responsive versions of this design for every social platform format.
        </p>
      </div>

      {!assetId && (
        <div className="px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-700 font-inter flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          Save this asset first to generate and persist format variants.
        </div>
      )}

      {error && (
        <div className="px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700 font-inter">
          {error}
        </div>
      )}

      {/* Quick Generate All */}
      {assetId && missingFormats.length > 0 && (
        <button
          onClick={handleGenerateAll}
          disabled={generating}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-wk-ink text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50"
        >
          {generating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Wand2 className="w-3.5 h-3.5" />
          )}
          Generate All Missing Formats ({missingFormats.length})
        </button>
      )}

      {/* Individual format generators */}
      <div className="grid grid-cols-2 gap-2">
        {TARGET_FORMATS.map((fmt) => {
          const spec = ASPECT_RATIOS[fmt];
          const exists = variants.some((v) => v.format === fmt);
          const isMaster = masterFormat === fmt;
          const Icon = spec.icon;
          return (
            <button
              key={fmt}
              onClick={() => !exists && handleGenerateVariant(fmt)}
              disabled={generating || exists}
              className={`relative flex flex-col items-center gap-1.5 px-3 py-3 rounded-lg border text-xs font-inter font-medium transition-all ${
                exists
                  ? "border-wk-green/30 bg-wk-green/5 text-wk-green cursor-default"
                  : isMaster
                  ? "border-wk-ink bg-wk-ink/5 text-wk-ink hover:bg-wk-ink/10"
                  : "border-wk-softGrey text-wk-metaGrey hover:border-wk-green/40 hover:text-wk-ink"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px]">{spec.label}</span>
              {exists && (
                <span className="absolute top-1 right-1">
                  <CheckCircle2 className="w-3 h-3 text-wk-green" />
                </span>
              )}
              {generatingFormat === fmt && (
                <span className="absolute top-1 right-1">
                  <Loader2 className="w-3 h-3 animate-spin text-wk-metaGrey" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {justGenerated === "error-save-first" && (
        <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-700 font-inter animate-pulse">
          Save the asset first to generate variants.
        </div>
      )}

      {/* Variants List */}
      <div className="border-t border-wk-softGrey pt-4">
        <h4 className="text-[11px] font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-3">
          Generated Variants ({variants.length})
        </h4>

        {loading && (
          <div className="flex items-center gap-2 text-xs text-wk-metaGrey font-inter py-4">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Loading variants...
          </div>
        )}

        {!loading && variants.length === 0 && (
          <div className="text-center py-6 text-wk-metaGrey text-xs font-inter">
            No variants yet. Click a format above to generate.
          </div>
        )}

        <div className="space-y-2">
          {variants.map((variant) => {
            const spec = ASPECT_RATIOS[variant.format] || ASPECT_RATIOS.feed;
            const Icon = spec.icon;
            const isMaster = masterFormat === variant.format;
            return (
              <div
                key={variant.id}
                className={`group flex items-center gap-3 p-2.5 rounded-lg border transition-all ${
                  isMaster
                    ? "border-wk-green/40 bg-wk-green/5"
                    : "border-wk-softGrey hover:border-wk-green/30"
                }`}
              >
                {/* Thumbnail or placeholder */}
                <div className="w-12 h-12 rounded-md bg-wk-softGrey/40 flex items-center justify-center shrink-0 overflow-hidden">
                  {variant.preview_url ? (
                    <img
                      src={variant.preview_url}
                      alt={variant.format}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Icon className="w-4 h-4 text-wk-metaGrey" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-inter font-medium text-wk-ink capitalize">
                      {variant.format}
                    </span>
                    {isMaster && (
                      <span className="text-[9px] px-1 py-0.5 rounded bg-wk-green/15 text-wk-green font-inter font-medium">
                        Master
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-wk-metaGrey font-inter truncate">
                    {spec.label} · {variant.composition_type?.replace(/_/g, " ")}
                  </div>
                  <div className="text-[9px] text-wk-metaGrey/70 font-inter">
                    {formatDate(variant.created_at)}
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleLoadVariant(variant)}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-wk-metaGrey hover:text-wk-ink hover:bg-wk-softGrey/40 transition-colors"
                    title="Load into editor"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleExportVariant(variant)}
                    disabled={exportingId === variant.id}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-wk-metaGrey hover:text-wk-green hover:bg-wk-green/10 transition-colors"
                    title="Export"
                  >
                    {exportingId === variant.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    onClick={() => deleteVariant(variant.id)}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-wk-metaGrey hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}