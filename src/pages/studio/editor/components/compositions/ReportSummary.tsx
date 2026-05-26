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

export default function ReportSummary({ state }: CompositionProps) {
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
  const findings = state.metadata.slice(0, 3);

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
          style={{ ...textStyle, fontSize: 18, fontWeight: 700, lineHeight: 1.15, marginBottom: 6 }}
        >
          {state.headline}
        </h2>

        {state.subline && (
          <p
            className={`${getFontClass(state.typographyMode, "body")}`}
            style={{ ...metaStyle, fontSize: 10, lineHeight: 1.5, marginBottom: 14 }}
          >
            {state.subline}
          </p>
        )}

        {findings.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
            {findings.map((finding, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    backgroundColor: "var(--wk-green)",
                    marginTop: 4,
                    flexShrink: 0,
                  }}
                />
                <p className="font-inter" style={{ ...textStyle, fontSize: 10, lineHeight: 1.4 }}>
                  {finding}
                </p>
              </div>
            ))}
          </div>
        )}

        {state.cta && (
          <span className="font-inter" style={{ ...accentStyle, fontSize: 9, fontWeight: 600 }}>
            {state.cta} →
          </span>
        )}
      </div>
    </div>
  );
}