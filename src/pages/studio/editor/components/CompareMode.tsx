import { useState, useEffect, useRef, useCallback } from "react";
import { X, ArrowLeftRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { EditorState } from "../page";
import { ASPECT_RATIOS, COLOR_STYLES, getFontClass, Logo } from "./compositions/shared";

interface AssetVersion {
  id: number;
  version_number: number;
  snapshot: Record<string, unknown>;
  change_summary: string;
  created_at: string;
}

interface CompareModeProps {
  isOpen: boolean;
  onClose: () => void;
  currentState: EditorState;
  compareVersion: AssetVersion | null;
}

// Build a minimal EditorState from snapshot for rendering
function snapshotToPreviewState(snapshot: Record<string, unknown>): Partial<EditorState> {
  return {
    headline: String(snapshot.headline || ""),
    subline: String(snapshot.subline || ""),
    cta: String(snapshot.cta || ""),
    metadata: Array.isArray(snapshot.metadata) ? snapshot.metadata : [],
    templateFamily: String(snapshot.templateFamily || "Magazine Spread"),
    colorMode: String(snapshot.colorMode || "Clean Editorial White"),
    typographyMode: String(snapshot.typographyMode || "Mixed"),
    format: String(snapshot.format || "feed"),
    imageUrl: String(snapshot.imageUrl || ""),
    imageRole: String(snapshot.imageRole || "Hero"),
    logoPosition: String(snapshot.logoPosition || "top-left"),
    density: String(snapshot.density || "Balanced"),
    titleScale: String(snapshot.titleScale || "Standard"),
    imageScale: String(snapshot.imageScale || "Standard"),
    greenUsage: String(snapshot.greenUsage || "Logo only"),
    cropZoom: typeof snapshot.cropZoom === "number" ? snapshot.cropZoom : 100,
    focalX: typeof snapshot.focalX === "number" ? snapshot.focalX : 50,
    focalY: typeof snapshot.focalY === "number" ? snapshot.focalY : 50,
  } as Partial<EditorState>;
}

function SimpleCanvas({ state }: { state: Partial<EditorState> }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const format = state.format || "feed";
  const ar = ASPECT_RATIOS[format] || ASPECT_RATIOS.feed;
  const colors = COLOR_STYLES[state.colorMode || "Clean Editorial White"] || COLOR_STYLES["Clean Editorial White"];
  const hasImage = !!state.imageUrl;
  const isLightBg = !["Editorial Black", "Image Full-Bleed", "Vibrant Portrait Field"].includes(state.colorMode || "");

  // Auto-scale to fit available container width on mobile
  useEffect(() => {
    if (!wrapRef.current) return;
    const el = wrapRef.current;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const availableW = entry.contentRect.width;
        const targetW = ar.w;
        const s = Math.min(1, (availableW - 16) / targetW);
        setScale(Math.max(0.25, s));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ar.w, ar.h]);

  const baseStyle: React.CSSProperties = {
    width: ar.w,
    height: ar.h,
    backgroundColor: colors.bg,
    color: colors.text,
    position: "relative",
    overflow: "hidden",
    flexShrink: 0,
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const accentStyle = { color: colors.accent };

  // Simplified Magazine Spread render
  function renderContent() {
    const imgSide = format === "feed" ? "50%" : format === "portrait" ? "55%" : "100%";
    const textSide = format === "feed" ? "50%" : format === "portrait" ? "45%" : "100%";

    if (format === "story") {
      return (
        <div style={{ ...baseStyle }}>
          {hasImage && (
            <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
              <img
                src={state.imageUrl}
                alt=""
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: `${state.focalX}% ${state.focalY}%`,
                  transform: `scale(${state.cropZoom ? state.cropZoom / 100 : 1})`,
                }}
              />
              {colors.overlay && <div style={{ position: "absolute", inset: 0, background: colors.overlay }} />}
            </div>
          )}
          <Logo position={state.logoPosition || "top-left"} isLight={isLightBg} />
          <div style={{ position: "absolute", bottom: 120, left: 24, right: 24, zIndex: 3 }}>
            <h2
              className={`${getFontClass(state.typographyMode || "Mixed", "headline")} text-xl font-semibold leading-tight mb-2`}
              style={textStyle}
              dangerouslySetInnerHTML={{ __html: state.headline || "" }}
            />
            {state.subline && (
              <p
                className={`${getFontClass(state.typographyMode || "Mixed", "body")} text-sm leading-relaxed opacity-90`}
                style={textStyle}
                dangerouslySetInnerHTML={{ __html: state.subline }}
              />
            )}
          </div>
        </div>
      );
    }

    return (
      <div style={{ ...baseStyle, display: "flex", flexDirection: format === "portrait" ? "column" : "row" }}>
        {hasImage && (
          <div style={{ width: format === "portrait" ? "100%" : imgSide, height: format === "portrait" ? "60%" : "100%", position: "relative", overflow: "hidden" }}>
            <img
              src={state.imageUrl}
              alt=""
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: `${state.focalX}% ${state.focalY}%`,
                transform: `scale(${state.cropZoom ? state.cropZoom / 100 : 1})`,
              }}
            />
          </div>
        )}
        <div style={{ width: format === "portrait" ? "100%" : textSide, height: format === "portrait" ? "40%" : "100%", padding: 24, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <Logo position={state.logoPosition || "top-left"} isLight={isLightBg} />
          <h2
            className={`${getFontClass(state.typographyMode || "Mixed", "headline")} text-lg font-semibold leading-tight mb-2`}
            style={textStyle}
            dangerouslySetInnerHTML={{ __html: state.headline || "" }}
          />
          {state.subline && (
            <p
              className={`${getFontClass(state.typographyMode || "Mixed", "body")} text-xs leading-relaxed mb-3 opacity-80`}
              style={textStyle}
              dangerouslySetInnerHTML={{ __html: state.subline }}
            />
          )}
          {state.metadata && state.metadata.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {state.metadata.map((m, i) => (
                <span key={i} className="font-inter text-[9px] px-1.5 py-0.5 rounded-sm bg-wk-softGrey/30" style={metaStyle}>{m}</span>
              ))}
            </div>
          )}
          {state.cta && (
            <span className="font-inter text-[10px] font-medium" style={accentStyle}>{state.cta}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="flex items-center justify-center w-full">
      <div
        className="rounded-lg overflow-hidden shadow-xl"
        style={{ width: ar.w * scale, height: ar.h * scale, overflow: "hidden" }}
      >
        <div style={{ width: ar.w, height: ar.h, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          {renderContent()}
        </div>
      </div>
    </div>
  );
}

export default function CompareMode({ isOpen, onClose, currentState, compareVersion }: CompareModeProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [viewMode, setViewMode] = useState<"side" | "overlay">("side");
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const compareState = compareVersion
    ? snapshotToPreviewState(compareVersion.snapshot)
    : {};

  const handleMouseDown = useCallback(() => {
    isDragging.current = true;
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent | MouseEvent) => {
    if (!isDragging.current || !containerRef.current || viewMode !== "overlay") return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setSliderPosition(x * 100);
  }, [viewMode]);

  useEffect(() => {
    if (viewMode !== "overlay") return;
    const handleMove = (e: MouseEvent) => handleMouseMove(e);
    const handleUp = () => handleMouseUp();
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [viewMode, handleMouseMove, handleMouseUp]);

  if (!isOpen || !compareVersion) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-wk-softGrey shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-wk-paper flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4 text-wk-green" />
            </div>
            <div>
              <h2 className="font-garamond text-lg font-semibold text-wk-ink">Compare Versions</h2>
              <p className="text-xs text-wk-metaGrey font-inter">
                Current vs Version {compareVersion.version_number} · {compareVersion.change_summary || "No summary"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode("side")}
              className={`px-3 py-1.5 rounded-md text-xs font-inter transition-colors ${
                viewMode === "side" ? "bg-wk-ink text-white" : "text-wk-metaGrey hover:bg-wk-softGrey/30"
              }`}
            >
              Side by Side
            </button>
            <button
              onClick={() => setViewMode("overlay")}
              className={`px-3 py-1.5 rounded-md text-xs font-inter transition-colors ${
                viewMode === "overlay" ? "bg-wk-ink text-white" : "text-wk-metaGrey hover:bg-wk-softGrey/30"
              }`}
            >
              Overlay
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-md flex items-center justify-center text-wk-metaGrey hover:text-wk-ink hover:bg-wk-softGrey/50 transition-colors ml-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Comparison area */}
        <div className="flex-1 overflow-auto p-6 bg-wk-softBlack/5">
          {viewMode === "side" ? (
            <div className="flex flex-col lg:flex-row gap-6 items-start justify-center">
              <div className="flex flex-col items-center gap-3">
                <span className="text-xs font-inter font-medium text-wk-metaGrey">Current</span>
                <SimpleCanvas state={{
                  headline: currentState.headline,
                  subline: currentState.subline,
                  cta: currentState.cta,
                  metadata: currentState.metadata,
                  templateFamily: currentState.templateFamily,
                  colorMode: currentState.colorMode,
                  typographyMode: currentState.typographyMode,
                  format: currentState.format,
                  imageUrl: currentState.imageUrl,
                  imageRole: currentState.imageRole,
                  logoPosition: currentState.logoPosition,
                  density: currentState.density,
                  titleScale: currentState.titleScale,
                  imageScale: currentState.imageScale,
                  greenUsage: currentState.greenUsage,
                  cropZoom: currentState.cropZoom,
                  focalX: currentState.focalX,
                  focalY: currentState.focalY,
                }} />
              </div>
              <div className="flex flex-col items-center gap-3">
                <span className="text-xs font-inter font-medium text-wk-metaGrey">
                  v{compareVersion.version_number}
                </span>
                <SimpleCanvas state={compareState} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <span className="text-xs font-inter font-medium text-wk-metaGrey">
                Drag to compare · Current | v{compareVersion.version_number}
              </span>
              <div
                ref={containerRef}
                className="relative rounded-lg overflow-hidden shadow-xl cursor-ew-resize select-none"
                onMouseDown={handleMouseDown}
              >
                {/* Background (Current) */}
                <SimpleCanvas state={{
                  headline: currentState.headline,
                  subline: currentState.subline,
                  cta: currentState.cta,
                  metadata: currentState.metadata,
                  templateFamily: currentState.templateFamily,
                  colorMode: currentState.colorMode,
                  typographyMode: currentState.typographyMode,
                  format: currentState.format,
                  imageUrl: currentState.imageUrl,
                  imageRole: currentState.imageRole,
                  logoPosition: currentState.logoPosition,
                  density: currentState.density,
                  titleScale: currentState.titleScale,
                  imageScale: currentState.imageScale,
                  greenUsage: currentState.greenUsage,
                  cropZoom: currentState.cropZoom,
                  focalX: currentState.focalX,
                  focalY: currentState.focalY,
                }} />
                {/* Foreground clipped (Version) */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
                >
                  <SimpleCanvas state={compareState} />
                </div>
                {/* Slider handle */}
                <div
                  className="absolute top-0 bottom-0 w-1 bg-wk-green cursor-ew-resize"
                  style={{ left: `${sliderPosition}%`, transform: "translateX(-50%)" }}
                >
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-wk-green flex items-center justify-center shadow-lg">
                    <ChevronLeft className="w-3 h-3 text-white" />
                    <ChevronRight className="w-3 h-3 text-white" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-wk-softGrey flex items-center justify-between shrink-0">
          <div className="text-[11px] text-wk-metaGrey font-inter">
            Comparing current state with version saved {new Date(compareVersion.created_at).toLocaleString()}
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-inter font-medium bg-wk-ink text-white hover:bg-wk-softBlack transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}