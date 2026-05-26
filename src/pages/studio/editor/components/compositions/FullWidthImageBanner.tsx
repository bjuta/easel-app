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

export default function FullWidthImageBanner({ state }: CompositionProps) {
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
  };

  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  const isStory = state.format === "story";
  const isPortrait = state.format === "portrait";
  const isBanner = state.format === "banner";

  // Text colors on the gradient mask — always light for readability
  const overlayText = "#ffffff";
  const overlayMeta = "rgba(255,255,255,0.75)";
  const overlayAccent = "var(--wk-green)";

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={true} />

      {/* ── Full-bleed image ──────────────────────────── */}
      {hasImage ? (
        <img
          src={state.imageUrl}
          alt=""
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: `${state.focalX}% ${state.focalY}%`,
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: isLight
              ? "linear-gradient(135deg, #e8e8e8 0%, #d0d0d0 50%, #c8c8c8 100%)"
              : "linear-gradient(135deg, #1a1a2e 0%, #2d2d44 50%, #1a1a2e 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            className="font-inter"
            style={{
              fontSize: 12,
              color: isLight ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.15)",
            }}
          >
            Full-width image
          </span>
        </div>
      )}

      {/* ── Gradient mask (bottom → top) ──────────────── */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: isStory ? "55%" : isPortrait ? "45%" : isBanner ? "65%" : "50%",
          background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.45) 35%, rgba(0,0,0,0.12) 70%, transparent 100%)",
          zIndex: 1,
          pointerEvents: "none",
        }}
      />

      {/* ── Top gradient (for logo readability) ────────── */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: isStory ? "20%" : "15%",
          background: "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, transparent 100%)",
          zIndex: 1,
          pointerEvents: "none",
        }}
      />

      {/* ── Content overlay ────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 2,
          padding: isStory
            ? "0 22px 150px"
            : isPortrait
              ? "0 22px 24px"
              : isBanner
                ? "0 32px 28px"
                : "0 28px 26px",
        }}
      >
        {/* Kicker */}
        {state.entityType && (
          <p
            className="font-inter"
            style={{
              color: overlayAccent,
              fontSize: isStory ? 8 : 9,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              marginBottom: isPortrait ? 6 : 8,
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
              color: overlayText,
              fontSize: isBanner ? 30 : isStory ? 18 : isPortrait ? 22 : 26,
              fontWeight: 800,
              lineHeight: 1.08,
              marginBottom: isPortrait ? 6 : 8,
              letterSpacing: "-0.015em",
              maxWidth: isBanner ? "70%" : "90%",
              textShadow: "0 2px 12px rgba(0,0,0,0.3)",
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
              color: overlayMeta,
              fontSize: isBanner ? 12 : isStory ? 9 : 10,
              lineHeight: 1.5,
              marginBottom: isPortrait ? 10 : 14,
              maxWidth: isBanner ? "55%" : "85%",
              textShadow: "0 1px 6px rgba(0,0,0,0.2)",
            }}
          >
            {state.subline}
          </p>
        )}

        {/* Metadata */}
        {state.metadata.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: isPortrait ? 10 : 14,
              flexWrap: "wrap",
            }}
          >
            {state.metadata.slice(0, 3).map((m, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {i > 0 && (
                  <div
                    style={{
                      width: 3,
                      height: 3,
                      borderRadius: "50%",
                      backgroundColor: "rgba(255,255,255,0.4)",
                    }}
                  />
                )}
                <span
                  className="font-inter"
                  style={{
                    color: overlayMeta,
                    fontSize: isStory ? 8 : 9,
                    fontWeight: 500,
                    letterSpacing: "0.03em",
                    whiteSpace: "nowrap",
                    textShadow: "0 1px 4px rgba(0,0,0,0.2)",
                  }}
                >
                  {m}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* CTA */}
        {state.cta && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: isStory ? "7px 16px" : "8px 20px",
              borderRadius: 20,
              backgroundColor: "var(--wk-green)",
              color: "#ffffff",
              fontSize: isStory ? 9 : 10,
              fontWeight: 700,
              letterSpacing: "0.03em",
              cursor: "default",
              boxShadow: "0 2px 12px rgba(0,0,0,0.25)",
            }}
          >
            {state.cta}
          </div>
        )}
      </div>
    </div>
  );
}