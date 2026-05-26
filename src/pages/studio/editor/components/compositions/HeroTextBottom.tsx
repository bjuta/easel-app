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

export default function HeroTextBottom({ state }: CompositionProps) {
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

  const textStyle = { color: colors.text };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  return (
    <div style={baseStyle}>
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

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.4) 45%, rgba(0,0,0,0.05) 100%)",
        }}
      />

      <SafeZoneOverlay format={state.format} />
      <Logo position={state.logoPosition} isLight={false} />

      <div
        style={{
          position: "absolute",
          bottom: state.format === "story" ? 120 : 24,
          left: 22,
          right: 22,
          zIndex: 3,
        }}
      >
        {state.entityType && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              marginBottom: 8,
              fontSize: 9,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--wk-green)",
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: "50%",
                backgroundColor: "var(--wk-green)",
                display: "inline-block",
                animation: "pulse 2s infinite",
              }}
            />
            {typeLabel}
          </div>
        )}

        {state.headline && (
          <h2
            className={`${getFontClass(state.typographyMode, "headline")}`}
            style={{ color: "#ffffff", fontSize: 22, fontWeight: 600, lineHeight: 1.1, marginBottom: 6 }}
          >
            {state.headline}
          </h2>
        )}

        {state.subline && (
          <p
            className={`${getFontClass(state.typographyMode, "body")}`}
            style={{ color: "rgba(255,255,255,0.75)", fontSize: 11, lineHeight: 1.4 }}
          >
            {state.subline}
          </p>
        )}

        {state.cta && (
          <span
            className="font-inter"
            style={{ display: "inline-block", marginTop: 10, color: "var(--wk-green)", fontSize: 9, fontWeight: 600 }}
          >
            {state.cta} →
          </span>
        )}
      </div>
    </div>
  );
}