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

export default function EditorialSplit({ state }: CompositionProps) {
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
    flexDirection: "row",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const accentStyle = { color: colors.accent };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  return (
    <div style={baseStyle}>
      <div style={{ width: "50%", height: "100%", position: "relative", overflow: "hidden", flexShrink: 0 }}>
        {hasImage ? (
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
        ) : (
          <div style={{ width: "100%", height: "100%", backgroundColor: isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.08)" }} />
        )}
      </div>

      <div
        style={{
          flex: 1,
          padding: "20px 18px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
        }}
      >
        <Logo position={state.logoPosition} isLight={isLight} />
        <div style={{ marginTop: 26 }}>
          {state.entityType && (
            <p
              className="font-inter"
              style={{
                ...accentStyle,
                fontSize: 8,
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              {typeLabel}
            </p>
          )}

          <h2
            className={`${getFontClass(state.typographyMode, "headline")}`}
            style={{ ...textStyle, fontSize: 18, fontWeight: 600, lineHeight: 1.15, marginBottom: 8 }}
          >
            {state.headline}
          </h2>

          {state.subline && (
            <p
              className={`${getFontClass(state.typographyMode, "body")}`}
              style={{ ...metaStyle, fontSize: 10, lineHeight: 1.5, marginBottom: 10 }}
            >
              {state.subline}
            </p>
          )}
        </div>

        {state.metadata.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
            {state.metadata.slice(0, 4).map((m, i) => (
              <span
                key={i}
                className="font-inter"
                style={{
                  fontSize: 8,
                  paddingLeft: 6,
                  paddingRight: 6,
                  paddingTop: 3,
                  paddingBottom: 3,
                  borderRadius: 3,
                  border: `1px solid ${isLight ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.15)"}`,
                  color: colors.meta,
                }}
              >
                {m}
              </span>
            ))}
          </div>
        )}

        {state.cta && (
          <span
            className="font-inter"
            style={{ ...accentStyle, fontSize: 9, fontWeight: 600 }}
          >
            {state.cta} →
          </span>
        )}
      </div>
    </div>
  );
}