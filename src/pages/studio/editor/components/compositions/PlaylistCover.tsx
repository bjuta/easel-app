import type { EditorState } from "../../page";
import {
  ASPECT_RATIOS,
  COLOR_STYLES,
  getFontClass,
  resolveTypeLabel,
  resolveItemCountLabel,
  Logo,
} from "./shared";

interface CompositionProps {
  state: EditorState;
}

export default function PlaylistCover({ state }: CompositionProps) {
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

  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);
  const countLabel = resolveItemCountLabel(state.entityType, state.metadata.length);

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
              filter: "saturate(1.2)",
            }}
          />
        </div>
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(135deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0.65) 100%)",
        }}
      />

      <Logo position={state.logoPosition} isLight={false} />

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 3,
          padding: "0 24px",
        }}
      >
        {state.entityType && (
          <p
            className="font-inter"
            style={{
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--wk-green)",
              marginBottom: 10,
            }}
          >
            {typeLabel.toUpperCase()}
          </p>
        )}
        <h2
          className={`${getFontClass(state.typographyMode, "headline")}`}
          style={{ color: "#ffffff", fontSize: 26, fontWeight: 700, lineHeight: 1.05, textAlign: "center", marginBottom: 8 }}
        >
          {state.headline}
        </h2>
        {state.subline && (
          <p
            className="font-inter"
            style={{ color: "rgba(255,255,255,0.7)", fontSize: 10.5, textAlign: "center", lineHeight: 1.4, marginBottom: 12 }}
          >
            {state.subline}
          </p>
        )}
        {state.metadata.length > 0 && (
          <p
            className="font-inter"
            style={{ color: "rgba(255,255,255,0.5)", fontSize: 9, textAlign: "center" }}
          >
            {countLabel}
          </p>
        )}
      </div>
    </div>
  );
}