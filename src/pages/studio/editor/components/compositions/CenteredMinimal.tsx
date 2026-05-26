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

export default function CenteredMinimal({ state }: CompositionProps) {
  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;
  const colors = COLOR_STYLES[state.colorMode] || COLOR_STYLES["Clean Editorial White"];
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
    justifyContent: "center",
    padding: "32px 28px",
    textAlign: "center",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={isLight} />
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          border: `1px solid ${isLight ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.15)"}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 16,
        }}
      >
        <div
          style={{
            width: 20,
            height: 20,
            borderRadius: "50%",
            backgroundColor: "var(--wk-green)",
            opacity: 0.4,
          }}
        />
      </div>

      <h2
        className={`${getFontClass(state.typographyMode, "headline")}`}
        style={{ ...textStyle, fontSize: 21, fontWeight: 600, lineHeight: 1.2, marginBottom: 10 }}
      >
        {state.headline}
      </h2>

      {state.subline && (
        <p
          className={`${getFontClass(state.typographyMode, "body")}`}
          style={{ ...metaStyle, fontSize: 11, lineHeight: 1.55, maxWidth: "85%", marginBottom: 14 }}
        >
          {state.subline}
        </p>
      )}

      {state.cta && (
        <span
          className="font-inter"
          style={{
            fontSize: 9,
            fontWeight: 700,
            color: "var(--wk-green)",
            letterSpacing: "0.05em",
            textTransform: "uppercase",
          }}
        >
          {state.cta}
        </span>
      )}
    </div>
  );
}