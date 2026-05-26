import type { EditorState } from "../../page";
import {
  ASPECT_RATIOS,
  COLOR_STYLES,
  getFontClass,
  parseItem,
  resolveTypeLabel,
  Logo,
} from "./shared";

interface CompositionProps {
  state: EditorState;
}

export default function NewArrivalsGrid({ state }: CompositionProps) {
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

  const items = state.metadata.slice(0, 4);

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={isLight} />
      <div style={{ marginTop: 22, marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
          <h2
            className={`${getFontClass(state.typographyMode, "headline")}`}
            style={{ ...textStyle, fontSize: 16, fontWeight: 700 }}
          >
            {state.headline || "Highlights"}
          </h2>
          <span
            className="font-inter"
            style={{
              fontSize: 8,
              paddingLeft: 7,
              paddingRight: 7,
              paddingTop: 3,
              paddingBottom: 3,
              borderRadius: 10,
              backgroundColor: "var(--wk-green)",
              color: "#ffffff",
              fontWeight: 600,
            }}
          >
            NEW
          </span>
        </div>
        {state.subline && (
          <p className="font-inter" style={{ ...metaStyle, fontSize: 9.5 }}>{state.subline}</p>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {items.map((title, i) => {
          const [itemTitle, itemSubtitle] = parseItem(title);

          return (
            <div key={i}>
              <div
                style={{
                  aspectRatio: "1",
                  borderRadius: 6,
                  overflow: "hidden",
                  backgroundColor: isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.08)",
                  marginBottom: 5,
                }}
              >
                {(hasImage || state.itemImages[i]) && (
                  <img
                    src={state.itemImages[i] || state.imageUrl}
                    alt=""
                    style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.8 + i * 0.04 }}
                  />
                )}
              </div>
              <p
                className={`${getFontClass(state.typographyMode, "headline")}`}
                style={{ ...textStyle, fontSize: 9.5, fontWeight: 600, lineHeight: 1.2, marginBottom: 1 }}
              >
                {itemTitle}
              </p>
              {itemSubtitle && (
                <p className="font-inter" style={{ ...metaStyle, fontSize: 8.5 }}>{itemSubtitle}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}