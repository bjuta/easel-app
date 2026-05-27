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

export default function NumberedList({ state }: CompositionProps) {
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
    padding: "22px 20px",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };

  const items = state.metadata.slice(0, 10);
  const maxItems = items.length;
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={isLight} />
      <div style={{ marginBottom: 16, marginTop: 22 }}>
        <h2
          className={`${getFontClass(state.typographyMode, "headline")} font-semibold leading-tight`}
          style={{ ...textStyle, fontSize: 17 }}
        >
          {state.headline || "Top 10 This Week"}
        </h2>
        {state.subline && (
          <p className="font-inter text-[10px] mt-0.5" style={metaStyle}>
            {state.subline}
          </p>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((item, i) => {
          const [title, subtitle] = parseItem(item);
          const isFeatured = i === 0 && maxItems <= 5;

          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                paddingBottom: i < maxItems - 1 ? 6 : 0,
                borderBottom: i < maxItems - 1 ? `1px solid ${isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.08)"}` : "none",
              }}
            >
              <span
                className="font-inter"
                style={{
                  fontSize: isFeatured ? 28 : maxItems <= 5 ? 22 : 16,
                  fontWeight: 300,
                  lineHeight: 1,
                  opacity: 0.15,
                  minWidth: isFeatured ? 32 : maxItems <= 5 ? 26 : 20,
                  textAlign: "right",
                  color: colors.text,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </span>

              <div
                style={{
                  width: isFeatured ? 40 : maxItems <= 5 ? 34 : 26,
                  height: isFeatured ? 40 : maxItems <= 5 ? 34 : 26,
                  borderRadius: 4,
                  overflow: "hidden",
                  flexShrink: 0,
                  backgroundColor: isLight ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.1)",
                }}
              >
                {(hasImage || state.itemImages[i]) && (
                  <img
                    src={state.itemImages[i] || state.imageUrl}
                    alt=""
                    style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }}
                  />
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  className={`${getFontClass(state.typographyMode, "headline")}`}
                  style={{
                    ...textStyle,
                    fontSize: isFeatured ? 12 : maxItems <= 5 ? 11 : 10,
                    fontWeight: 600,
                    lineHeight: 1.2,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {title}
                </p>
                {subtitle && (
                  <p
                    className="font-inter"
                    style={{
                      ...metaStyle,
                      fontSize: 9,
                      marginTop: 1,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {subtitle}
                  </p>
                )}
              </div>

              {i === 0 && (
                <div
                  style={{
                    width: 3,
                    height: isFeatured ? 36 : 26,
                    borderRadius: 2,
                    backgroundColor: "var(--wk-green)",
                    flexShrink: 0,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {state.cta && (
        <div style={{ position: "absolute", bottom: 16, right: 16 }}>
          <span className="font-inter text-[9px]" style={{ color: colors.accent }}>{state.cta}</span>
        </div>
      )}
    </div>
  );
}