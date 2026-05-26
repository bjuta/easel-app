import type { EditorState } from "../../page";
import {
  ASPECT_RATIOS,
  COLOR_STYLES,
  getFontClass,
  Logo,
} from "./shared";

interface CompositionProps {
  state: EditorState;
}

export default function TextOverlay({ state }: CompositionProps) {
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
              filter: "saturate(0.85)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.55)",
            }}
          />
        </div>
      )}

      <Logo position={state.logoPosition} isLight={false} />

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "28px 26px",
          zIndex: 3,
        }}
      >
        <div
          className="font-garamond"
          style={{ fontSize: 52, lineHeight: 1, color: "var(--wk-green)", opacity: 0.6, marginBottom: 4 }}
        >
          &ldquo;
        </div>

        <h2
          className={`${getFontClass(state.typographyMode, "headline")}`}
          style={{
            color: "#ffffff",
            fontSize: 17,
            fontWeight: 400,
            fontStyle: "italic",
            lineHeight: 1.4,
            textAlign: "center",
            marginBottom: 14,
          }}
        >
          {state.headline}
        </h2>

        {state.subline && (
          <p
            className="font-inter"
            style={{
              color: "rgba(255,255,255,0.6)",
              fontSize: 10,
              textAlign: "center",
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            — {state.subline}
          </p>
        )}
      </div>
    </div>
  );
}