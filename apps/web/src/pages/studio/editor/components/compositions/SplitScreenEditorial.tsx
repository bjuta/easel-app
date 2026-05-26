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

export default function SplitScreenEditorial({ state }: CompositionProps) {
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
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const accentStyle = { color: colors.accent };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  const isStory = state.format === "story";
  const isPortrait = state.format === "portrait";
  const isBanner = state.format === "banner";

  // Stack vertically for portrait/story, side-by-side for feed/banner
  const isStacked = isPortrait || isStory;

  const imageFraction = isBanner ? 0.55 : isStacked ? 0.44 : 0.5;

  return (
    <div style={{ ...baseStyle, flexDirection: isStacked ? "column" : "row" }}>
      <Logo position={state.logoPosition} isLight={!isLight} />

      {/* ── Image Side ──────────────────────────────── */}
      <div
        style={{
          width: isStacked ? "100%" : `${imageFraction * 100}%`,
          height: isStacked ? `${imageFraction * 100}%` : "100%",
          position: "relative",
          overflow: "hidden",
          flexShrink: 0,
          zIndex: 1,
        }}
      >
        {hasImage ? (
          <img
            src={state.imageUrl}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: `${state.focalX}% ${state.focalY}%`,
              transform: `scale(${state.cropZoom / 100})`,
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span className="font-inter" style={{ fontSize: 11, color: colors.meta }}>
              Editorial photo
            </span>
          </div>
        )}

        {/* Subtle vignette on image side */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: isStacked
              ? "linear-gradient(to bottom, transparent 60%, rgba(0,0,0,0.15))"
              : "linear-gradient(to right, transparent 60%, rgba(0,0,0,0.15))",
            pointerEvents: "none",
            zIndex: 1,
          }}
        />

        {/* Image credit line */}
        {hasImage && (
          <div
            style={{
              position: "absolute",
              bottom: isStacked ? 10 : 12,
              right: isStacked ? 12 : 0,
              left: isStacked ? 12 : undefined,
              zIndex: 2,
              display: "flex",
              justifyContent: isStacked ? "flex-end" : "flex-start",
            }}
          >
            <span
              className="font-inter"
              style={{
                fontSize: 7,
                color: "rgba(255,255,255,0.5)",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                writingMode: isStacked ? "horizontal-tb" : "vertical-rl",
                transform: isStacked ? undefined : "rotate(180deg)",
              }}
            >
              Photo: Studio
            </span>
          </div>
        )}
      </div>

      {/* ── Content Side ────────────────────────────── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: isStory
            ? "16px 22px 140px"
            : isPortrait
              ? "18px 22px 20px"
              : isBanner
                ? "28px 32px"
                : "24px 28px",
          position: "relative",
          zIndex: 2,
        }}
      >
        {/* Kicker / category label */}
        {state.entityType && (
          <p
            className="font-inter"
            style={{
              ...accentStyle,
              fontSize: isBanner ? 9 : 8,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              marginBottom: isPortrait ? 6 : 10,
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
              fontSize: isBanner ? 26 : isStory ? 16 : isPortrait ? 19 : 22,
              fontWeight: 700,
              lineHeight: 1.08,
              marginBottom: isPortrait ? 6 : 10,
              letterSpacing: "-0.015em",
              maxWidth: isBanner ? "90%" : "100%",
            }}
          >
            {state.headline}
          </h2>
        )}

        {/* Subline / body copy */}
        {state.subline && (
          <p
            className={`${getFontClass(state.typographyMode, "body")}`}
            style={{
              ...metaStyle,
              fontSize: isBanner ? 11 : isStory ? 9 : 10,
              lineHeight: 1.55,
              marginBottom: isPortrait ? 10 : 14,
              maxWidth: isBanner ? "88%" : "100%",
            }}
          >
            {state.subline}
          </p>
        )}

        {/* Metadata row */}
        {state.metadata.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: isPortrait ? 10 : 16,
              flexWrap: "wrap",
            }}
          >
            {state.metadata.slice(0, 4).map((m, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {i > 0 && (
                  <div
                    style={{
                      width: 3,
                      height: 3,
                      borderRadius: "50%",
                      backgroundColor: colors.accent,
                      opacity: 0.4,
                      flexShrink: 0,
                    }}
                  />
                )}
                <span
                  className="font-inter"
                  style={{
                    ...metaStyle,
                    fontSize: isStory ? 8 : 9,
                    fontWeight: 500,
                    letterSpacing: "0.02em",
                    whiteSpace: "nowrap",
                  }}
                >
                  {m}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Decorative rule */}
        <div
          style={{
            width: isPortrait ? 28 : 32,
            height: 1.5,
            backgroundColor: colors.accent,
            opacity: 0.3,
            marginBottom: isPortrait ? 10 : 14,
          }}
        />

        {/* CTA */}
        {state.cta && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: isStory ? "6px 14px" : "7px 18px",
              borderRadius: 20,
              backgroundColor: "var(--wk-green)",
              color: "#ffffff",
              fontSize: isStory ? 8 : 9,
              fontWeight: 700,
              letterSpacing: "0.03em",
              cursor: "default",
              alignSelf: "flex-start",
            }}
          >
            {state.cta}
          </div>
        )}
      </div>

      {/* Vertical divider (side-by-side only) */}
      {!isStacked && (
        <div
          style={{
            position: "absolute",
            left: `${imageFraction * 100}%`,
            top: "8%",
            bottom: "8%",
            width: 1,
            backgroundColor: isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)",
            zIndex: 2,
          }}
        />
      )}

      {/* Horizontal divider (stacked only) */}
      {isStacked && (
        <div
          style={{
            position: "absolute",
            left: "8%",
            right: "8%",
            top: `${imageFraction * 100}%`,
            height: 1,
            backgroundColor: isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)",
            zIndex: 2,
          }}
        />
      )}
    </div>
  );
}