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

function ImageCell({
  url,
  fallbackColor,
  style,
}: {
  url: string;
  fallbackColor: string;
  style: React.CSSProperties;
}) {
  if (!url) {
    return <div style={{ ...style, backgroundColor: fallbackColor }} />;
  }
  return (
    <img
      src={url}
      alt=""
      style={{ ...style, objectFit: "cover" }}
    />
  );
}

export default function LookbookSpread({ state }: CompositionProps) {
  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;
  const colors = COLOR_STYLES[state.colorMode] || COLOR_STYLES["Clean Editorial White"];
  const hasMainImage = !!state.imageUrl;
  const isLight = state.colorMode === "Clean Editorial White" || state.colorMode === "Object Gallery" || state.colorMode === "Paper";

  const placeholderBg = isLight ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.06)";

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

  const isWide = ar.w / ar.h > 1.3;
  const isTall = ar.h / ar.w > 1.3;

  // Masonry layout: main large cell + up to 3 smaller cells
  const sideImages = state.itemImages.filter(Boolean);
  const hasSidebar = sideImages.length >= 1;

  const mainW = hasSidebar ? "60%" : "100%";
  const sidebarW = "40%";

  return (
    <div style={baseStyle}>
      {/* Main hero image */}
      <div
        style={{
          width: mainW,
          height: "100%",
          position: "relative",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        {hasMainImage ? (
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
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: placeholderBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span className="font-inter" style={{ fontSize: 9, color: colors.meta }}>
              Hero image
            </span>
          </div>
        )}

        {/* Type overlay on main image — minimal, bottom-left */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            padding: "16px 14px",
            background: "linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 100%)",
            zIndex: 2,
          }}
        >
          {state.entityType && (
            <p
              className="font-inter"
              style={{
                color: "var(--wk-green)",
                fontSize: 8,
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                marginBottom: 4,
              }}
            >
              {typeLabel}
            </p>
          )}

          {state.headline && (
            <h2
              className={`${getFontClass(state.typographyMode, "headline")}`}
              style={{
                color: "#ffffff",
                fontSize: isTall ? 15 : 17,
                fontWeight: 600,
                lineHeight: 1.15,
                marginBottom: 3,
              }}
            >
              {state.headline}
            </h2>
          )}

          {state.subline && (
            <p
              className={`${getFontClass(state.typographyMode, "body")}`}
              style={{
                color: "rgba(255,255,255,0.7)",
                fontSize: 9,
                lineHeight: 1.4,
                maxWidth: "85%",
              }}
            >
              {state.subline}
            </p>
          )}
        </div>
      </div>

      {/* Sidebar masonry — up to 3 images stacked */}
      {hasSidebar && (
        <div
          style={{
            width: sidebarW,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
          }}
        >
          {isTall ? (
            // Tall format: stack vertically
            <>
              {sideImages.slice(0, 2).map((url, i) => (
                <ImageCell
                  key={i}
                  url={url}
                  fallbackColor={placeholderBg}
                  style={{
                    width: "100%",
                    height: i === 0 ? "55%" : "45%",
                  }}
                />
              ))}
            </>
          ) : isWide ? (
            // Wide format: 2-col grid in sidebar
            <div style={{ display: "flex", flexDirection: "row", height: "60%", width: "100%" }}>
              {sideImages.slice(0, 2).map((url, i) => (
                <ImageCell
                  key={i}
                  url={url}
                  fallbackColor={placeholderBg}
                  style={{ width: "50%", height: "100%" }}
                />
              ))}
            </div>
          ) : (
            // Square: stack with one larger, one smaller
            <>
              <ImageCell
                url={sideImages[0]}
                fallbackColor={placeholderBg}
                style={{ width: "100%", height: "58%" }}
              />
              {sideImages[1] && (
                <ImageCell
                  url={sideImages[1]}
                  fallbackColor={placeholderBg}
                  style={{ width: "100%", height: "42%" }}
                />
              )}
            </>
          )}

          {/* CTA strip at bottom of sidebar */}
          {(state.cta || state.metadata.length > 0) && (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                padding: "8px 10px 8px",
                minHeight: 0,
              }}
            >
              <Logo position="bottom-left" isLight={isLight} />

              {state.metadata.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginBottom: 6 }}>
                  {state.metadata.slice(0, 3).map((m, i) => (
                    <span
                      key={i}
                      className="font-inter"
                      style={{
                        fontSize: 7,
                        padding: "2px 6px",
                        borderRadius: 3,
                        border: `1px solid ${isLight ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.12)"}`,
                        ...metaStyle,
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
                  style={{
                    ...accentStyle,
                    fontSize: 8,
                    fontWeight: 600,
                    letterSpacing: "0.03em",
                  }}
                >
                  {state.cta} →
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}