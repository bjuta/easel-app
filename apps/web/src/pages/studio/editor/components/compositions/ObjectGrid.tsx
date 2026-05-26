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

export default function ObjectGrid({ state }: CompositionProps) {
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
    padding: "20px 18px",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };

  const items = state.metadata.slice(0, 6);

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={isLight} />
      <div style={{ marginTop: 22, marginBottom: 12 }}>
        <h2
          className={`${getFontClass(state.typographyMode, "headline")}`}
          style={{ ...textStyle, fontSize: 16, fontWeight: 700, marginBottom: 3 }}
        >
          {state.headline}
        </h2>
        {state.subline && (
          <p className="font-inter" style={{ ...metaStyle, fontSize: 9.5 }}>{state.subline}</p>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 7 }}>
        {items.map((item, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div
              style={{
                width: "100%",
                aspectRatio: "1",
                borderRadius: 6,
                overflow: "hidden",
                backgroundColor: isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.08)",
                marginBottom: 4,
              }}
            >
              {(hasImage || state.itemImages[i]) && (
                <img
                  src={state.itemImages[i] || state.imageUrl}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.7 + i * 0.05 }}
                />
              )}
            </div>
            <p
              className="font-inter"
              style={{ ...metaStyle, fontSize: 8, textAlign: "center", lineHeight: 1.2 }}
            >
              {item}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}