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

export default function QuoteCard({ state }: CompositionProps) {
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
        className="font-garamond"
        style={{ fontSize: 48, lineHeight: 1, color: "var(--wk-green)", opacity: 0.5, marginBottom: 8 }}
      >
        &ldquo;
      </div>

      <h2
        className={`${getFontClass(state.typographyMode, "headline")}`}
        style={{ ...textStyle, fontSize: 16, fontWeight: 500, fontStyle: "italic", lineHeight: 1.4, marginBottom: 14 }}
      >
        {state.headline}
      </h2>

      {state.subline && (
        <p
          className="font-inter"
          style={{ ...metaStyle, fontSize: 10, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}
        >
          — {state.subline}
        </p>
      )}

      {state.metadata.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 10, justifyContent: "center" }}>
          {state.metadata.slice(0, 3).map((m, i) => (
            <span
              key={i}
              className="font-inter"
              style={{
                fontSize: 8,
                padding: "3px 8px",
                borderRadius: 10,
                border: `1px solid ${isLight ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.15)"}`,
                color: colors.meta,
              }}
            >
              {m}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}