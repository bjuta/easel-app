import type { EditorState } from "../page";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useEffect, useState, lazy, Suspense, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { Image, CheckCircle2, ChevronDown, LayoutGrid } from "lucide-react";
import { OUTPUT_FORMATS, getCompositionLabel, getSafeCompositionLabel, type CompositionType } from "@/types/workspace";
import { ASPECT_RATIOS } from "./compositions/shared";
import SpecimenCanvas from "./SpecimenCanvas";

interface CanvasProps {
  state: EditorState;
}

const compositionMap: Record<string, React.LazyExoticComponent<React.FC<{ state: EditorState }>>> = {
  numbered_list: lazy(() => import("./compositions/NumberedList")),
  hero_text_bottom: lazy(() => import("./compositions/HeroTextBottom")),
  editorial_split: lazy(() => import("./compositions/EditorialSplit")),
  editorial_essay: lazy(() => import("./compositions/EditorialEssay")),
  new_arrivals_grid: lazy(() => import("./compositions/NewArrivalsGrid")),
  announcement_banner: lazy(() => import("./compositions/AnnouncementBanner")),
  playlist_cover: lazy(() => import("./compositions/PlaylistCover")),
  object_grid: lazy(() => import("./compositions/ObjectGrid")),
  centered_minimal: lazy(() => import("./compositions/CenteredMinimal")),
  text_overlay: lazy(() => import("./compositions/TextOverlay")),
  event_card: lazy(() => import("./compositions/EventCard")),
  report_summary: lazy(() => import("./compositions/ReportSummary")),
  brief_highlight: lazy(() => import("./compositions/BriefHighlight")),
  product_showcase: lazy(() => import("./compositions/ProductShowcase")),
  quote_card: lazy(() => import("./compositions/QuoteCard")),
  floating_product: lazy(() => import("./compositions/FloatingProduct")),
  lookbook_spread: lazy(() => import("./compositions/LookbookSpread")),
  campaign_hero: lazy(() => import("./compositions/CampaignHero")),
  product_detail_callouts: lazy(() => import("./compositions/ProductDetailCallouts")),
  before_after_split: lazy(() => import("./compositions/BeforeAfterSplit")),
  split_screen_editorial: lazy(() => import("./compositions/SplitScreenEditorial")),
  layer_cake: lazy(() => import("./compositions/LayerCake")),
  full_width_image_banner: lazy(() => import("./compositions/FullWidthImageBanner")),
};

const legacyTemplateMap: Record<string, string> = {
  "Magazine Spread": "editorial_split",
  "Cultural Index": "object_grid",
  "Full-Bleed Question": "hero_text_bottom",
  "Signal Card": "centered_minimal",
  "Guide Object": "centered_minimal",
  "Chart Top 10": "numbered_list",
  "Chart Top 5": "numbered_list",
  "Ranked Top 10": "numbered_list",
  "Ranked Top 5": "numbered_list",
  "Artist Spotlight": "editorial_split",
  "Profile Spotlight": "editorial_split",
  "Release Announcement": "announcement_banner",
  "Launch Announcement": "announcement_banner",
  "Playlist Cover": "playlist_cover",
  "Collection Cover": "playlist_cover",
  "Editorial Essay": "editorial_essay",
};

// ── Zoom & Grid Constants ──
const MIN_USER_ZOOM = 0.25;
const MAX_USER_ZOOM = 4;
const ZOOM_STEP = 0.1;
const WHEEL_ZOOM_SPEED = 0.005;
const GRID_SIZE = 20;
const GRID_MAJOR_EVERY = 5; // major line every 5 grid cells (100px)

function CompositionLoader({ state }: { state: EditorState }) {
  const type = state.compositionType;
  const effectiveType = compositionMap[type] ? type : legacyTemplateMap[state.templateFamily] || "editorial_split";
  const Comp = compositionMap[effectiveType] || compositionMap.editorial_split;

  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;
  const fallbackStyle: React.CSSProperties = {
    width: ar.w,
    height: ar.h,
    backgroundColor: "#f3f4f6",
    position: "relative",
    overflow: "hidden",
  };

  return (
    <Suspense fallback={<div style={fallbackStyle} className="animate-pulse" />}>
      <Comp state={state} />
    </Suspense>
  );
}

export default function Canvas({ state }: CanvasProps) {
  const { organizationId } = useBrandConfig();
  const {
    canUseAllFormats,
    allowedFormats,
    canRemoveWatermark,
  } = useSubscription(organizationId);
  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;

  // ── State ──
  const [isDragOver, setIsDragOver] = useState(false);
  const [dropFlash, setDropFlash] = useState(false);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [autoFitScale, setAutoFitScale] = useState(1);
  const [userZoom, setUserZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [compDropdownOpen, setCompDropdownOpen] = useState(false);

  // ── Panning state ──
  const [isPanning, setIsPanning] = useState(false);
  const [isScrollable, setIsScrollable] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null);

  const allCompositions = Object.keys(compositionMap).sort() as CompositionType[];

  // ── Effective scale ──
  const effectiveScale = autoFitScale * userZoom;
  const displayZoomPercent = Math.round(effectiveScale * 100);

  // ── Auto-fit scale via ResizeObserver ──
  useEffect(() => {
    if (!canvasWrapRef.current) return;
    const el = canvasWrapRef.current;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const availableW = entry.contentRect.width;
        const availableH = entry.contentRect.height;
        const scaleW = (availableW - 32) / ar.w;
        const scaleH = (availableH - 32) / ar.h;
        const scale = Math.min(scaleW, scaleH);
        setAutoFitScale(Math.max(0.15, scale));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ar.w, ar.h]);

  // ── Check scrollability ──
  const checkScrollable = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2;
    setIsScrollable(hasOverflow);
  }, []);

  useEffect(() => {
    checkScrollable();
  }, [effectiveScale, checkScrollable]);

  // Also re-check on resize of the scroll container
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => checkScrollable());
    ro.observe(el);
    return () => ro.disconnect();
  }, [checkScrollable]);

  // ── Enforce allowed formats ──
  useEffect(() => {
    if (!canUseAllFormats && !allowedFormats.includes(state.format)) {
      state.setFormat("feed");
    }
  }, [canUseAllFormats, allowedFormats, state.format, state.setFormat]);

  // ── Zoom handlers ──
  const clampZoom = (z: number) => Math.max(MIN_USER_ZOOM, Math.min(MAX_USER_ZOOM, Math.round(z * 100) / 100));

  const zoomIn = useCallback(() => {
    setUserZoom((prev) => clampZoom(prev + ZOOM_STEP));
  }, []);

  const zoomOut = useCallback(() => {
    setUserZoom((prev) => clampZoom(prev - ZOOM_STEP));
  }, []);

  const resetZoom = useCallback(() => {
    setUserZoom(1);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    // Ctrl/Cmd + scroll = zoom (standard convention)
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY * WHEEL_ZOOM_SPEED;
      setUserZoom((prev) => clampZoom(prev + delta));
    }
  }, []);

  // Direct scroll-to-zoom when canvas fits in viewport
  const handleDirectWheelZoom = useCallback((e: WheelEvent) => {
    // Only intercept if no modifier keys
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const fitsWidth = container.scrollWidth <= container.clientWidth + 2;
    const fitsHeight = container.scrollHeight <= container.clientHeight + 2;
    if (!fitsWidth && !fitsHeight) return; // let native scroll work when zoomed in

    e.preventDefault();
    const delta = -e.deltaY * WHEEL_ZOOM_SPEED;
    setUserZoom((prev) => clampZoom(prev + delta));
  }, []);

  // Attach non-React passive wheel listener for direct scroll zoom
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.addEventListener("wheel", handleDirectWheelZoom, { passive: false });
    return () => el.removeEventListener("wheel", handleDirectWheelZoom);
  }, [handleDirectWheelZoom]);

  // ── Click-and-drag panning ──
  const handlePanStart = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    // Don't start panning if the target is an interactive element
    const target = e.target as HTMLElement;
    if (target.closest("button, a, input, select, textarea, [role='button']")) return;

    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    setIsPanning(true);
    e.preventDefault();
  }, []);

  useEffect(() => {
    if (!isPanning) return;

    const handlePanMove = (e: MouseEvent) => {
      if (!panStartRef.current || !scrollContainerRef.current) return;
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      scrollContainerRef.current.scrollLeft = panStartRef.current.scrollLeft - dx;
      scrollContainerRef.current.scrollTop = panStartRef.current.scrollTop - dy;
    };

    const handlePanEnd = () => {
      setIsPanning(false);
      panStartRef.current = null;
    };

    window.addEventListener("mousemove", handlePanMove);
    window.addEventListener("mouseup", handlePanEnd);
    return () => {
      window.removeEventListener("mousemove", handlePanMove);
      window.removeEventListener("mouseup", handlePanEnd);
    };
  }, [isPanning]);

  // Keyword: Space+drag also pans (industry standard)
  useEffect(() => {
    if (isPanning) return; // already handled by mouse pan above

    let spaceDown = false;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " && !e.repeat && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        spaceDown = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === " ") {
        spaceDown = false;
        if (isPanning) {
          setIsPanning(false);
          panStartRef.current = null;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isPanning]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "0") {
        e.preventDefault();
        resetZoom();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "=") {
        e.preventDefault();
        zoomIn();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "-") {
        e.preventDefault();
        zoomOut();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [zoomIn, zoomOut, resetZoom]);

  // ── Drag & drop ──
  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const raw = e.dataTransfer.getData("application/json");
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw) as {
        url?: string;
        id?: number;
        name?: string;
        type?: string;
      };
      if (parsed.type !== "image" || !parsed.url) return;

      state.setImageUrl(parsed.url);
      setDropFlash(true);
      setTimeout(() => setDropFlash(false), 1200);

      if (parsed.id) {
        supabase
          .from("studio_source_assets")
          .select("id")
          .eq("id", parsed.id)
          .maybeSingle()
          .then(({ data }) => {
            if (data) {
              console.log("Source asset selected:", data.id);
            }
          });
      }
    } catch {
      // ignore malformed drop data
    }
  }

  // ── Grid background style ──
  const gridStyle: React.CSSProperties | undefined = showGrid
    ? {
        backgroundImage: `
          linear-gradient(to right, rgba(0,0,0,0.05) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(0,0,0,0.05) 1px, transparent 1px),
          linear-gradient(to right, rgba(0,0,0,0.10) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(0,0,0,0.10) 1px, transparent 1px)
        `,
        backgroundSize: [
          `${GRID_SIZE}px ${GRID_SIZE}px`,
          `${GRID_SIZE}px ${GRID_SIZE}px`,
          `${GRID_SIZE * GRID_MAJOR_EVERY}px ${GRID_SIZE * GRID_MAJOR_EVERY}px`,
          `${GRID_SIZE * GRID_MAJOR_EVERY}px ${GRID_SIZE * GRID_MAJOR_EVERY}px`,
        ].join(", "),
      }
    : undefined;

  return (
    <div
      ref={canvasWrapRef}
      className="flex flex-col items-center justify-center h-full w-full bg-[#fafafa] rounded-lg relative"
    >
      {/* ── Format Switcher ── */}
      <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1 -mx-4 px-4 shrink-0">
        {OUTPUT_FORMATS
          .filter((fmt) => canUseAllFormats || allowedFormats.includes(fmt.key))
          .map((fmt) => (
            <button
              key={fmt.key}
              onClick={() => state.setFormat(fmt.key)}
              className={`px-3 py-1 rounded-full text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.format === fmt.key
                  ? "bg-wk-ink text-white"
                  : "bg-white text-wk-metaGrey hover:text-wk-ink border border-wk-softGrey"
              }`}
            >
              {fmt.label}
            </button>
          ))}
      </div>

      {/* ── Composition Switcher ── */}
      {state.specimenMode ? (
        <div className="flex items-center gap-1.5 mb-2 shrink-0">
          <span className="text-[10px] font-inter text-easel-green bg-easel-green/10 border border-easel-green/20 px-2 py-0.5 rounded-full">
            Specimen Mode · {(state.designSchool || "auto").replace(/_/g, " ")}
          </span>
        </div>
      ) : (
        <div className="relative mb-2 shrink-0">
          <button
            onClick={() => setCompDropdownOpen(!compDropdownOpen)}
            onBlur={() => setTimeout(() => setCompDropdownOpen(false), 150)}
            className="flex items-center gap-1.5 text-[10px] font-inter font-medium text-wk-metaGrey bg-white border border-wk-softGrey px-2.5 py-1 rounded-full hover:text-wk-ink hover:border-easel-green/30 transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-3 h-3 text-easel-green" />
            <span>{getSafeCompositionLabel(state.compositionType)}</span>
            <ChevronDown className={`w-3 h-3 transition-transform ${compDropdownOpen ? "rotate-180" : ""}`} />
          </button>

          {compDropdownOpen && (
            <div className="absolute top-full mt-1 left-0 z-50 bg-white border border-wk-softGrey rounded-lg shadow-xl max-h-64 overflow-y-auto w-52">
              <div className="px-2.5 py-1.5 border-b border-wk-softGrey/50">
                <span className="text-[9px] font-inter font-semibold text-wk-metaGrey uppercase tracking-wider">
                  All Compositions
                </span>
              </div>
              {allCompositions.map((comp) => {
                const isActive = state.compositionType === comp;
                return (
                  <button
                    key={comp}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      state.setCompositionType(comp);
                      setCompDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-[11px] font-inter transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-easel-green/10 text-easel-green font-semibold"
                        : "text-wk-ink hover:bg-wk-softGrey/30"
                    }`}
                  >
                    {getCompositionLabel(comp)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Scrollable Canvas Container ── */}
      <div
        ref={scrollContainerRef}
        className={`flex-1 w-full overflow-auto flex items-start justify-center select-none ${
          isPanning
            ? "cursor-grabbing"
            : isScrollable
              ? "cursor-grab"
              : ""
        }`}
        style={{ padding: effectiveScale > 1 ? "24px" : "8px" }}
        onMouseDown={handlePanStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div
          className={`relative rounded-lg overflow-hidden transition-shadow duration-200 ${
            isDragOver ? "ring-2 ring-easel-green ring-offset-2 ring-offset-[#fafafa]" : "shadow-2xl"
          }`}
          style={{
            width: ar.w * effectiveScale,
            height: ar.h * effectiveScale,
            flexShrink: 0,
          }}
        >
          {/* Drop overlay */}
          {isDragOver && (
            <div className="absolute inset-0 z-50 bg-easel-green/20 backdrop-blur-[2px] flex items-center justify-center border-2 border-dashed border-easel-green rounded-lg pointer-events-none">
              <div className="bg-white rounded-lg px-4 py-2.5 shadow-lg flex items-center gap-2">
                <Image className="w-4 h-4 text-easel-green" />
                <span className="text-xs font-inter font-medium text-ink-black">Drop image to apply</span>
              </div>
            </div>
          )}

          {/* Flash confirmation */}
          {dropFlash && (
            <div className="absolute inset-0 z-50 bg-easel-green/10 flex items-center justify-center pointer-events-none animate-pulse">
              <div className="bg-white rounded-lg px-4 py-2.5 shadow-lg flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-easel-green" />
                <span className="text-xs font-inter font-medium text-ink-black">Image applied</span>
              </div>
            </div>
          )}

          <div className="relative">
            <div
              style={{
                width: ar.w * effectiveScale,
                height: ar.h * effectiveScale,
                overflow: "hidden",
                ...gridStyle,
              }}
            >
              <div
                style={{
                  width: ar.w,
                  height: ar.h,
                  transform: `scale(${effectiveScale})`,
                  transformOrigin: "top left",
                }}
              >
                {state.specimenMode ? (
                  <SpecimenCanvas state={state} />
                ) : (
                  <CompositionLoader state={state} />
                )}
              </div>
            </div>
            {!canRemoveWatermark && !state.specimenMode && (
              <div className="absolute bottom-3 right-3 z-10 pointer-events-none select-none">
                <span className="text-[9px] font-inter font-semibold text-white/50 bg-black/25 px-2 py-1 rounded-sm tracking-wider uppercase">
                  Easel
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Dimensions Label ── */}
      <p className="text-[11px] text-wk-metaGrey mt-2 font-inter shrink-0">
        {ar.w} &times; {ar.h} · {displayZoomPercent}%
      </p>

      {/* ── Zoom Controls (floating) ── */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-0.5 bg-white/90 backdrop-blur-sm border border-wk-softGrey rounded-full px-1 py-1 shadow-lg">
        {/* Zoom out */}
        <button
          onClick={zoomOut}
          disabled={userZoom <= MIN_USER_ZOOM}
          className="w-7 h-7 flex items-center justify-center rounded-full text-wk-metaGrey hover:text-wk-ink hover:bg-wk-softGrey/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          title="Zoom out (Ctrl+-)"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>

        {/* Zoom percentage (click to reset) */}
        <button
          onClick={resetZoom}
          className="min-w-[44px] h-7 flex items-center justify-center rounded-full text-[11px] font-inter font-semibold text-wk-ink hover:bg-wk-softGrey/20 transition-colors cursor-pointer"
          title="Reset zoom (Ctrl+0)"
        >
          {displayZoomPercent}%
        </button>

        {/* Zoom in */}
        <button
          onClick={zoomIn}
          disabled={userZoom >= MAX_USER_ZOOM}
          className="w-7 h-7 flex items-center justify-center rounded-full text-wk-metaGrey hover:text-wk-ink hover:bg-wk-softGrey/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          title="Zoom in (Ctrl+=)"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>

        {/* Divider */}
        <div className="w-px h-4 bg-wk-softGrey mx-0.5" />

        {/* Fit to screen */}
        <button
          onClick={resetZoom}
          className="w-7 h-7 flex items-center justify-center rounded-full text-wk-metaGrey hover:text-wk-ink hover:bg-wk-softGrey/30 transition-colors cursor-pointer"
          title="Fit to screen"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 3 21 3 21 9" />
            <polyline points="9 21 3 21 3 15" />
            <line x1="21" y1="3" x2="14" y2="10" />
            <line x1="3" y1="21" x2="10" y2="14" />
          </svg>
        </button>

        {/* Toggle grid */}
        <button
          onClick={() => setShowGrid(!showGrid)}
          className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors cursor-pointer ${
            showGrid ? "text-wk-ink bg-wk-softGrey/50" : "text-wk-metaGrey hover:text-wk-ink hover:bg-wk-softGrey/30"
          }`}
          title={showGrid ? "Hide grid" : "Show grid"}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
          </svg>
        </button>
      </div>
    </div>
  );
}