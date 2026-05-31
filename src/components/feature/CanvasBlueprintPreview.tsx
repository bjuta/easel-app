import { memo } from "react";
import type { CanvasDocument, CanvasDocumentLayer } from "@/lib/easel-api/artDirection";

// ═══════════════════════════════════════════════════════════════
// Canvas Blueprint Preview v0.7
// DOM-based renderer for canvas documents derived from blueprint.
// Supports: text, image, logo, shape, cta, group, safe zones.
// Read-only only. Does NOT insert into editable canvas.
// ═══════════════════════════════════════════════════════════════

interface CanvasBlueprintPreviewProps {
  canvasDocument: CanvasDocument;
  renderMode: "wireframe" | "styled_preview";
  /** Visual container width in pixels (canvas will scale to fit) */
  displayWidth?: number;
  /** Whether to show safe zone overlays */
  showSafeZones?: boolean;
  /** Whether to show layer labels */
  showLabels?: boolean;
  /** Callback when user hovers a layer */
  onLayerHover?: (layerId: string | null) => void;
  /** Highlighted layer ID */
  highlightedLayerId?: string | null;
}

// Layer type colors for wireframe mode
const LAYER_TYPE_COLORS: Record<string, { border: string; bg: string; text: string }> = {
  text: { border: "#c45d3a", bg: "rgba(196,93,58,0.06)", text: "#c45d3a" },
  image: { border: "#2563eb", bg: "rgba(37,99,235,0.06)", text: "#2563eb" },
  logo: { border: "#7c3aed", bg: "rgba(124,58,237,0.06)", text: "#7c3aed" },
  shape: { border: "#059669", bg: "rgba(5,150,105,0.06)", text: "#059669" },
  cta: { border: "#d97706", bg: "rgba(217,119,6,0.08)", text: "#d97706" },
  group: { border: "#6b7280", bg: "rgba(107,114,128,0.04)", text: "#6b7280" },
};

// ─── Layer Renderer ─────────────────────────────────────────────

function RenderLayer({
  layer,
  scale,
  renderMode,
  showLabels,
  highlighted,
  onHover,
}: {
  layer: CanvasDocumentLayer;
  scale: number;
  renderMode: "wireframe" | "styled_preview";
  showLabels: boolean;
  highlighted: boolean;
  onHover?: (id: string | null) => void;
}) {
  const x = layer.x * scale;
  const y = layer.y * scale;
  const w = layer.width * scale;
  const h = layer.height * scale;

  const styles = (layer.styles || {}) as Record<string, unknown>;
  const contentBinding = (layer.contentBinding || {}) as Record<string, unknown>;
  const typeColors = LAYER_TYPE_COLORS[layer.type] || LAYER_TYPE_COLORS.shape;

  // ── Base positioning wrapper ──
  const baseStyle: React.CSSProperties = {
    position: "absolute",
    left: x,
    top: y,
    width: w,
    height: h,
    boxSizing: "border-box",
    overflow: "hidden",
    transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
    zIndex: layer.zIndex || 1,
    transition: "outline 0.15s",
    outline: highlighted ? "2px solid #c45d3a" : "none",
  };

  // ── Wireframe rendering ──
  if (renderMode === "wireframe") {
    return (
      <div
        style={baseStyle}
        onMouseEnter={() => onHover?.(layer.id)}
        onMouseLeave={() => onHover?.(null)}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            border: `1.5px dashed ${typeColors.border}`,
            backgroundColor: typeColors.bg,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
          }}
        >
          {showLabels && (
            <div
              style={{
                position: "absolute",
                top: 2,
                left: 4,
                fontSize: Math.max(8, 9 * scale),
                color: typeColors.text,
                fontFamily: "monospace",
                lineHeight: 1.2,
                whiteSpace: "nowrap",
                maxWidth: "100%",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {layer.id}
            </div>
          )}
          <WireframeLayerContent type={layer.type} role={layer.role} scale={scale} typeColors={typeColors} />
        </div>
      </div>
    );
  }

  // ── Styled preview rendering ──
  return (
    <StyledLayer
      layer={layer}
      styles={styles}
      contentBinding={contentBinding}
      baseStyle={baseStyle}
      scale={scale}
      showLabels={showLabels}
      onHover={onHover}
    />
  );
}

// ─── Wireframe content by layer type ──────────────────────────

function WireframeLayerContent({
  type,
  role,
  scale,
  typeColors,
}: {
  type: string;
  role: string;
  scale: number;
  typeColors: { border: string; bg: string; text: string };
}) {
  const iconSize = Math.max(12, 16 * scale);
  const fontSize = Math.max(9, 11 * scale);

  const icons: Record<string, string> = {
    text: "ri-text",
    image: "ri-image-line",
    logo: "ri-medal-line",
    shape: "ri-shape-line",
    cta: "ri-cursor-line",
    group: "ri-group-line",
  };

  return (
    <div style={{ textAlign: "center", color: typeColors.text }}>
      <div style={{ width: iconSize, height: iconSize, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 2px" }}>
        <i className={icons[type] || "ri-layout-line"} style={{ fontSize: iconSize }} />
      </div>
      <div style={{ fontSize, fontFamily: "monospace", opacity: 0.8 }}>{role}</div>
    </div>
  );
}

// ─── Styled layer renderer ──────────────────────────────────────

function StyledLayer({
  layer,
  styles,
  contentBinding,
  baseStyle,
  scale,
  showLabels,
  onHover,
}: {
  layer: CanvasDocumentLayer;
  styles: Record<string, unknown>;
  contentBinding: Record<string, unknown>;
  baseStyle: React.CSSProperties;
  scale: number;
  showLabels: boolean;
  onHover?: (id: string | null) => void;
}) {
  const fontSize = styles.fontSize ? Number(styles.fontSize) * scale : 14 * scale;

  // Text layer
  if (layer.type === "text") {
    const text = String(contentBinding.text || "Sample text");
    return (
      <div
        style={{
          ...baseStyle,
          fontFamily: String(styles.fontFamily || "Inter"),
          fontWeight: Number(styles.fontWeight || 400),
          fontSize: `${fontSize}px`,
          lineHeight: Number(styles.lineHeight || 1.5),
          color: String(styles.color || "#2a1810"),
          wordBreak: "break-word",
          padding: "2px 4px",
          display: "flex",
          alignItems: "flex-start",
          overflow: "hidden",
        }}
        onMouseEnter={() => onHover?.(layer.id)}
        onMouseLeave={() => onHover?.(null)}
        title={showLabels ? `${layer.id} (${layer.role})` : undefined}
      >
        <span style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: String(contentBinding.maxLines || 10), overflow: "hidden" }}>
          {text}
        </span>
      </div>
    );
  }

  // CTA layer
  if (layer.type === "cta") {
    const text = String(contentBinding.text || "Click Here");
    const bgColor = String(styles.backgroundColor || "#2a1810");
    const color = String(styles.color || "#ffffff");
    const borderRadius = styles.borderRadius ? String(styles.borderRadius) : "6px";
    return (
      <div
        style={{
          ...baseStyle,
          backgroundColor: bgColor,
          color,
          borderRadius,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: String(styles.fontFamily || "Inter"),
          fontWeight: Number(styles.fontWeight || 600),
          fontSize: `${fontSize}px`,
          cursor: "default",
          userSelect: "none",
        }}
        onMouseEnter={() => onHover?.(layer.id)}
        onMouseLeave={() => onHover?.(null)}
        title={showLabels ? `${layer.id} (CTA)` : undefined}
      >
        {text}
      </div>
    );
  }

  // Image placeholder layer
  if (layer.type === "image") {
    const isHero = String(contentBinding.role || "").toLowerCase() === "hero";
    return (
      <div
        style={{
          ...baseStyle,
          backgroundColor: "#e8e6e3",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 4,
        }}
        onMouseEnter={() => onHover?.(layer.id)}
        onMouseLeave={() => onHover?.(null)}
        title={showLabels ? `${layer.id} (image)` : undefined}
      >
        <i className="ri-image-2-line" style={{ fontSize: Math.max(16, 24 * scale), color: "#7a7068", opacity: 0.7 }} />
        <span style={{ fontSize: Math.max(8, 10 * scale), color: "#7a7068", fontFamily: "Inter", opacity: 0.7 }}>
          {isHero ? "Hero Image" : layer.role || "Image"}
        </span>
      </div>
    );
  }

  // Logo placeholder layer
  if (layer.type === "logo") {
    return (
      <div
        style={{
          ...baseStyle,
          backgroundColor: "transparent",
          border: "1.5px solid #eceae6",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          flexDirection: "column",
        }}
        onMouseEnter={() => onHover?.(layer.id)}
        onMouseLeave={() => onHover?.(null)}
        title={showLabels ? `${layer.id} (logo)` : undefined}
      >
        <i className="ri-medal-line" style={{ fontSize: Math.max(12, 16 * scale), color: "#7a7068", opacity: 0.7 }} />
        <span style={{ fontSize: Math.max(7, 9 * scale), color: "#7a7068", fontFamily: "Inter", opacity: 0.7 }}>Logo</span>
      </div>
    );
  }

  // Shape layer
  if (layer.type === "shape") {
    const bgColor = String(styles.backgroundColor || "rgba(42,24,16,0.04)");
    const borderRadius = styles.borderRadius ? String(styles.borderRadius) : "0";
    return (
      <div
        style={{
          ...baseStyle,
          backgroundColor: bgColor,
          borderRadius,
        }}
        onMouseEnter={() => onHover?.(layer.id)}
        onMouseLeave={() => onHover?.(null)}
        title={showLabels ? `${layer.id} (shape)` : undefined}
      />
    );
  }

  // Group layer
  if (layer.type === "group") {
    return (
      <div
        style={{
          ...baseStyle,
          border: "1px dashed #eceae6",
          backgroundColor: "transparent",
        }}
        onMouseEnter={() => onHover?.(layer.id)}
        onMouseLeave={() => onHover?.(null)}
        title={showLabels ? `${layer.id} (group)` : undefined}
      />
    );
  }

  // Fallback
  return (
    <div
      style={{
        ...baseStyle,
        backgroundColor: "rgba(0,0,0,0.03)",
        border: "1px dashed #7a7068",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <span style={{ fontSize: Math.max(8, 10 * scale), color: "#7a7068" }}>{layer.type}</span>
    </div>
  );
}

// ─── Safe Zone Overlay ──────────────────────────────────────────

function SafeZoneOverlay({
  safeZone,
  scale,
  canvasWidth,
  canvasHeight,
}: {
  safeZone: { name: string; top: number; bottom: number; left: number; right: number };
  scale: number;
  canvasWidth: number;
  canvasHeight: number;
}) {
  const scaledW = canvasWidth * scale;
  const scaledH = canvasHeight * scale;

  const rects: Array<{
    x: number; y: number; w: number; h: number;
  }> = [];

  if (safeZone.name === "top" && safeZone.bottom > 0) {
    rects.push({ x: 0, y: 0, w: scaledW, h: safeZone.bottom * scale });
  }
  if (safeZone.name === "bottom" && safeZone.top < canvasHeight) {
    rects.push({ x: 0, y: safeZone.top * scale, w: scaledW, h: (canvasHeight - safeZone.top) * scale });
  }
  if (safeZone.name === "left" && safeZone.right > 0) {
    rects.push({ x: 0, y: 0, w: safeZone.right * scale, h: scaledH });
  }
  if (safeZone.name === "right" && safeZone.left < canvasWidth) {
    rects.push({ x: safeZone.left * scale, y: 0, w: (canvasWidth - safeZone.left) * scale, h: scaledH });
  }

  return (
    <>
      {rects.map((rect, i) => (
        <div
          key={`${safeZone.name}_${i}`}
          style={{
            position: "absolute",
            left: rect.x,
            top: rect.y,
            width: rect.w,
            height: rect.h,
            backgroundColor: "rgba(196,93,58,0.06)",
            border: "1px dashed rgba(196,93,58,0.4)",
            boxSizing: "border-box",
            zIndex: 999,
            pointerEvents: "none",
          }}
          title={`Safe zone: ${safeZone.name}`}
        />
      ))}
    </>
  );
}

// ─── Main Preview Component ──────────────────────────────────────

export const CanvasBlueprintPreview = memo(function CanvasBlueprintPreview({
  canvasDocument,
  renderMode,
  displayWidth = 400,
  showSafeZones = true,
  showLabels = true,
  onLayerHover,
  highlightedLayerId,
}: CanvasBlueprintPreviewProps) {
  if (!canvasDocument || !canvasDocument.layers) {
    return (
      <div className="flex items-center justify-center h-32 bg-[#faf9f7] rounded-lg border border-[#eceae6]">
        <p className="text-xs text-[#7a7068] font-inter">No canvas document available.</p>
      </div>
    );
  }

  const scale = displayWidth / canvasDocument.width;
  const displayHeight = canvasDocument.height * scale;
  const bgColor = String((canvasDocument.background as Record<string, unknown> | undefined)?.color || "#faf9f7");

  // Sort layers by zIndex before rendering
  const sortedLayers = [...canvasDocument.layers].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

  return (
    <div
      style={{
        position: "relative",
        width: displayWidth,
        height: displayHeight,
        backgroundColor: bgColor,
        overflow: "hidden",
        borderRadius: 8,
        border: "1px solid #eceae6",
        flexShrink: 0,
        userSelect: "none",
      }}
    >
      {/* Background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: bgColor,
        }}
      />

      {/* Safe zones (rendered below layers) */}
      {showSafeZones && canvasDocument.safeZones?.map((sz, i) => (
        <SafeZoneOverlay
          key={`sz_${i}`}
          safeZone={sz}
          scale={scale}
          canvasWidth={canvasDocument.width}
          canvasHeight={canvasDocument.height}
        />
      ))}

      {/* Layers */}
      {sortedLayers.map((layer) => (
        <RenderLayer
          key={layer.id}
          layer={layer}
          scale={scale}
          renderMode={renderMode}
          showLabels={showLabels}
          highlighted={highlightedLayerId === layer.id}
          onHover={onLayerHover}
        />
      ))}

      {/* Wireframe badge */}
      {renderMode === "wireframe" && (
        <div
          style={{
            position: "absolute",
            top: 6,
            right: 6,
            backgroundColor: "rgba(0,0,0,0.6)",
            color: "#fff",
            fontSize: 9,
            padding: "2px 5px",
            borderRadius: 4,
            fontFamily: "monospace",
            letterSpacing: "0.04em",
            zIndex: 1000,
            pointerEvents: "none",
          }}
        >
          WIREFRAME
        </div>
      )}

      {/* Canvas dimensions badge */}
      <div
        style={{
          position: "absolute",
          bottom: 4,
          right: 6,
          backgroundColor: "rgba(0,0,0,0.4)",
          color: "#fff",
          fontSize: 9,
          padding: "1px 5px",
          borderRadius: 4,
          fontFamily: "monospace",
          zIndex: 1000,
          pointerEvents: "none",
        }}
      >
        {canvasDocument.width}×{canvasDocument.height}
      </div>
    </div>
  );
});

export default CanvasBlueprintPreview;