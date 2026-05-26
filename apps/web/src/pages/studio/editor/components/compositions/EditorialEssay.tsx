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

export default function EditorialEssay({ state }: CompositionProps) {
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
    padding: "22px 22px 18px",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={isLight} />
      <div style={{ marginTop: 22, display: "flex", flexDirection: "column", height: "calc(100% - 22px)" }}>
        {state.entityType && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              marginBottom: 12,
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: isLight ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.4)",
            }}
          >
            <span
              style={{
                width: 16,
                height: 1,
                backgroundColor: "var(--wk-green)",
                display: "inline-block",
              }}
            />
            {typeLabel.toUpperCase()}
          </div>
        )}

        <h2
          className={`${getFontClass(state.typographyMode, "headline")}`}
          style={{ ...textStyle, fontSize: 22, fontWeight: 700, lineHeight: 1.1, marginBottom: 12, flex: "0 0 auto" }}
        >
          {state.headline}
        </h2>

        <div style={{ display: "flex", gap: 12, flex: 1 }}>
          {hasImage && (
            <div
              style={{
                width: "38%",
                aspectRatio: "3/4",
                borderRadius: 4,
                overflow: "hidden",
                flexShrink: 0,
                alignSelf: "flex-start",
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

          <div style={{ flex: 1 }}>
            {state.subline && (
              <p
                className={`${getFontClass(state.typographyMode, "body")}`}
                style={{ ...textStyle, fontSize: 11.5, lineHeight: 1.6, marginBottom: 10 }}
              >
                {state.subline}
              </p>
            )}

            {state.headline && (
              <div
                style={{
                  borderLeft: "2px solid var(--wk-green)",
                  paddingLeft: 8,
                  marginTop: 10,
                }}
              >
                <p
                  className={`${getFontClass(state.typographyMode, "body")}`}
                  style={{ color: colors.meta, fontSize: 10, fontStyle: "italic", lineHeight: 1.4, opacity: 0.7 }}
                >
                  &ldquo;{state.headline}&rdquo;
                </p>
              </div>
            )}
          </div>
        </div>

        {state.cta && (
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${isLight ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.08)"}` }}>
            <span className="font-inter" style={{ color: colors.accent, fontSize: 9, fontWeight: 600 }}>
              {state.cta} →
            </span>
          </div>
        )}
      </div>
    </div>
  );
}