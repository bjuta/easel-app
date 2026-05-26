import type { EditorState } from "../../page";
import {
  ASPECT_RATIOS,
  COLOR_STYLES,
  getFontClass,
  resolveTypeLabel,
  Logo,
  SafeZoneOverlay,
} from "./shared";

interface CompositionProps {
  state: EditorState;
}

export default function CampaignHero({ state }: CompositionProps) {
  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;
  const colors = COLOR_STYLES[state.colorMode] || COLOR_STYLES["Clean Editorial White"];
  const hasImage = !!state.imageUrl;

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

  const isStory = state.format === "story";
  const isBanner = state.format === "banner";
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  return (
    <div style={baseStyle}>
      {/* Full-bleed image */}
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
              transform: `scale(${state.cropZoom / 100})`,
            }}
          />
        </div>
      )}

      {/* Gradient overlay — subtle, just enough for text contrast */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 40%, rgba(0,0,0,0.0) 75%)",
          zIndex: 1,
        }}
      />

      {/* Subtle vignette for depth */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.25) 100%)",
          zIndex: 1,
        }}
      />

      <SafeZoneOverlay format={state.format} />

      {/* Logo stamp — top center */}
      <Logo position="stamp" isLight={false} />

      {/* Main type — centered bottom */}
      <div
        style={{
          position: "absolute",
          bottom: isStory ? 130 : isBanner ? 40 : 36,
          left: isBanner ? 40 : 28,
          right: isBanner ? 40 : 28,
          zIndex: 3,
          textAlign: isBanner ? "left" : "center",
        }}
      >
        {state.entityType && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              marginBottom: 10,
              fontSize: 9,
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "var(--wk-green)",
            }}
          >
            <span
              style={{
                width: 18,
                height: 1,
                backgroundColor: "var(--wk-green)",
                display: "inline-block",
              }}
            />
            {typeLabel}
          </div>
        )}

        {state.headline && (
          <h2
            className={`${getFontClass(state.typographyMode, "headline")}`}
            style={{
              color: "#ffffff",
              fontSize: isBanner ? 36 : isStory ? 26 : 30,
              fontWeight: 600,
              lineHeight: 1.05,
              marginBottom: 8,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
            }}
          >
            {state.headline}
          </h2>
        )}

        {state.subline && (
          <p
            className={`${getFontClass(state.typographyMode, "body")}`}
            style={{
              color: "rgba(255,255,255,0.72)",
              fontSize: isBanner ? 12 : 11,
              lineHeight: 1.5,
              marginBottom: 14,
              maxWidth: isBanner ? "55%" : isStory ? "85%" : "65%",
              marginLeft: isBanner ? 0 : "auto",
              marginRight: isBanner ? 0 : "auto",
            }}
          >
            {state.subline}
          </p>
        )}

        {state.cta && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "10px 24px",
              borderRadius: 0,
              border: "1px solid rgba(255,255,255,0.4)",
              color: "#ffffff",
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              backgroundColor: "rgba(255,255,255,0.08)",
              backdropFilter: "blur(4px)",
              cursor: "default",
            }}
          >
            {state.cta}
          </div>
        )}
      </div>

      {/* Subtle bottom decorative line */}
      <div
        style={{
          position: "absolute",
          bottom: isStory ? 120 : isBanner ? 24 : 20,
          left: isBanner ? 40 : "50%",
          transform: isBanner ? "none" : "translateX(-50%)",
          width: isBanner ? 60 : 24,
          height: 1,
          backgroundColor: "var(--wk-green)",
          zIndex: 3,
          opacity: 0.6,
        }}
      />
    </div>
  );
}