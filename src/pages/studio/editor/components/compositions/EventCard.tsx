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

export default function EventCard({ state }: CompositionProps) {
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
    padding: "22px 20px",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const accentStyle = { color: colors.accent };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={isLight} />
      <div style={{ marginTop: 22 }}>
        {state.entityType && (
          <p
            className="font-inter"
            style={{
              ...accentStyle,
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: 10,
            }}
          >
            {typeLabel}
          </p>
        )}

        <h2
          className={`${getFontClass(state.typographyMode, "headline")}`}
          style={{ ...textStyle, fontSize: 20, fontWeight: 700, lineHeight: 1.1, marginBottom: 8 }}
        >
          {state.headline}
        </h2>

        {state.subline && (
          <p
            className={`${getFontClass(state.typographyMode, "body")}`}
            style={{ ...metaStyle, fontSize: 10, lineHeight: 1.5, marginBottom: 12 }}
          >
            {state.subline}
          </p>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          {state.metadata.slice(0, 3).map((m, i) => (
            <span
              key={i}
              className="font-inter"
              style={{
                fontSize: 9,
                padding: "4px 8px",
                borderRadius: 4,
                border: `1px solid ${isLight ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.15)"}`,
                color: colors.meta,
              }}
            >
              {m}
            </span>
          ))}
        </div>

        {state.cta && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "8px 14px",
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