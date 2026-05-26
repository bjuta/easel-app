import { useState, useCallback } from "react";
import type { EditorState } from "../page";
import MobileBottomSheet from "./MobileBottomSheet";
import AssetActivityLog from "./AssetActivityLog";
import {
  Type,
  Image,
  Layout,
  Palette,
  Layers,
  Save,
  Download,
  CheckCircle2,
  Undo2,
  Redo2,
  Copy,
  Wand2,
  Plug,
  Film,
  GitCompare,
  History,
  ChevronUp,
  Lock,
  Unlock,
  Volume2,
  VolumeX,
  PackageOpen,
  Scissors,
  Clock,
  BarChart3,
} from "lucide-react";
import { CONTENT_TYPES, PRIMARY_INTENTS, OUTPUT_FORMATS, getIntentHint, type ContentType } from "@/types/workspace";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import PluginManagerPanel from "./PluginManagerPanel";
import MotionPanel from "./MotionPanel";

interface MobileEditorLayoutProps {
  state: EditorState;
  onSave: () => void;
  onExport: () => void;
  onApprove: () => void;
  assetId: string | null;
  children: React.ReactNode;
}

type ToolTab = "content" | "design" | "copy" | "image" | "layout" | "more";

const TABS: { key: ToolTab; label: string; icon: React.ElementType }[] = [
  { key: "content", label: "Content", icon: Layers },
  { key: "design", label: "Design", icon: Palette },
  { key: "copy", label: "Copy", icon: Type },
  { key: "image", label: "Image", icon: Image },
  { key: "layout", label: "Layout", icon: Layout },
  { key: "more", label: "More", icon: ChevronUp },
];

const DENSITIES = ["Sparse", "Balanced", "Informative"];
const LOGO_POSITIONS = [
  { key: "top-left", label: "Top Left" },
  { key: "top-right", label: "Top Right" },
  { key: "bottom-left", label: "Bottom Left" },
  { key: "bottom-center", label: "Bottom Center" },
  { key: "stamp", label: "Stamp" },
];
const IMAGE_ROLES = ["Hero", "Artifact", "Texture", "Supporting"];

function MobileChip({
  active,
  onClick,
  children,
  className = "",
}: {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2.5 rounded-full text-sm font-inter font-medium whitespace-nowrap transition-colors min-h-[44px] ${
        active
          ? "bg-ink-black text-white"
          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function MobileSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h4 className="text-xs font-semibold font-inter text-metadata-grey uppercase tracking-wider mb-3">
        {title}
      </h4>
      {children}
    </div>
  );
}

function MobileSlider({
  label,
  value,
  min,
  max,
  onChange,
  unit = "",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  unit?: string;
}) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-inter text-ink-black">{label}</span>
        <span className="text-xs font-inter text-metadata-grey">
          {value}{unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer"
        style={{ accentColor: "var(--easel-green)" }}
      />
    </div>
  );
}

export default function MobileEditorLayout({
  state,
  onSave,
  onExport,
  onApprove,
  assetId,
  children,
}: MobileEditorLayoutProps) {
  const [activeTab, setActiveTab] = useState<ToolTab | null>(null);
  const [moreSection, setMoreSection] = useState<string | null>(null);
  const { organizationId } = useBrandConfig();
  const {
    canUseAI,
    canUseVersionHistory,
    canUseApprovalWorkflows,
  } = useSubscription(organizationId);

  const openTab = useCallback((tab: ToolTab) => setActiveTab(tab), []);
  const closeSheet = useCallback(() => setActiveTab(null), []);

  function loadDemoContent(type: ContentType) {
    // This would need the schema — simplified for mobile
    state.setEntityType(type);
  }

  // ─── Content Panel ───
  function ContentPanel() {
    return (
      <div>
        <MobileSection title="Content Type">
          <div className="flex flex-wrap gap-2">
            {CONTENT_TYPES.map((type) => (
              <MobileChip
                key={type.key}
                active={state.entityType === type.key}
                onClick={() => loadDemoContent(type.key)}
              >
                {type.label}
              </MobileChip>
            ))}
          </div>
        </MobileSection>

        <MobileSection title="Primary Intent">
          <div className="flex flex-wrap gap-2">
            {PRIMARY_INTENTS.map((intent) => (
              <MobileChip
                key={intent.key}
                active={state.primaryIntent === intent.key}
                onClick={() => state.setPrimaryIntent(intent.key)}
              >
                {intent.label}
              </MobileChip>
            ))}
          </div>
          {state.primaryIntent && (
            <p className="mt-2 text-xs text-metadata-grey font-inter leading-relaxed">
              {getIntentHint(state.entityType as ContentType, state.primaryIntent as any)}
            </p>
          )}
        </MobileSection>

        <MobileSection title="Output Format">
          <div className="flex flex-wrap gap-2">
            {OUTPUT_FORMATS.map((fmt) => (
              <MobileChip
                key={fmt.key}
                active={state.outputFormat === fmt.key}
                onClick={() => state.setOutputFormat(fmt.key)}
              >
                {fmt.label}
                <span className="text-[10px] opacity-60 ml-1">{fmt.ratio}</span>
              </MobileChip>
            ))}
          </div>
        </MobileSection>

        <button
          onClick={() => state.setAssetPackOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-paper border border-soft-grey text-sm font-inter font-medium text-ink-black hover:border-easel-green/40 transition-colors"
        >
          <PackageOpen className="w-4 h-4 text-easel-green" />
          Start from Asset Pack
        </button>
      </div>
    );
  }

  // ─── Design Panel ───
  function DesignPanel() {
    return (
      <div>
        <MobileSection title="Template Family">
          <div className="space-y-2">
            {/* Simplified template selection — show current and common options */}
            {["Editorial Split", "Hero Text Bottom", "Centered Minimal", "Announcement Banner", "Playlist Cover"].map((family) => (
              <button
                key={family}
                onClick={() => state.setTemplateFamily(family)}
                className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-inter font-medium transition-colors ${
                  state.templateFamily === family
                    ? "border-easel-green bg-easel-green/5 text-ink-black"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                {family}
              </button>
            ))}
          </div>
        </MobileSection>

        <MobileSection title="Color Mode">
          <div className="grid grid-cols-2 gap-2">
            {[
              { name: "Clean Editorial White", bg: "#ffffff", text: "#1a1a1a" },
              { name: "Editorial Black", bg: "#1a1a1a", text: "#ffffff" },
              { name: "Vibrant Portrait Field", bg: "#6b4c7f", text: "#ffffff" },
              { name: "Image Full-Bleed", bg: "#2a2a2a", text: "#ffffff" },
            ].map((c) => (
              <button
                key={c.name}
                onClick={() => state.setColorMode(c.name)}
                className={`p-3 rounded-xl border text-center transition-colors ${
                  state.colorMode === c.name
                    ? "border-easel-green ring-2 ring-easel-green/20"
                    : "border-gray-200"
                }`}
              >
                <div
                  className="w-full h-12 rounded-lg mb-2 border border-gray-100"
                  style={{ backgroundColor: c.bg }}
                />
                <span className="text-xs font-inter text-ink-black">{c.name}</span>
              </button>
            ))}
          </div>
        </MobileSection>

        <MobileSection title="Typography">
          <div className="flex flex-wrap gap-2">
            {["Inter Bold", "Garamond Italic", "Inter + Garamond", "Garamond + Inter"].map((t) => (
              <MobileChip
                key={t}
                active={state.typographyMode === t}
                onClick={() => state.setTypographyMode(t)}
              >
                {t}
              </MobileChip>
            ))}
          </div>
        </MobileSection>
      </div>
    );
  }

  // ─── Copy Panel ───
  function CopyPanel() {
    return (
      <div>
        <MobileSection title="Brand Voice">
          <button
            onClick={() => state.setUseBrandVoice(!state.useBrandVoice)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-inter font-medium transition-colors ${
              state.useBrandVoice
                ? "border-easel-green/30 bg-easel-green/5 text-easel-green"
                : "border-gray-200 text-gray-600"
            }`}
          >
            {state.useBrandVoice ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {state.useBrandVoice ? "Brand voice ON" : "Brand voice OFF"}
          </button>
        </MobileSection>

        <MobileSection title="Headline">
          <textarea
            value={state.headline}
            onChange={(e) => state.setHeadline(e.target.value)}
            rows={2}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-base font-inter text-ink-black focus:outline-none focus:border-easel-green bg-white resize-none"
            placeholder="Enter headline..."
          />
          <div className="flex items-center gap-2 mt-2">
            <button
              onClick={() => state.toggleLock("headline")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter transition-colors ${
                state.locks?.headline
                  ? "bg-easel-green/10 text-easel-green"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {state.locks?.headline ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              {state.locks?.headline ? "Locked" : "Lock"}
            </button>
          </div>
        </MobileSection>

        <MobileSection title="Subline">
          <textarea
            value={state.subline}
            onChange={(e) => state.setSubline(e.target.value)}
            rows={3}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green bg-white resize-none"
            placeholder="Enter subline..."
          />
          <div className="flex items-center gap-2 mt-2">
            <button
              onClick={() => state.toggleLock("subline")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter transition-colors ${
                state.locks?.subline
                  ? "bg-easel-green/10 text-easel-green"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {state.locks?.subline ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              {state.locks?.subline ? "Locked" : "Lock"}
            </button>
          </div>
        </MobileSection>

        <MobileSection title="CTA">
          <input
            type="text"
            value={state.cta}
            onChange={(e) => state.setCta(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green bg-white"
            placeholder="Call to action..."
          />
        </MobileSection>

        <MobileSection title="Metadata Tags">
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
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green bg-white"
                />
                <button
                  onClick={() => {
                    const next = state.metadata.filter((_, idx) => idx !== i);
                    state.setMetadata(next);
                  }}
                  className="w-10 h-10 rounded-xl bg-gray-100 text-gray-500 flex items-center justify-center hover:bg-gray-200 transition-colors"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              onClick={() => state.setMetadata([...state.metadata, ""])}
              className="w-full py-2.5 rounded-xl border border-dashed border-gray-300 text-sm font-inter text-gray-500 hover:border-easel-green/40 hover:text-easel-green transition-colors"
            >
              + Add tag
            </button>
          </div>
        </MobileSection>

        {canUseAI && (
          <button
            onClick={() => state.regenerate()}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-easel-green/10 border border-easel-green/20 text-sm font-inter font-medium text-easel-green hover:bg-easel-green/20 transition-colors"
          >
            <Wand2 className="w-4 h-4" />
            Regenerate with AI
          </button>
        )}
      </div>
    );
  }

  // ─── Image Panel ───
  function ImagePanel() {
    return (
      <div>
        <MobileSection title="Image URL">
          <input
            type="text"
            value={state.imageUrl}
            onChange={(e) => state.setImageUrl(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green bg-white"
            placeholder="Paste image URL..."
          />
        </MobileSection>

        <MobileSection title="Image Preview">
          <div className="w-full aspect-[4/3] rounded-xl border border-gray-200 overflow-hidden bg-gray-100">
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
              <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm font-inter">
                No image selected
              </div>
            )}
          </div>
        </MobileSection>

        <MobileSection title="Image Role">
          <div className="flex flex-wrap gap-2">
            {IMAGE_ROLES.map((role) => (
              <MobileChip
                key={role}
                active={state.imageRole === role}
                onClick={() => state.setImageRole(role)}
              >
                {role}
              </MobileChip>
            ))}
          </div>
        </MobileSection>

        <button
          onClick={() => state.setCropStudioOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-easel-green/40 text-sm font-inter font-medium text-easel-green hover:bg-easel-green/5 transition-colors mb-4"
        >
          <Scissors className="w-4 h-4" />
          Open Crop Studio
        </button>

        <MobileSlider
          label="Zoom"
          value={state.cropZoom}
          min={50}
          max={150}
          onChange={state.setCropZoom}
          unit="%"
        />
        <MobileSlider
          label="Focal X"
          value={state.focalX}
          min={0}
          max={100}
          onChange={state.setFocalX}
          unit="%"
        />
        <MobileSlider
          label="Focal Y"
          value={state.focalY}
          min={0}
          max={100}
          onChange={state.setFocalY}
          unit="%"
        />
      </div>
    );
  }

  // ─── Layout Panel ───
  function LayoutPanel() {
    return (
      <div>
        <MobileSection title="Density">
          <div className="flex gap-2">
            {DENSITIES.map((d) => (
              <button
                key={d}
                onClick={() => state.setDensity(d)}
                className={`flex-1 py-3 rounded-xl text-sm font-inter font-medium transition-colors ${
                  state.density === d
                    ? "bg-ink-black text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </MobileSection>

        <MobileSection title="Logo Position">
          <div className="grid grid-cols-2 gap-2">
            {LOGO_POSITIONS.map((pos) => (
              <button
                key={pos.key}
                onClick={() => state.setLogoPosition(pos.key)}
                className={`py-3 rounded-xl text-sm font-inter font-medium transition-colors ${
                  state.logoPosition === pos.key
                    ? "bg-ink-black text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </MobileSection>

        <MobileSection title="Title Scale">
          <div className="flex gap-2">
            {["Small", "Medium", "Large", "Oversized"].map((s) => (
              <button
                key={s}
                onClick={() => state.setTitleScale(s)}
                className={`flex-1 py-3 rounded-xl text-sm font-inter font-medium transition-colors ${
                  state.titleScale === s
                    ? "bg-ink-black text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </MobileSection>

        <MobileSection title="Image Scale">
          <div className="flex gap-2">
            {["Contained", "Standard", "Close", "Immersive"].map((s) => (
              <button
                key={s}
                onClick={() => state.setImageScale(s)}
                className={`flex-1 py-3 rounded-xl text-sm font-inter font-medium transition-colors ${
                  state.imageScale === s
                    ? "bg-ink-black text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </MobileSection>

        <MobileSection title="Green Accent">
          <div className="space-y-2">
            {["Logo only", "One highlighted word", "Signal line", "CTA underline", "None"].map((g) => (
              <button
                key={g}
                onClick={() => state.setGreenUsage(g)}
                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-inter font-medium transition-colors ${
                  state.greenUsage === g
                    ? "bg-easel-green/10 text-easel-green border border-easel-green/20"
                    : "bg-gray-50 text-gray-600 border border-transparent"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </MobileSection>
      </div>
    );
  }

  // ─── More Panel ───
  function MorePanel() {
    return (
      <div>
        <MobileSection title="Actions">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => state.setActivityLogOpen(!state.activityLogOpen)}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-inter font-medium transition-colors col-span-2 ${
                state.activityLogOpen
                  ? "bg-ink-black text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Activity Log
            </button>
            <button
              onClick={() => state.undo()}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-100 text-sm font-inter font-medium text-gray-600 hover:bg-gray-200 transition-colors"
            >
              <Undo2 className="w-4 h-4" />
              Undo
            </button>
            <button
              onClick={() => state.redo()}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-100 text-sm font-inter font-medium text-gray-600 hover:bg-gray-200 transition-colors"
            >
              <Redo2 className="w-4 h-4" />
              Redo
            </button>
            <button
              onClick={() => state.duplicate()}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-100 text-sm font-inter font-medium text-gray-600 hover:bg-gray-200 transition-colors"
            >
              <Copy className="w-4 h-4" />
              Duplicate
            </button>
            <button
              onClick={() => state.compare()}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-100 text-sm font-inter font-medium text-gray-600 hover:bg-gray-200 transition-colors"
            >
              <GitCompare className="w-4 h-4" />
              Compare
            </button>
            {canUseVersionHistory && (
              <button
                onClick={() => state.setVersionHistoryOpen(true)}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-100 text-sm font-inter font-medium text-gray-600 hover:bg-gray-200 transition-colors col-span-2"
              >
                <History className="w-4 h-4" />
                Version History
              </button>
            )}
          </div>
        </MobileSection>

        <MobileSection title="Plugins">
          <div className="rounded-xl border border-gray-200 overflow-hidden">
            <PluginManagerPanel assetId={assetId} />
          </div>
        </MobileSection>

        <MobileSection title="Animation">
          <div className="rounded-xl border border-gray-200 overflow-hidden">
            <MotionPanel
              animation={state.animation}
              onChange={state.setAnimation}
              isPlaying={false}
              onPlay={() => {}}
              onPause={() => {}}
              onScrub={() => {}}
              progress={0}
              onToggleLoop={() => {}}
              loop={false}
            />
          </div>
        </MobileSection>
      </div>
    );
  }

  const tabContent: Record<ToolTab, React.ReactNode> = {
    content: <ContentPanel />,
    design: <DesignPanel />,
    copy: <CopyPanel />,
    image: <ImagePanel />,
    layout: <LayoutPanel />,
    more: <MorePanel />,
  };

  return (
    <div className="fixed inset-0 z-[70] bg-paper flex flex-col">
      {/* Top Bar */}
      <div className="shrink-0 bg-white border-b border-soft-grey px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => window.history.back()}
          className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-semibold font-inter text-ink-black truncate">
            {state.headline || "Untitled Asset"}
          </h1>
          <p className="text-[11px] text-metadata-grey font-inter">
            {state.approvalStatus === "approved" ? "Approved" : "Draft"}
          </p>
        </div>
        <button
          onClick={onSave}
          className="w-10 h-10 rounded-xl bg-easel-green text-white flex items-center justify-center hover:opacity-90 transition-opacity"
        >
          <Save className="w-4 h-4" />
        </button>
      </div>

      {/* Canvas Area - takes remaining space */}
      <div className="flex-1 overflow-hidden relative bg-wk-softBlack/5">
        {children}
      </div>

      {/* Bottom Tab Bar */}
      <div className="shrink-0 bg-white border-t border-soft-grey px-2 py-2 safe-area-pb">
        <div className="flex items-center justify-around">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => openTab(isActive ? null : tab.key)}
                className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-colors min-w-[64px] ${
                  isActive
                    ? "bg-easel-green/10 text-easel-green"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-inter font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Sheet for active tab */}
      {activeTab && (
        <MobileBottomSheet
          isOpen={!!activeTab}
          onClose={closeSheet}
          title={TABS.find((t) => t.key === activeTab)?.label || ""}
          height={activeTab === "copy" ? "large" : activeTab === "more" ? "large" : "medium"}
        >
          {tabContent[activeTab]}
        </MobileBottomSheet>
      )}

      {/* Floating Action Button for Export */}
      <button
        onClick={onExport}
        className="absolute bottom-24 right-4 z-[75] w-14 h-14 rounded-full bg-ink-black text-white shadow-lg flex items-center justify-center hover:bg-soft-black transition-colors"
      >
        <Download className="w-5 h-5" />
      </button>

      {/* Approve Button (when appropriate) */}
      {state.approvalStatus !== "approved" && (
        <button
          onClick={onApprove}
          className="absolute bottom-24 right-20 z-[75] w-14 h-14 rounded-full bg-easel-green text-white shadow-lg flex items-center justify-center hover:opacity-90 transition-opacity"
        >
          <CheckCircle2 className="w-5 h-5" />
        </button>
      )}

      {/* Activity Log overlay */}
      <AssetActivityLog
        assetId={assetId}
        assetName={state.headline || "Untitled Asset"}
        isOpen={state.activityLogOpen}
        onClose={() => state.setActivityLogOpen(false)}
      />
    </div>
  );
}