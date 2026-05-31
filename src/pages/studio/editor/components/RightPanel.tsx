import { useCallback, useState, useEffect } from "react";
import {
  Lock,
  Unlock,
  Type,
  Image as ImageIcon,
  Layout,
  Palette,
  Layers,
  Scissors,
  Sparkles,
  Volume2,
  VolumeX,
  FolderOpen,
  Copy,
  ScanEye,
  Loader2,
  Film,
  Plug,
} from "lucide-react";
import type { EditorState } from "../page";
import CopyAlternatives from "./CopyAlternatives";
import RichTextEditor from "./RichTextEditor";
import AIStrategyPanel from "./AIStrategyPanel";
import AutoLayoutButton from "./AutoLayoutButton";
import AssetPickerModal from "./AssetPickerModal";
import FormatVariantsPanel from "./FormatVariantsPanel";
import MotionPanel from "./MotionPanel";
import PluginManagerPanel from "./PluginManagerPanel";
import CanvasArtDirectionPanel from "./CanvasArtDirectionPanel";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import type { DNASuggestion } from "@/types/dna";
import { PresenceFieldBadge } from "./PresenceOverlay";
import type { PresenceUser } from "@/hooks/usePresence";
import { detectFocalPoint } from "@/lib/focalPointDetect";
import { easelApiConfig } from "@/lib/easel-api/config";
import { TemplateService } from "@/lib/easel-api/templates";

interface RightPanelProps {
  state: EditorState;
  presenceUsers?: PresenceUser[];
  assetId?: string | null;
  animControls?: {
    isPlaying: boolean;
    play: () => void;
    pause: () => void;
    scrub: (progress: number) => void;
    progress: number;
    loop: boolean;
    toggleLoop: () => void;
  };
}

interface TemplateFamily {
  id: string | number;
  family_key: string;
  display_name: string;
  entity_type: string;
  format: string;
  composition_type: string;
  description: string;
  color_mode: string | null;
  typography_mode: string | null;
}

interface ColorMode {
  color_mode: string;
  description: string;
}

interface TypographyMode {
  typography_mode: string;
  description: string;
}

const FALLBACK_COLOR_MODES: ColorMode[] = [
  { color_mode: "Clean Editorial White", description: "White background, black text, green accents" },
  { color_mode: "Editorial Black", description: "Black background, white text, green accents" },
  { color_mode: "Vibrant Portrait Field", description: "Plum/purple background, white text" },
  { color_mode: "Image Full-Bleed", description: "Image fills canvas, text overlay" },
  { color_mode: "Object Gallery", description: "Muted paper background, minimal text" },
];

const FALLBACK_TYPOGRAPHY_MODES: TypographyMode[] = [
  { typography_mode: "Inter Bold", description: "Clean modern sans-serif headlines" },
  { typography_mode: "Garamond Italic", description: "Elegant serif for editorial feel" },
  { typography_mode: "Inter + Garamond", description: "Sans headlines, serif body" },
  { typography_mode: "Garamond + Inter", description: "Serif headlines, sans body" },
];

const SWATCH_MAP: Record<string, string> = {
  "Clean Editorial White": "var(--wk-white)",
  "Editorial Black": "var(--wk-soft-black)",
  "Vibrant Portrait Field": "var(--wk-plum)",
  "Image Full-Bleed": "var(--wk-ink)",
  "Object Gallery": "var(--wk-paper)",
  "Paper": "var(--wk-paper)",
};

const LOGO_POSITIONS = [
  { key: "top-left", label: "Top Left" },
  { key: "top-right", label: "Top Right" },
  { key: "bottom-left", label: "Bottom Left" },
  { key: "bottom-center", label: "Bottom Center" },
  { key: "stamp", label: "Stamp" },
];

const DENSITIES = ["Sparse", "Balanced", "Informative"];

const IMAGE_ROLES = ["Hero", "Artifact", "Texture", "Supporting"];

function selectFallbackTemplates(entityType: string, outputFormat: string): TemplateFamily[] {
  const universal: TemplateFamily[] = [
    { id: 0, family_key: "universal-card", display_name: "Universal Card", entity_type: "universal", format: "feed", composition_type: "editorial_split", description: "Clean, versatile platform card", color_mode: "Clean Editorial White", typography_mode: "Mixed" },
    { id: 0, family_key: "editorial-essay", display_name: "Editorial Essay", entity_type: "editorial", format: "feed", composition_type: "editorial_essay", description: "Long-form text with minimal imagery", color_mode: "Clean Editorial White", typography_mode: "EB Garamond-led" },
  ];
  // Legacy compat — pre-decoupled entity types still route correctly
  if (entityType === "chart") {
    return [
      { id: 0, family_key: "ranked-top-10", display_name: "Ranked Top 10", entity_type: "product", format: outputFormat, composition_type: "numbered_list", description: "Numbered list with artwork thumbnails", color_mode: "Clean Editorial White", typography_mode: "Mixed" },
      { id: 0, family_key: "ranked-top-5", display_name: "Ranked Top 5", entity_type: "product", format: outputFormat, composition_type: "numbered_list", description: "Premium ranking with featured #1", color_mode: "Clean Editorial White", typography_mode: "Mixed" },
    ];
  }
  if (entityType === "artist") {
    return [
      { id: 0, family_key: "profile-spotlight", display_name: "Profile Spotlight", entity_type: "brand", format: outputFormat, composition_type: "editorial_split", description: "Asymmetric portrait layout with bio", color_mode: "Clean Editorial White", typography_mode: "Mixed" },
    ];
  }
  if (entityType === "track" || entityType === "feature") {
    return [
      { id: 0, family_key: "feature-of-the-day", display_name: "Feature of the Day", entity_type: "brand", format: outputFormat, composition_type: "hero_text_bottom", description: "Single feature spotlight with gradient", color_mode: "Image Full-Bleed", typography_mode: "Garamond + Inter" },
    ];
  }
  if (entityType === "product") {
    return [
      { id: 0, family_key: "ranked-top-10", display_name: "Ranked Top 10", entity_type: "product", format: outputFormat, composition_type: "numbered_list", description: "Numbered list with artwork thumbnails", color_mode: "Clean Editorial White", typography_mode: "Mixed" },
      { id: 0, family_key: "ranked-top-5", display_name: "Ranked Top 5", entity_type: "product", format: outputFormat, composition_type: "numbered_list", description: "Premium ranking with featured #1", color_mode: "Clean Editorial White", typography_mode: "Mixed" },
    ];
  }
  if (entityType === "brand") {
    return [
      { id: 0, family_key: "profile-spotlight", display_name: "Profile Spotlight", entity_type: "brand", format: outputFormat, composition_type: "editorial_split", description: "Asymmetric portrait layout with bio", color_mode: "Clean Editorial White", typography_mode: "Mixed" },
    ];
  }
  if (entityType === "campaign" || entityType === "release") {
    return [
      { id: 0, family_key: "launch-announcement", display_name: "Launch Announcement", entity_type: "campaign", format: outputFormat, composition_type: "announcement_banner", description: "Bold launch announcement with hero image and date", color_mode: "Editorial Black", typography_mode: "Mixed" },
    ];
  }
  return universal;
}

export default function RightPanel({ state, presenceUsers, assetId, animControls }: RightPanelProps) {
  const [activeTab, setActiveTab] = useState("template");
  const { organizationId } = useBrandConfig();
  const [assetPickerOpen, setAssetPickerOpen] = useState(false);
  const [detectingFocal, setDetectingFocal] = useState(false);
  const [focalDetectError, setFocalDetectError] = useState<string | null>(null);

  const { data: dnaSuggestions } = useSupabaseQuery<DNASuggestion>({
    table: "studio_dna_suggestions",
    eq: organizationId ? { organization_id: organizationId, status: "accepted" } : undefined,
    orderColumn: "confidence",
    orderAscending: false,
    enabled: !!organizationId,
  });

  const dnaVoiceSignals = dnaSuggestions.filter(
    (s) => s.category.toLowerCase() === "voice"
  );

  const [templateFamilies, setTemplateFamilies] = useState<TemplateFamily[]>([]);
  const [colorModes, setColorModes] = useState<ColorMode[]>([]);
  const [typographyModes, setTypographyModes] = useState<TypographyMode[]>([]);
  const [loading, setLoading] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);

  const tabs = [
    { key: "template", label: "Template", icon: Layers },
    { key: "copy", label: "Copy", icon: Type },
    { key: "strategy", label: "AI Strategy", icon: Sparkles },
    { key: "image", label: "Image", icon: ImageIcon },
    { key: "layout", label: "Layout", icon: Layout },
    { key: "color", label: "Color", icon: Palette },
    { key: "variants", label: "Variants", icon: Copy },
    { key: "motion", label: "Motion", icon: Film },
    { key: "plugins", label: "Plugins", icon: Plug },
  ];

  const offlineFallbackEnabled = easelApiConfig.enableOfflineTemplateFallback;

  const applyTemplateFamilies = useCallback((families: TemplateFamily[]) => {
    const seen = new Set<string>();
    const deduped: TemplateFamily[] = [];
    for (const family of families) {
      if (seen.has(family.family_key)) continue;
      seen.add(family.family_key);
      deduped.push(family);
    }

    setTemplateFamilies(deduped);

    const seenColors = new Set<string>();
    const colors: ColorMode[] = [];
    for (const family of deduped) {
      if (!family.color_mode || seenColors.has(family.color_mode)) continue;
      seenColors.add(family.color_mode);
      colors.push({ color_mode: family.color_mode, description: "" });
    }
    setColorModes(colors.length > 0 ? colors : FALLBACK_COLOR_MODES);

    const seenTypos = new Set<string>();
    const typos: TypographyMode[] = [];
    for (const family of deduped) {
      if (!family.typography_mode || seenTypos.has(family.typography_mode)) continue;
      seenTypos.add(family.typography_mode);
      typos.push({ typography_mode: family.typography_mode, description: "" });
    }
    setTypographyModes(typos.length > 0 ? typos : FALLBACK_TYPOGRAPHY_MODES);
  }, []);

  const loadTemplateFamilies = useCallback(async () => {
    const entityType = state.entityType;
    const outputFormat = state.outputFormat;

    setLoading(true);
    setDbError(null);
    setUsingFallback(false);

    if (!entityType || !outputFormat) {
      if (offlineFallbackEnabled) {
        applyTemplateFamilies(selectFallbackTemplates(entityType || "universal", outputFormat || "feed"));
        setUsingFallback(true);
        setDbError("Offline template fallback enabled for local/dev/demo mode.");
      } else {
        setTemplateFamilies([]);
        setColorModes([]);
        setTypographyModes([]);
        setDbError("Template family API unavailable: editor template parameters are missing.");
      }
      setLoading(false);
      return;
    }

    const result = await TemplateService.getTemplateFamilies(organizationId);
    if (result.error) {
      if (offlineFallbackEnabled) {
        applyTemplateFamilies(selectFallbackTemplates(entityType, outputFormat));
        setUsingFallback(true);
        setDbError(`Template family API unavailable (${result.error}). Offline fallback enabled for local/dev/demo mode.`);
      } else {
        setTemplateFamilies([]);
        setColorModes([]);
        setTypographyModes([]);
        setDbError(`Template family API unavailable: ${result.error}`);
      }
      setLoading(false);
      return;
    }

    const families = (result.data || [])
      .filter((row) => row.status === "active")
      .filter((row) => row.format === outputFormat)
      .filter((row) => row.entity_type === entityType || row.entity_type === "universal")
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((row) => ({
        id: row.id,
        family_key: row.family_key || String(row.id),
        display_name: row.display_name || row.family_key || "Untitled Template",
        entity_type: row.entity_type || "universal",
        format: row.format || "feed",
        composition_type: row.composition_type || "default",
        description: row.description || "",
        color_mode: row.color_mode || null,
        typography_mode: row.typography_mode || null,
      }));

    if (families.length === 0) {
      if (offlineFallbackEnabled) {
        applyTemplateFamilies(selectFallbackTemplates(entityType, outputFormat));
        setUsingFallback(true);
        setDbError("No template families returned by the API for this selection. Offline fallback enabled for local/dev/demo mode.");
      } else {
        setTemplateFamilies([]);
        setColorModes([]);
        setTypographyModes([]);
        setDbError(`Template family API returned no active templates for ${entityType} / ${outputFormat}.`);
      }
      setLoading(false);
      return;
    }

    applyTemplateFamilies(families);
    setLoading(false);
  }, [applyTemplateFamilies, offlineFallbackEnabled, organizationId, state.entityType, state.outputFormat]);

  useEffect(() => {
    let cancelled = false;
    loadTemplateFamilies().finally(() => {
      if (cancelled) return;
    });
    return () => { cancelled = true; };
  }, [loadTemplateFamilies]);

  // Auto-select first options when available if current selection not in list
  useEffect(() => {
    if (templateFamilies.length > 0 && !templateFamilies.find(t => t.family_key === state.templateFamily)) {
      const first = templateFamilies[0];
      state.setTemplateFamily(first.family_key);
      state.setCompositionType(first.composition_type);
    }
  }, [templateFamilies, state.templateFamily, state]);

  useEffect(() => {
    if (colorModes.length > 0 && !colorModes.find(c => c.color_mode === state.colorMode)) {
      state.setColorMode(colorModes[0].color_mode);
    }
  }, [colorModes, state.colorMode, state]);

  useEffect(() => {
    if (typographyModes.length > 0 && !typographyModes.find(t => t.typography_mode === state.typographyMode)) {
      state.setTypographyMode(typographyModes[0].typography_mode);
    }
  }, [typographyModes, state.typographyMode, state]);

  function handleSelectFamily(family: TemplateFamily) {
    state.setTemplateFamily(family.family_key);
    state.setCompositionType(family.composition_type);
    if (family.color_mode) state.setColorMode(family.color_mode);
    if (family.typography_mode) state.setTypographyMode(family.typography_mode);
  }

  function stripHtml(html: string): string {
    return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  function wordCount(text: string) {
    const plain = stripHtml(text);
    return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  }

  function LockButton({ locked, onToggle }: { locked: boolean; onToggle: () => void }) {
    return (
      <button
        onClick={onToggle}
        className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
          locked ? "bg-wk-green/20 text-wk-green" : "bg-wk-softGrey/50 text-wk-metaGrey hover:text-wk-ink"
        }`}
      >
        {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
      </button>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Tabs */}
      <div className="flex border-b border-wk-softGrey overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-inter font-medium whitespace-nowrap transition-colors border-b-2 ${
                activeTab === tab.key
                  ? "text-wk-ink border-wk-ink"
                  : "text-wk-metaGrey border-transparent hover:text-wk-ink"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4">
        {/* Template Tab */}
        {activeTab === "template" && (
          <div className="space-y-3">
            <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-3">
              Template Family
              <span className="text-[10px] font-normal normal-case text-wk-metaGrey ml-2">
                ({state.entityType} / {state.outputFormat})
              </span>
            </h3>

            {dbError && (
              <div className="px-3 py-2 rounded-md bg-amber-50 border border-amber-200 text-[11px] text-amber-700 font-inter space-y-2">
                <div>{dbError}</div>
                {!usingFallback && (
                  <button
                    type="button"
                    onClick={loadTemplateFamilies}
                    disabled={loading}
                    className="rounded border border-amber-300 px-2 py-1 font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {usingFallback && (
              <div className="px-3 py-2 rounded-md bg-sky-50 border border-sky-200 text-[11px] text-sky-700 font-inter">
                Offline template fallback is enabled for local/dev/demo mode. Production uses the Easel template family API only.
              </div>
            )}

            {loading ? (
              <div className="text-center py-6 text-wk-metaGrey text-xs font-inter">Loading templates...</div>
            ) : templateFamilies.length === 0 ? (
              <div className="text-center py-6 text-wk-metaGrey text-xs font-inter space-y-3">
                <div>Template family API unavailable.</div>
                <button
                  type="button"
                  onClick={loadTemplateFamilies}
                  className="rounded border border-wk-softGrey px-3 py-1.5 text-wk-ink hover:border-wk-green/50"
                >
                  Retry
                </button>
              </div>
            ) : (
              templateFamilies.map((t) => (
                <button
                  key={t.family_key}
                  onClick={() => handleSelectFamily(t)}
                  className={`w-full text-left p-3 rounded-lg border transition-all ${
                    state.templateFamily === t.family_key
                      ? "border-wk-green bg-wk-green/5"
                      : "border-wk-softGrey hover:border-wk-green/30"
                  }`}
                >
                  <div className="font-inter text-sm font-medium text-wk-ink">{t.display_name}</div>
                  <div className="text-[11px] text-wk-metaGrey mt-0.5">{t.description}</div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-wk-softGrey/30 text-wk-metaGrey font-inter capitalize">
                      {t.composition_type.replace(/_/g, " ")}
                    </span>
                    {t.color_mode && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-wk-softGrey/30 text-wk-metaGrey font-inter">
                        {t.color_mode}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}

            <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mt-6 mb-3">
              Typography Mode
            </h3>
            {loading ? (
              <div className="text-center py-4 text-wk-metaGrey text-xs font-inter">Loading typography...</div>
            ) : typographyModes.length === 0 ? (
              <div className="text-center py-4 text-wk-metaGrey text-xs font-inter">No typography modes found</div>
            ) : (
              typographyModes.map((t) => (
                <button
                  key={t.typography_mode}
                  onClick={() => state.setTypographyMode(t.typography_mode)}
                  className={`w-full text-left p-3 rounded-lg border transition-all ${
                    state.typographyMode === t.typography_mode
                      ? "border-wk-green bg-wk-green/5"
                      : "border-wk-softGrey hover:border-wk-green/30"
                  }`}
                >
                  <div className={`text-sm font-medium ${t.typography_mode.includes("Garamond") ? "font-garamond" : "font-inter"} text-wk-ink`}>
                    {t.typography_mode}
                  </div>
                  <div className="text-[11px] text-wk-metaGrey mt-0.5">{t.description}</div>
                </button>
              ))
            )}
          </div>
        )}

        {/* Copy Tab */}
        {activeTab === "copy" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider">
                Copy Fields
              </h3>
              <button
                onClick={() => state.setShowAlternatives(!state.showAlternatives)}
                className="text-[11px] text-wk-green font-inter hover:underline"
              >
                {state.showAlternatives ? "Hide alternatives" : "Show alternatives"}
              </button>
            </div>

            {/* Brand Voice Toggle */}
            <button
              onClick={() => state.setUseBrandVoice(!state.useBrandVoice)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs font-inter font-medium transition-colors ${
                state.useBrandVoice
                  ? "border-easel-green/30 bg-easel-green/5 text-easel-green"
                  : "border-wk-softGrey bg-white text-wk-metaGrey hover:text-wk-ink"
              }`}
            >
              {state.useBrandVoice ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{state.useBrandVoice ? "Brand voice ON — AI copy matches your brand" : "Brand voice OFF — generic AI copy"}</span>
            </button>

            {/* Headline */}
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-inter font-medium text-wk-ink flex items-center gap-1.5">
                  Headline
                  {presenceUsers && (
                    <PresenceFieldBadge fieldLabel="headline" users={presenceUsers} />
                  )}
                </label>
              </div>
              <div
                onFocusCapture={() => state.setMyField("headline")}
                onBlurCapture={() => state.setMyField(null)}
              >
                <RichTextEditor
                  value={state.headline}
                  onChange={(html) => state.setHeadline(html)}
                  maxWords={8}
                  locked={!!state.locks.headline}
                  onToggleLock={() => state.toggleLock("headline")}
                />
              </div>
              {state.showAlternatives && (
                <CopyAlternatives
                  currentText={state.headline}
                  fieldLabel="Headline"
                  maxWords={8}
                  onApply={(text) => state.setHeadline(text)}
                  useBrandVoice={state.useBrandVoice}
                  dnaSuggestions={dnaVoiceSignals}
                />
              )}
            </div>

            {/* Subline */}
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-inter font-medium text-wk-ink flex items-center gap-1.5">
                  Subline
                  {presenceUsers && (
                    <PresenceFieldBadge fieldLabel="subline" users={presenceUsers} />
                  )}
                </label>
              </div>
              <div
                onFocusCapture={() => state.setMyField("subline")}
                onBlurCapture={() => state.setMyField(null)}
              >
                <RichTextEditor
                  value={state.subline}
                  onChange={(html) => state.setSubline(html)}
                  maxWords={14}
                  locked={!!state.locks.subline}
                  onToggleLock={() => state.toggleLock("subline")}
                />
              </div>
              {state.showAlternatives && (
                <CopyAlternatives
                  currentText={state.subline}
                  fieldLabel="Subline"
                  maxWords={14}
                  onApply={(text) => state.setSubline(text)}
                  useBrandVoice={state.useBrandVoice}
                  dnaSuggestions={dnaVoiceSignals}
                />
              )}
            </div>

            {/* CTA */}
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-inter font-medium text-wk-ink flex items-center gap-1.5">
                  CTA
                  {presenceUsers && (
                    <PresenceFieldBadge fieldLabel="cta" users={presenceUsers} />
                  )}
                </label>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-inter ${wordCount(state.cta) > 4 ? "text-red-500" : "text-wk-metaGrey"}`}>
                    {wordCount(state.cta)} / 4 words
                  </span>
                  <LockButton locked={state.locks.cta} onToggle={() => state.toggleLock("cta")} />
                </div>
              </div>
              <input
                type="text"
                value={state.cta}
                onChange={(e) => state.setCta(e.target.value)}
                onFocus={() => state.setMyField("cta")}
                onBlur={() => state.setMyField(null)}
                className="w-full px-3 py-2 rounded-md border border-wk-softGrey text-sm font-inter text-wk-ink focus:outline-none focus:border-wk-green"
                placeholder="Call to action..."
              />
              {state.showAlternatives && (
                <CopyAlternatives
                  currentText={state.cta}
                  fieldLabel="CTA"
                  maxWords={4}
                  onApply={(text) => state.setCta(text)}
                  useBrandVoice={state.useBrandVoice}
                  dnaSuggestions={dnaVoiceSignals}
                />
              )}
            </div>

            {/* Metadata */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-inter font-medium text-wk-ink flex items-center gap-1.5">
                  Metadata Tags
                  {presenceUsers && (
                    <PresenceFieldBadge fieldLabel="metadata" users={presenceUsers} />
                  )}
                </label>
                <span className="text-[10px] text-wk-metaGrey font-inter">{state.metadata.length} items</span>
              </div>
              <div className="space-y-2">
                {state.metadata.map((m, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={m}
                      onChange={(e) => {
                        const next = [...state.metadata];
                        next[i] = e.target.value;
                        state.setMetadata(next);
                      }}
                      onFocus={() => state.setMyField(`metadata-${i}`)}
                      onBlur={() => state.setMyField(null)}
                      className="flex-1 px-3 py-1.5 rounded-md border border-wk-softGrey text-xs font-inter text-wk-ink focus:outline-none focus:border-wk-green"
                    />
                    <button
                      onClick={() => {
                        const next = state.metadata.filter((_, idx) => idx !== i);
                        state.setMetadata(next);
                      }}
                      className="text-[10px] text-wk-metaGrey hover:text-red-500 px-2 py-1"
                    >
                      &times;
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => state.setMetadata([...state.metadata, ""])}
                  className="text-[11px] text-wk-green font-inter hover:underline"
                >
                  + Add metadata item
                </button>
              </div>
            </div>
          </div>
        )}

        {/* AI Strategy Tab */}
        {activeTab === "strategy" && (
          <div className="space-y-5">
            <CanvasArtDirectionPanel
              currentSurface={state.outputFormat || "social"}
              templateFamily={state.templateFamily}
            />
            <div>
              <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-3">
                Auto Layout
              </h3>
              <AutoLayoutButton state={state} />
            </div>
            <div className="border-t border-wk-softGrey pt-4">
              <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-3">
                Copy Analysis
              </h3>
              <AIStrategyPanel state={state} />
            </div>
          </div>
        )}

        {/* Image Tab */}
        {activeTab === "image" && (
          <div className="space-y-4">
            <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-3">
              Image Selection
            </h3>

            {/* Open Crop Studio */}
            <button
              onClick={() => state.setCropStudioOpen(true)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-wk-green/40 text-xs font-inter font-medium text-wk-green hover:bg-wk-green/5 transition-colors"
            >
              <Scissors className="w-3.5 h-3.5" />
              Open Image Crop Studio
            </button>

            <div>
              <label className="text-xs font-inter font-medium text-wk-ink mb-1.5 block">Image URL</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={state.imageUrl}
                  onChange={(e) => state.setImageUrl(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-md border border-wk-softGrey text-xs font-inter text-wk-ink focus:outline-none focus:border-wk-green"
                  placeholder="Paste image URL..."
                />
                <button
                  onClick={() => setAssetPickerOpen(true)}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-md border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:border-easel-green/40 hover:bg-easel-green/5 transition-colors"
                  title="Browse media library"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Library
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-wk-softGrey overflow-hidden bg-wk-softGrey/30" style={{ aspectRatio: "4/3" }}>
              {state.imageUrl ? (
                <img
                  src={state.imageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  style={{
                    objectPosition: `${state.focalX}% ${state.focalY}%`,
                    transform: `scale(${state.cropZoom / 100})`,
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-wk-metaGrey text-xs font-inter">
                  No image selected
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-inter font-medium text-wk-ink mb-2 block">Image Role</label>
              <div className="grid grid-cols-2 gap-2">
                {IMAGE_ROLES.map((role) => (
                  <button
                    key={role}
                    onClick={() => state.setImageRole(role)}
                    className={`px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors ${
                      state.imageRole === role
                        ? "bg-wk-ink text-white"
                        : "bg-white border border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-wk-softGrey pt-4">
              <h4 className="text-[11px] font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-2">
                Quick Crop Controls
              </h4>
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-wk-metaGrey">Zoom</span>
                    <span className="text-[10px] text-wk-metaGrey">{state.cropZoom}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={150}
                    value={state.cropZoom}
                    onChange={(e) => state.setCropZoom(Number(e.target.value))}
                    className="w-full accent-wk-green"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-wk-metaGrey">Focal X</span>
                    <span className="text-[10px] text-wk-metaGrey">{state.focalX}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={state.focalX}
                    onChange={(e) => state.setFocalX(Number(e.target.value))}
                    className="w-full accent-wk-green"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-wk-metaGrey">Focal Y</span>
                    <span className="text-[10px] text-wk-metaGrey">{state.focalY}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={state.focalY}
                    onChange={(e) => state.setFocalY(Number(e.target.value))}
                    className="w-full accent-wk-green"
                  />
                </div>
              </div>

              {/* Smart Focal Point Detection */}
              <div className="pt-2">
                {focalDetectError && (
                  <div className="mb-2 px-2 py-1.5 rounded bg-red-50 border border-red-200 text-[10px] text-red-700 font-inter">
                    {focalDetectError}
                  </div>
                )}
                <button
                  onClick={async () => {
                    if (!state.imageUrl) return;
                    setDetectingFocal(true);
                    setFocalDetectError(null);
                    try {
                      const point = await detectFocalPoint(state.imageUrl);
                      state.setFocalX(point.x);
                      state.setFocalY(point.y);
                    } catch (e) {
                      setFocalDetectError("Could not analyze image. Try a different image.");
                    }
                    setDetectingFocal(false);
                  }}
                  disabled={detectingFocal || !state.imageUrl}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-md border border-wk-green/40 text-[11px] font-inter font-medium text-wk-green hover:bg-wk-green/5 transition-colors disabled:opacity-50"
                >
                  {detectingFocal ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ScanEye className="w-3.5 h-3.5" />
                  )}
                  {detectingFocal ? "Analyzing image..." : "Smart Detect Focal Point"}
                </button>
                <p className="mt-1.5 text-[10px] text-wk-metaGrey/70 font-inter text-center">
                  Automatically finds the most visually interesting region.
                </p>
              </div>

              <button
                onClick={() => state.setCropStudioOpen(true)}
                className="w-full mt-3 py-2 rounded-md border border-wk-softGrey text-[11px] font-inter text-wk-metaGrey hover:text-wk-ink hover:border-wk-green/30 transition-colors"
              >
                Advanced crop & presets
              </button>
            </div>
          </div>
        )}

        {/* Layout Tab */}
        {activeTab === "layout" && (
          <div className="space-y-4">
            <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-3">
              Layout Controls
            </h3>

            <div>
              <label className="text-xs font-inter font-medium text-wk-ink mb-2 block">Density</label>
              <div className="flex gap-2">
                {DENSITIES.map((d) => (
                  <button
                    key={d}
                    onClick={() => state.setDensity(d)}
                    className={`flex-1 px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors ${
                      state.density === d
                        ? "bg-wk-ink text-white"
                        : "bg-white border border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-inter font-medium text-wk-ink mb-2 block">Logo Position</label>
              <div className="grid grid-cols-2 gap-2">
                {LOGO_POSITIONS.map((pos) => (
                  <button
                    key={pos.key}
                    onClick={() => state.setLogoPosition(pos.key)}
                    className={`px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors ${
                      state.logoPosition === pos.key
                        ? "bg-wk-ink text-white"
                        : "bg-white border border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-inter font-medium text-wk-ink mb-2 block">Title Scale</label>
              <div className="flex gap-2">
                {["Small", "Medium", "Large", "Oversized"].map((s) => (
                  <button
                    key={s}
                    onClick={() => state.setTitleScale(s)}
                    className={`flex-1 px-2 py-2 rounded-md text-[10px] font-inter font-medium transition-colors ${
                      state.titleScale === s
                        ? "bg-wk-ink text-white"
                        : "bg-white border border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-inter font-medium text-wk-ink mb-2 block">Image Scale</label>
              <div className="flex gap-2">
                {["Contained", "Standard", "Close", "Immersive"].map((s) => (
                  <button
                    key={s}
                    onClick={() => state.setImageScale(s)}
                    className={`flex-1 px-2 py-2 rounded-md text-[10px] font-inter font-medium transition-colors ${
                      state.imageScale === s
                        ? "bg-wk-ink text-white"
                        : "bg-white border border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-wk-softGrey pt-4">
              <h4 className="text-[11px] font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-2">
                Spacing
              </h4>
              <div className="flex gap-2">
                {["Tight", "Standard", "Airy"].map((s) => (
                  <button
                    key={s}
                    onClick={() => state.setSpacing(s)}
                    className={`flex-1 px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors ${
                      state.spacing === s
                        ? "bg-wk-ink text-white"
                        : "bg-white border border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Color Tab */}
        {activeTab === "color" && (
          <div className="space-y-3">
            <h3 className="text-xs font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-3">
              Color Mode
            </h3>
            {loading ? (
              <div className="text-center py-6 text-wk-metaGrey text-xs font-inter">Loading color modes...</div>
            ) : colorModes.length === 0 ? (
              <div className="text-center py-6 text-wk-metaGrey text-xs font-inter">No color modes found</div>
            ) : (
              colorModes.map((c) => (
                <button
                  key={c.color_mode}
                  onClick={() => state.setColorMode(c.color_mode)}
                  className={`w-full text-left p-3 rounded-lg border transition-all ${
                    state.colorMode === c.color_mode
                      ? "border-wk-green bg-wk-green/5"
                      : "border-wk-softGrey hover:border-wk-green/30"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full border border-wk-softGrey shrink-0"
                      style={{ backgroundColor: SWATCH_MAP[c.color_mode] || "var(--wk-paper)" }}
                    />
                    <div>
                      <div className="font-inter text-sm font-medium text-wk-ink">{c.color_mode}</div>
                      <div className="text-[11px] text-wk-metaGrey">{c.description}</div>
                    </div>
                  </div>
                </button>
              ))
            )}

            <div className="border-t border-wk-softGrey pt-4">
              <h4 className="text-[11px] font-inter font-semibold text-wk-metaGrey uppercase tracking-wider mb-2">
                Green Accent Control
              </h4>
              <div className="space-y-2">
                {["Logo only", "One highlighted word", "Signal line", "CTA underline", "None"].map((g) => (
                  <button
                    key={g}
                    onClick={() => state.setGreenUsage(g)}
                    className={`w-full text-left px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors ${
                      state.greenUsage === g
                        ? "bg-wk-green/10 text-wk-green"
                        : "bg-wk-paper text-wk-metaGrey hover:text-wk-ink"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Variants Tab */}
        {activeTab === "variants" && (
          <FormatVariantsPanel state={state} assetId={assetId || null} />
        )}

        {/* Motion Tab */}
        {activeTab === "motion" && (
          <MotionPanel
            animation={state.animation}
            onChange={state.setAnimation}
            isPlaying={animControls?.isPlaying ?? false}
            onPlay={animControls?.play ?? (() => {})}
            onPause={animControls?.pause ?? (() => {})}
            onScrub={animControls?.scrub ?? (() => {})}
            progress={animControls?.progress ?? 0}
            onToggleLoop={animControls?.toggleLoop ?? (() => {})}
            loop={animControls?.loop ?? false}
          />
        )}

        {/* Plugins Tab */}
        {activeTab === "plugins" && (
          <PluginManagerPanel assetId={assetId || null} />
        )}
      </div>
      <AssetPickerModal
        isOpen={assetPickerOpen}
        onClose={() => setAssetPickerOpen(false)}
        onSelect={(url) => {
          state.setImageUrl(url);
          setAssetPickerOpen(false);
        }}
        organizationId={organizationId}
        filterType="image"
        title="Pick Hero Image"
      />
    </div>
  );
}