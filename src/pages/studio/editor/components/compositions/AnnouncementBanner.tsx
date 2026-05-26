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

export default function AnnouncementBanner({ state }: CompositionProps) {
  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;
  const colors = COLOR_STYLES[state.colorMode] || COLOR_STYLES["Clean Editorial White"];
  const hasImage = !!state.imageUrl;
  const isLight = state.colorMode === "Clean Editorial White" || state.colorMode === "Object Gallery";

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
    alignItems: "center",
    justifyContent: "space-between",
    padding: "20px 22px",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={isLight} />

      <div
        className="font-inter"
        style={{
          marginTop: 22,
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: isLight ? "rgba(0,0,0,0.3)" : "rgba(255,255,255,0.4)",
          textAlign: "center",
        }}
      >
        {typeLabel.toUpperCase()}
      </div>

      {hasImage && (
        <div
          style={{
            width: "55%",
            aspectRatio: "1",
            borderRadius: 8,
            overflow: "hidden",
            boxShadow: isLight ? "0 8px 24px rgba(0,0,0,0.15)" : "0 8px 24px rgba(0,0,0,0.4)",
          }}
        >
          <img
            src={state.imageUrl}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: `${state.focalX}% ${state.focalY}%`,
            }}
          />
        </div>
      )}

      <div style={{ textAlign: "center", width: "100%" }}>
        <h2
          className={`${getFontClass(state.typographyMode, "headline")}`}
          style={{ ...textStyle, fontSize: 19, fontWeight: 700, lineHeight: 1.1, marginBottom: 5 }}
        >
          {state.headline}
        </h2>
        {state.subline && (
          <p
            className="font-inter"
            style={{ ...metaStyle, fontSize: 10, marginBottom: 10 }}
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
              gap: 5,
              paddingLeft: 12,
              paddingRight: 12,
              paddingTop: 6,
              paddingBottom: 6,
              borderRadius: 20,
              backgroundColor: "var(--wk-green)",
              color: "#ffffff",
              fontSize: 9,
              fontWeight: 700,
            }}
          >
            {state.cta}
          </div>
        )}
      </div>
    </div>
  );
}