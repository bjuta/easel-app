import { useState, useRef, useCallback, useEffect } from "react";
import type { EditorState } from "../../page";
import {
  ASPECT_RATIOS,
  COLOR_STYLES,
  getFontClass,
  resolveTypeLabel,
  Logo,
} from "./shared";

interface CompositionProps {
  state: EditorState;
}

export default function BeforeAfterSplit({ state }: CompositionProps) {
  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;
  const colors = COLOR_STYLES[state.colorMode] || COLOR_STYLES["Clean Editorial White"];
  const hasImage = !!state.imageUrl;
  const isLight = state.colorMode === "Clean Editorial White" || state.colorMode === "Object Gallery" || state.colorMode === "Paper";

  const baseStyle: React.CSSProperties = {
    width: ar.w,
    height: ar.h,
    backgroundColor: colors.bg,
    color: colors.text,
    position: "relative",
    overflow: "hidden",
    flexShrink: 0,
    fontFamily: "inherit",
    display: "flex",
    flexDirection: "column",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const accentStyle = { color: colors.accent };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  const isStory = state.format === "story";
  const isPortrait = state.format === "portrait";
  const isBanner = state.format === "banner";

  const splitHeight = isStory ? "55%" : isPortrait ? "45%" : isBanner ? "70%" : "55%";

  // ─── Draggable slider state ──────────────────────────────
  const [sliderPct, setSliderPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const clamp = (v: number) => Math.max(5, Math.min(95, v));

  const updateFromClientX = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    setSliderPct(clamp((x / rect.width) * 100));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => updateFromClientX(e.clientX);
    const onUp = () => setDragging(false);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) updateFromClientX(e.touches[0].clientX);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onUp);
    };
  }, [dragging, updateFromClientX]);

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={!isLight} />

      {/* Split comparison area */}
      <div
        ref={containerRef}
        style={{
          position: "relative",
          width: "100%",
          height: splitHeight,
          flexShrink: 0,
          zIndex: 1,
          overflow: "hidden",
          cursor: dragging ? "grabbing" : "ew-resize",
        }}
      >
        {/* BEFORE layer — full width, desaturated */}
        <div style={{ position: "absolute", inset: 0 }}>
          {hasImage ? (
            <>
              <img
                src={state.imageUrl}
                alt="Before"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: `${state.focalX}% ${state.focalY}%`,
                  filter: "saturate(0.3) brightness(0.85)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: isLight
                    ? "linear-gradient(to right, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.05) 100%)"
                    : "linear-gradient(to right, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.05) 100%)",
                  zIndex: 1,
                }}
              />
            </>
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                backgroundColor: isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                paddingLeft: "8%",
              }}
            >
              <span className="font-inter" style={{ fontSize: 10, color: colors.meta }}>
                Before
              </span>
            </div>
          )}
        </div>

        {/* AFTER layer — clipped from slider position to right edge */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: `${sliderPct}%`,
            right: 0,
            bottom: 0,
            overflow: "hidden",
          }}
        >
          {hasImage ? (
            <img
              src={state.imageUrl}
              alt="After"
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                width: `${(100 / (100 - sliderPct)) * 100}%`,
                height: "100%",
                objectFit: "cover",
                objectPosition: `${state.focalX}% ${state.focalY}%`,
                transform: "scaleX(-1)",
                transformOrigin: "center center",
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                backgroundColor: isLight ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.03)",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                paddingRight: "8%",
              }}
            >
              <span className="font-inter" style={{ fontSize: 10, color: colors.meta }}>
                After
              </span>
            </div>
          )}
        </div>

        {/* Divider line */}
        <div
          style={{
            position: "absolute",
            left: `${sliderPct}%`,
            top: 0,
            bottom: 0,
            width: 2,
            backgroundColor: isLight ? "#ffffff" : "rgba(255,255,255,0.9)",
            zIndex: 5,
            transform: "translateX(-50%)",
            boxShadow: "0 0 12px rgba(0,0,0,0.15)",
            pointerEvents: "none",
          }}
        />

        {/* Draggable handle */}
        <div
          onMouseDown={handleMouseDown}
          onTouchStart={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          style={{
            position: "absolute",
            left: `${sliderPct}%`,
            top: "50%",
            transform: "translate(-50%, -50%)",
            width: 36,
            height: 36,
            borderRadius: "50%",
            backgroundColor: "#ffffff",
            border: "2px solid var(--wk-green)",
            zIndex: 6,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: dragging
              ? "0 4px 16px rgba(0,0,0,0.25)"
              : "0 2px 8px rgba(0,0,0,0.15)",
            cursor: dragging ? "grabbing" : "grab",
            transition: dragging ? "none" : "box-shadow 0.15s ease",
            userSelect: "none",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
            <div
              style={{
                width: 1.5,
                height: 12,
                backgroundColor: "var(--wk-green)",
                borderRadius: 1,
              }}
            />
            <div
              style={{
                width: 1.5,
                height: 12,
                backgroundColor: "var(--wk-green)",
                borderRadius: 1,
              }}
            />
          </div>
        </div>

        {/* BEFORE label badge */}
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            zIndex: 3,
            padding: "3px 10px",
            borderRadius: 10,
            backgroundColor: isLight ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.15)",
            backdropFilter: "blur(4px)",
            pointerEvents: "none",
          }}
        >
          <span
            className="font-inter"
            style={{
              fontSize: 8,
              fontWeight: 700,
              color: "#ffffff",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            Before
          </span>
        </div>

        {/* AFTER label badge — follows slider */}
        <div
          style={{
            position: "absolute",
            top: 12,
            left: `${Math.min(sliderPct + 2, 86)}%`,
            zIndex: 3,
            padding: "3px 10px",
            borderRadius: 10,
            backgroundColor: "var(--wk-green)",
            backdropFilter: "blur(4px)",
            pointerEvents: "none",
            opacity: sliderPct < 90 ? 1 : 0,
            transition: "opacity 0.2s ease",
          }}
        >
          <span
            className="font-inter"
            style={{
              fontSize: 8,
              fontWeight: 700,
              color: "#ffffff",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            After
          </span>
        </div>

        {/* Drag hint — appears briefly on mount */}
        <div
          style={{
            position: "absolute",
            bottom: 10,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 7,
            padding: "4px 10px",
            borderRadius: 10,
            backgroundColor: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(4px)",
            pointerEvents: "none",
            opacity: dragging ? 0 : 0.8,
            transition: "opacity 0.4s ease",
          }}
        >
          <span
            className="font-inter"
            style={{
              fontSize: 8,
              fontWeight: 600,
              color: "#ffffff",
              letterSpacing: "0.04em",
            }}
          >
            &lt; Drag to compare &gt;
          </span>
        </div>
      </div>

      {/* Bottom content area */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: isStory ? "16px 20px 140px" : isPortrait ? "16px 20px" : isBanner ? "14px 24px" : "16px 22px",
        }}
      >
        {/* Type label */}
        {state.entityType && (
          <p
            className="font-inter"
            style={{
              ...accentStyle,
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: 6,
            }}
          >
            {typeLabel}
          </p>
        )}

        {/* Headline */}
        {state.headline && (
          <h2
            className={`${getFontClass(state.typographyMode, "headline")}`}
            style={{
              ...textStyle,
              fontSize: isBanner ? 21 : isStory ? 15 : isPortrait ? 17 : 19,
              fontWeight: 700,
              lineHeight: 1.15,
              marginBottom: 4,
              letterSpacing: "-0.01em",
            }}
          >
            {state.headline}
          </h2>
        )}

        {/* Subline */}
        {state.subline && (
          <p
            className={`${getFontClass(state.typographyMode, "body")}`}
            style={{
              ...metaStyle,
              fontSize: isStory ? 9 : 10,
              lineHeight: 1.45,
              marginBottom: 12,
            }}
          >
            {state.subline}
          </p>
        )}

        {/* Detail row — before/after metrics */}
        <div style={{ display: "flex", gap: 16, marginBottom: 14 }}>
          <div>
            <p
              className="font-inter"
              style={{
                ...metaStyle,
                fontSize: 8,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              Before
            </p>
            <p
              className="font-inter"
              style={{ ...textStyle, fontSize: 11, fontWeight: 700, lineHeight: 1.3 }}
            >
              3.2s load time
            </p>
          </div>
          <div
            style={{
              width: 1,
              backgroundColor: isLight ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.1)",
            }}
          />
          <div>
            <p
              className="font-inter"
              style={{
                ...metaStyle,
                fontSize: 8,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              After
            </p>
            <p
              className="font-inter"
              style={{ ...accentStyle, fontSize: 11, fontWeight: 700, lineHeight: 1.3 }}
            >
              0.8s load time
            </p>
          </div>
        </div>

        {/* CTA */}
        {state.cta && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: isStory ? "7px 16px" : "8px 20px",
              borderRadius: 20,
              backgroundColor: "var(--wk-green)",
              color: "#ffffff",
              fontSize: isStory ? 9 : 10,
              fontWeight: 700,
              letterSpacing: "0.02em",
              cursor: "default",
              alignSelf: "flex-start",
            }}
          >
            {state.cta}
          </div>
        )}
      </div>
    </div>
  );
}