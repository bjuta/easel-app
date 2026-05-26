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

export default function FloatingProduct({ state }: CompositionProps) {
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
    justifyContent: "flex-end",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const accentStyle = { color: colors.accent };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  const isPortrait = state.format === "portrait";
  const isStory = state.format === "story";
  const imageSize = isStory ? 0.55 : isPortrait ? 0.48 : 0.52;

  return (
    <div style={baseStyle}>
      {/* Gradient field behind the product */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: isLight
            ? "radial-gradient(ellipse at 50% 35%, rgba(0,0,0,0.04) 0%, rgba(0,0,0,0.01) 40%, transparent 70%)"
            : "radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 40%, transparent 70%)",
          zIndex: 0,
        }}
      />

      <Logo position={state.logoPosition} isLight={!isLight} />

      {/* Floating product area — centered in upper portion */}
      <div
        style={{
          position: "absolute",
          top: isStory ? 80 : isPortrait ? "8%" : "10%",
          left: "50%",
          transform: "translateX(-50%)",
          width: `${imageSize * 100}%`,
          height: `${imageSize * 100}%`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1,
        }}
      >
        {hasImage ? (
          <img
            src={state.imageUrl}
            alt=""
            style={{
              maxWidth: "100%",
              maxHeight: "100%",
              objectFit: "contain",
              objectPosition: `${state.focalX}% ${state.focalY}%`,
              filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.12))",
            }}
          />
        ) : (
          <div
            style={{
              width: "70%",
              height: "70%",
              borderRadius: 12,
              backgroundColor: isLight ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.06)",
              border: `1px dashed ${isLight ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.1)"}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              className="font-inter"
              style={{ fontSize: 9, color: colors.meta, textAlign: "center", padding: "0 8px" }}
            >
              Drop product image
            </span>
          </div>
        )}
      </div>

      {/* Bottom content strip */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          padding: isStory ? "0 20px 140px" : "0 24px 28px",
          textAlign: "center",
        }}
      >
        {state.entityType && (
          <p
            className="font-inter"
            style={{
              ...accentStyle,
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            {typeLabel}
          </p>
        )}

        {state.headline && (
          <h2
            className={`${getFontClass(state.typographyMode, "headline")}`}
            style={{
              ...textStyle,
              fontSize: isStory ? 20 : isPortrait ? 19 : 22,
              fontWeight: 700,
              lineHeight: 1.1,
              marginBottom: 6,
              letterSpacing: "-0.01em",
            }}
          >
            {state.headline}
          </h2>
        )}

        {state.subline && (
          <p
            className={`${getFontClass(state.typographyMode, "body")}`}
            style={{
              ...metaStyle,
              fontSize: isStory ? 10 : 11,
              lineHeight: 1.45,
              marginBottom: 14,
              maxWidth: "80%",
              marginLeft: "auto",
              marginRight: "auto",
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
              gap: 5,
              padding: "8px 18px",
              borderRadius: 20,
              backgroundColor: "var(--wk-green)",
              color: "#ffffff",
              fontSize: 9,
              fontWeight: 700,
              letterSpacing: "0.02em",
              cursor: "default",
            }}
          >
            {state.cta}
          </div>
        )}
      </div>
    </div>
  );
}