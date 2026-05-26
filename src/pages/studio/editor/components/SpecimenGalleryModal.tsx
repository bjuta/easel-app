import { useState, useMemo, useCallback } from "react";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useApprovedSpecimens, disciplineToSchoolKey, getSchoolNameForDiscipline } from "../hooks/useApprovedSpecimens";
import { useSubscription } from "@/hooks/useSubscription";
import { rasterizeAsset, triggerDownload } from "@/lib/assetExport";
import SCHOOL_ATOMS, { getCompositionForSchool, getCompositionFromImageryAtoms } from "@/pages/studio/admin/design-library/lib/schoolAtoms";
import type { EditorState } from "../page";
import {
  X,
  Search,
  Grid3X3,
  List,
  ArrowRight,
  Download,
  Loader2,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ImageIcon,
} from "lucide-react";

interface SpecimenGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: EditorState;
}

const SCHOOL_TO_COLOR_MODE: Record<string, string> = {
  swiss: "Clean Editorial White",
  minimal_product: "Clean Editorial White",
  japanese_minimal: "Clean Editorial White",
  corporate_systematic: "Clean Editorial White",
  information_design: "Clean Editorial White",
  letterpress_hand_set: "Clean Editorial White",
  bauhaus: "Paper",
  modernist_poster: "Paper",
  midcentury_modern: "Paper",
  memphis_postmodern: "Paper",
  folk_vernacular: "Paper",
  craft_artisan: "Paper",
  editorial_magazine: "Paper",
  organic_expressive: "Vibrant Portrait Field",
  luxury_fashion_editorial: "Vibrant Portrait Field",
  brutalist_web: "Editorial Black",
  anti_design_diy: "Editorial Black",
  y2k_futurist: "Editorial Black",
  streetwear_graphic: "Editorial Black",
  tactical_utility: "Editorial Black",
};

function atomsToRecord(atoms: Array<{ axis: string; value: string }>): Record<string, string> {
  const record: Record<string, string> = {};
  atoms.forEach((a) => {
    if (a.axis && a.value) record[a.axis] = a.value;
  });
  return record;
}

function extractFormat(fmt: string | null): string {
  if (!fmt) return "feed";
  const colonIdx = fmt.indexOf(":");
  if (colonIdx >= 0) return fmt.slice(colonIdx + 1);
  return fmt;
}

export default function SpecimenGalleryModal({ isOpen, onClose, state }: SpecimenGalleryModalProps) {
  const { organizationId, getLogoLight, getLogoDark } = useBrandConfig();
  const { specimens, disciplines, loading, error } = useApprovedSpecimens();
  const { canRemoveWatermark } = useSubscription(organizationId);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [justPushedId, setJustPushedId] = useState<string | null>(null);
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>("all");

  const isLight = (colorMode: string) =>
    colorMode === "Clean Editorial White" || colorMode === "Object Gallery" || colorMode === "Paper";

  const filteredSpecimens = useMemo(() => {
    let list = specimens;
    if (selectedDiscipline !== "all") {
      list = list.filter((s) => s.primaryDiscipline === selectedDiscipline);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.primaryDiscipline.toLowerCase().includes(q) ||
          s.atoms.some((a) => a.value.toLowerCase().includes(q))
      );
    }
    return list;
  }, [specimens, searchQuery, selectedDiscipline]);

  const disciplineOptions = useMemo(() => {
    return [
      { key: "all", label: "All Disciplines", count: specimens.length },
      ...disciplines.map((d) => ({
        key: d.discipline,
        label: d.schoolName || d.discipline,
        count: d.specimens.length,
      })),
    ];
  }, [disciplines, specimens.length]);

  const handlePushSpecimen = useCallback(
    (specimen: (typeof specimens)[0]) => {
      const schoolKey = disciplineToSchoolKey(specimen.primaryDiscipline) || "swiss";
      state.setDesignSchool(schoolKey);
      state.setSpecimenMode(true);
      state.setSelectedSpecimenId(specimen.id);
      state.setSelectedSpecimenAtoms(atomsToRecord(specimen.atoms));
      state.setSpecimenSeed(1);

      // Extract imagery atoms from specimen for smart composition detection
      const imageryAtoms = specimen.atoms
        .filter((a) => a.axis === "imagery")
        .map((a) => a.value);

      // Smart image-type detection: imagery atoms → composition override
      const imageryComposition = getCompositionFromImageryAtoms(imageryAtoms, schoolKey);

      const targetComp = imageryComposition || specimen.layoutFamily || getCompositionForSchool(schoolKey);
      state.setCompositionType(targetComp);

      if (!state.headline || state.headline === "The Future of Remote Collaboration") {
        state.setHeadline(specimen.title);
      }

      const colorMode = SCHOOL_TO_COLOR_MODE[schoolKey] || "Clean Editorial White";
      state.setColorMode(colorMode);

      const fmt = extractFormat(specimen.format);
      state.setFormat(fmt);
      state.setOutputFormat(fmt);

      setJustPushedId(specimen.id);
      setTimeout(() => setJustPushedId(null), 1500);
      onClose();
    },
    [state, onClose]
  );

  const handleExportSpecimen = useCallback(
    async (specimen: (typeof specimens)[0]) => {
      setExportingId(specimen.id);
      setExportError(null);

      try {
        const schoolKey = disciplineToSchoolKey(specimen.primaryDiscipline) || "swiss";
        const colorMode = SCHOOL_TO_COLOR_MODE[schoolKey] || "Clean Editorial White";
        const logoUrl = isLight(colorMode) ? getLogoDark() : getLogoLight();
        const compositionType = specimen.layoutFamily || getCompositionForSchool(schoolKey);
        const fmt = extractFormat(specimen.format);

        const dataUrl = await rasterizeAsset({
          headline: specimen.title,
          subline: "",
          cta: "Learn more",
          metadata: [],
          compositionType,
          colorMode,
          typographyMode: "Mixed",
          format: fmt,
          imageUrl: "",
          imageRole: "Hero",
          focalX: 50,
          focalY: 50,
          cropZoom: 100,
          logoUrl,
          entityType: specimen.primaryDiscipline,
          primaryIntent: "Introduce",
          pixelRatio: 3,
          mimeType: "image/png",
          canRemoveWatermark,
        });

        const safeTitle = specimen.title.replace(/[^a-z0-9]/gi, "_").substring(0, 40);
        triggerDownload(dataUrl, `${safeTitle}_${fmt}_${Date.now()}.png`);
      } catch (err) {
        setExportError(err instanceof Error ? err.message : "Export failed");
      } finally {
        setExportingId(null);
      }
    },
    [getLogoDark, getLogoLight, canRemoveWatermark]
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-soft-grey shrink-0">
          <div>
            <h2 className="font-garamond text-lg font-semibold text-ink-black">
              Specimen Gallery
            </h2>
            <p className="text-xs text-metadata-grey font-inter mt-0.5">
              Browse all approved specimens — push to editor or export at full resolution
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-soft-grey bg-paper/50 shrink-0 flex-wrap">
          {/* Search */}
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, discipline, or atom..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
          </div>

          {/* Discipline filter */}
          <select
            value={selectedDiscipline}
            onChange={(e) => setSelectedDiscipline(e.target.value)}
            className="px-3 py-2 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
          >
            {disciplineOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label} ({opt.count})
              </option>
            ))}
          </select>

          {/* View toggle */}
          <div className="flex border border-soft-grey rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode("grid")}
              className={`px-2.5 py-2 transition-colors ${
                viewMode === "grid" ? "bg-ink-black text-white" : "bg-white text-metadata-grey hover:text-ink-black"
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`px-2.5 py-2 transition-colors ${
                viewMode === "list" ? "bg-ink-black text-white" : "bg-white text-metadata-grey hover:text-ink-black"
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Export error */}
        {exportError && (
          <div className="mx-5 mt-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-inter flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-3.5 h-3.5" />
            {exportError}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-easel-green animate-spin mb-2" />
              <p className="text-xs text-metadata-grey font-inter">Loading specimens…</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12">
              <AlertTriangle className="w-6 h-6 text-red-400 mb-2" />
              <p className="text-xs text-red-600 font-inter">{error}</p>
            </div>
          ) : filteredSpecimens.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Layers className="w-8 h-8 text-metadata-grey/40 mb-2" />
              <p className="text-xs text-metadata-grey font-inter">
                {searchQuery || selectedDiscipline !== "all"
                  ? "No specimens match your filters."
                  : "No approved specimens yet — run the review workflow first."}
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSpecimens.map((sp) => (
                <SpecimenCard
                  key={sp.id}
                  specimen={sp}
                  isPushed={state.selectedSpecimenId === sp.id}
                  justPushed={justPushedId === sp.id}
                  isExporting={exportingId === sp.id}
                  onPush={() => handlePushSpecimen(sp)}
                  onExport={() => handleExportSpecimen(sp)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredSpecimens.map((sp) => (
                <SpecimenRow
                  key={sp.id}
                  specimen={sp}
                  isPushed={state.selectedSpecimenId === sp.id}
                  justPushed={justPushedId === sp.id}
                  isExporting={exportingId === sp.id}
                  onPush={() => handlePushSpecimen(sp)}
                  onExport={() => handleExportSpecimen(sp)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-soft-grey bg-paper/50 shrink-0 flex items-center justify-between">
          <p className="text-[11px] text-metadata-grey font-inter">
            {filteredSpecimens.length} specimen{filteredSpecimens.length !== 1 ? "s" : ""} available
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Grid Card ─────────────────────────────────────────────── */

function SpecimenCard({
  specimen,
  isPushed,
  justPushed,
  isExporting,
  onPush,
  onExport,
}: {
  specimen: (typeof useApprovedSpecimens extends () => infer R ? R : never)["specimens"][0];
  isPushed: boolean;
  justPushed: boolean;
  isExporting: boolean;
  onPush: () => void;
  onExport: () => void;
}) {
  const schoolKey = disciplineToSchoolKey(specimen.primaryDiscipline) || "swiss";
  const schoolName = getSchoolNameForDiscipline(specimen.primaryDiscipline);
  const palette = SCHOOL_ATOMS[schoolKey]?.palette.slice(0, 5) || [];
  const fmt = extractFormat(specimen.format);

  return (
    <div
      className={`rounded-lg border overflow-hidden transition-all ${
        isPushed
          ? "border-easel-green bg-easel-green/5"
          : "border-soft-grey bg-white hover:border-easel-green/30"
      }`}
    >
      {/* Preview */}
      <div className="aspect-[4/3] bg-paper/50 relative overflow-hidden">
        {specimen.previewUrl ? (
          <img
            src={specimen.previewUrl}
            alt={specimen.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Layers className="w-8 h-8 text-metadata-grey/30" />
          </div>
        )}
        {isPushed && (
          <div className="absolute top-2 left-2 bg-easel-green text-white text-[10px] font-inter font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Active
          </div>
        )}
        {justPushed && (
          <div className="absolute inset-0 bg-easel-green/10 flex items-center justify-center animate-pulse">
            <span className="bg-white rounded-full px-3 py-1 text-xs font-inter font-medium text-easel-green shadow-sm">
              Pushed to editor
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="text-xs font-inter font-semibold text-ink-black truncate mb-1">
          {specimen.title}
        </h3>
        <div className="flex items-center gap-1.5 flex-wrap mb-2">
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-soft-grey/40 text-metadata-grey font-inter">
            {schoolName}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-soft-grey/40 text-metadata-grey font-inter uppercase">
            {fmt}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-soft-grey/40 text-metadata-grey font-inter">
            {specimen.atoms.length} atoms
          </span>
        </div>
        <div className="flex gap-1 mb-3">
          {palette.map((hex, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-full border border-soft-grey/60"
              style={{ backgroundColor: hex }}
              title={hex}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={onPush}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-inter font-medium transition-colors whitespace-nowrap ${
              isPushed
                ? "bg-easel-green text-white"
                : "border border-soft-grey text-metadata-grey hover:text-ink-black hover:border-easel-green/40 hover:bg-easel-green/5"
            }`}
          >
            {isPushed ? (
              <>
                <CheckCircle2 className="w-3 h-3" />
                In Editor
              </>
            ) : (
              <>
                <ArrowRight className="w-3 h-3" />
                Push to Editor
              </>
            )}
          </button>
          <button
            onClick={onExport}
            disabled={isExporting}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-inter font-medium border border-soft-grey text-metadata-grey hover:text-ink-black hover:border-easel-green/40 hover:bg-easel-green/5 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Download className="w-3 h-3" />
            )}
            {isExporting ? "Exporting…" : "Export"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── List Row ──────────────────────────────────────────────── */

function SpecimenRow({
  specimen,
  isPushed,
  justPushed,
  isExporting,
  onPush,
  onExport,
}: {
  specimen: (typeof useApprovedSpecimens extends () => infer R ? R : never)["specimens"][0];
  isPushed: boolean;
  justPushed: boolean;
  isExporting: boolean;
  onPush: () => void;
  onExport: () => void;
}) {
  const schoolName = getSchoolNameForDiscipline(specimen.primaryDiscipline);
  const fmt = extractFormat(specimen.format);

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
        isPushed
          ? "border-easel-green bg-easel-green/5"
          : "border-soft-grey bg-white hover:border-easel-green/30"
      }`}
    >
      {/* Thumbnail */}
      <div className="w-14 h-14 rounded bg-paper/50 overflow-hidden shrink-0 flex items-center justify-center border border-soft-grey">
        {specimen.previewUrl ? (
          <img src={specimen.previewUrl} alt={specimen.title} className="w-full h-full object-cover" />
        ) : (
          <ImageIcon className="w-4 h-4 text-metadata-grey/40" />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h3 className="text-xs font-inter font-semibold text-ink-black truncate">
          {specimen.title}
        </h3>
        <div className="flex items-center gap-1.5 flex-wrap mt-1">
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-soft-grey/40 text-metadata-grey font-inter">
            {schoolName}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-soft-grey/40 text-metadata-grey font-inter uppercase">
            {fmt}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-soft-grey/40 text-metadata-grey font-inter">
            {specimen.atoms.length} atoms
          </span>
          {isPushed && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-easel-green/10 text-easel-green font-inter font-medium">
              Active
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {justPushed && (
          <span className="text-[10px] font-inter text-easel-green font-medium animate-pulse">
            Pushed!
          </span>
        )}
        <button
          onClick={onPush}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-inter font-medium transition-colors whitespace-nowrap ${
            isPushed
              ? "bg-easel-green text-white"
              : "border border-soft-grey text-metadata-grey hover:text-ink-black hover:border-easel-green/40 hover:bg-easel-green/5"
          }`}
        >
          {isPushed ? (
            <>
              <CheckCircle2 className="w-3 h-3" />
              In Editor
            </>
          ) : (
            <>
              <ArrowRight className="w-3 h-3" />
              Push
            </>
          )}
        </button>
        <button
          onClick={onExport}
          disabled={isExporting}
          className="flex items-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-inter font-medium border border-soft-grey text-metadata-grey hover:text-ink-black hover:border-easel-green/40 hover:bg-easel-green/5 transition-colors whitespace-nowrap disabled:opacity-50"
        >
          {isExporting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
          {isExporting ? "Exporting…" : "Export"}
        </button>
      </div>
    </div>
  );
}