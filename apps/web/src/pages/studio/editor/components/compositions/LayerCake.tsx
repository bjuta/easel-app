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

export default function LayerCake({ state }: CompositionProps) {
  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;
  const colors = COLOR_STYLES[state.colorMode] || COLOR_STYLES["Clean Editorial White"];
  const hasImage = !!state.imageUrl;
  const isLight = state.colorMode === "Clean Editorial White" || state.colorMode === "Object Gallery" || state.colorMode === "Paper";

  const baseStyle: React.CSSProperties = {
    width: ar.w,
    height: ar.h,
    backgroundColor: colors.bg,
    color: colors.text,
    position: "relative",
    overflow: "hidden",
    flexShrink: 0,
    fontFamily: "inherit",
  };

  const textStyle = { color: colors.text };
  const metaStyle = { color: colors.meta };
  const accentStyle = { color: colors.accent };
  const typeLabel = resolveTypeLabel(state.entityType, state.compositionType);

  const isStory = state.format === "story";
  const isPortrait = state.format === "portrait";
  const isBanner = state.format === "banner";

  return (
    <div style={baseStyle}>
      <Logo position={state.logoPosition} isLight={!isLight} />

      {/* ── Layer 0: Background texture ───────────────── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: isLight
            ? "repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(0,0,0,0.015) 3px, rgba(0,0,0,0.015) 6px)"
            : "repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 6px)",
          zIndex: 0,
        }}
      />

      {/* ── Layer 1: Soft background image at low opacity ── */}
      {hasImage && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            opacity: 0.22,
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
              filter: "blur(2px) saturate(0.6)",
            }}
          />
        </div>
      )}

      {/* ── Layer 2: Accent color panel ────────────────── */}
      <div
        style={{
          position: "absolute",
          bottom: isStory ? 140 : isPortrait ? "18%" : isBanner ? "12%" : "16%",
          left: isPortrait || isStory ? "5%" : isBanner ? "6%" : "8%",
          width: isBanner ? "38%" : isPortrait || isStory ? "90%" : "44%",
          height: isPortrait || isStory ? "28%" : isBanner ? "52%" : "46%",
          backgroundColor: colors.accent,
          opacity: 0.12,
          zIndex: 2,
          borderRadius: isPortrait ? "12px 12px 0 0" : "2px 24px 24px 2px",
        }}
      />

      {/* ── Layer 3: Cropped detail image ──────────────── */}
      {hasImage && (
        <div
          style={{
            position: "absolute",
            top: isStory ? 60 : isPortrait ? "10%" : isBanner ? "15%" : "12%",
            right: isPortrait || isStory ? "3%" : isBanner ? "5%" : "6%",
            width: isBanner ? "42%" : isPortrait || isStory ? "70%" : "48%",
            height: isPortrait || isStory ? "35%" : isBanner ? "60%" : "52%",
            zIndex: 3,
            borderRadius: isPortrait ? "8px 8px 0 0" : "2px 20px 20px 2px",
            overflow: "hidden",
            boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
          }}
        >
          <img
            src={state.imageUrl}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: `${100 - state.focalX}% ${state.focalY}%`,
              transform: `scale(${(state.cropZoom / 100) * 1.15})`,
            }}
          />
          {/* Subtle gradient overlay on detail image */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: isLight
                ? "linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 50%)"
                : "linear-gradient(135deg, rgba(0,0,0,0.2) 0%, transparent 50%)",
              pointerEvents: "none",
            }}
          />
        </div>
      )}

      {/* ── Layer 4: Quote / body text panel ───────────── */}
      <div
        style={{
          position: "absolute",
          bottom: isStory ? 152 : isPortrait ? "24%" : isBanner ? "18%" : "22%",
          left: isPortrait || isStory ? "8%" : isBanner ? "10%" : "12%",
          width: isBanner ? "34%" : isPortrait || isStory ? "82%" : "38%",
          zIndex: 4,
        }}
      >
        {state.subline && (
          <p
            className={getFontClass(state.typographyMode, "body")}
            style={{
              ...textStyle,
              fontSize: isBanner ? 13 : isStory ? 10 : isPortrait ? 11 : 12,
              lineHeight: 1.5,
              fontWeight: 400,
              fontStyle: "italic",
              opacity: 0.85,
              letterSpacing: "0.01em",
              marginBottom: 8,
            }}
          >
            &ldquo;{state.subline}&rdquo;
          </p>
        )}

        {/* Decorative accent line */}
        <div
          style={{
            width: isPortrait ? 24 : 28,
            height: 2,
            backgroundColor: colors.accent,
            opacity: 0.5,
            marginBottom: 8,
          }}
        />
      </div>

      {/* ── Layer 5: Thin floating accent bar ──────────── */}
      <div
        style={{
          position: "absolute",
          top: isStory ? 70 : isPortrait ? "12%" : isBanner ? "22%" : "16%",
          left: isPortrait || isStory ? "5%" : isBanner ? "8%" : "10%",
          height: isPortrait || isStory ? "3%" : "4%",
          width: isBanner ? "22%" : isPortrait || isStory ? "35%" : "26%",
          backgroundColor: colors.accent,
          opacity: 0.18,
          zIndex: 4,
          borderRadius: 2,
        }}
      />

      {/* ── Kicker label ───────────────────────────────── */}
      {state.entityType && (
        <div
          style={{
            position: "absolute",
            top: isStory ? 74 : isPortrait ? "14%" : isBanner ? "26%" : "19%",
            left: isPortrait || isStory ? "7%" : isBanner ? "10%" : "12%",
            zIndex: 5,
          }}
        >
          <span
            className="font-inter"
            style={{
              ...accentStyle,
              fontSize: isStory ? 8 : 9,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            {typeLabel}
          </span>
        </div>
      )}

      {/* ── Headline ───────────────────────────────────── */}
      {state.headline && (
        <div
          style={{
            position: "absolute",
            top: isStory ? 88 : isPortrait ? "15.5%" : isBanner ? "29%" : "21.5%",
            left: isPortrait || isStory ? "7%" : isBanner ? "10%" : "12%",
            width: isBanner ? "44%" : isPortrait || isStory ? "88%" : "48%",
            zIndex: 5,
          }}
        >
          <h2
            className={`${getFontClass(state.typographyMode, "headline")}`}
            style={{
              ...textStyle,
              fontSize: isBanner ? 28 : isStory ? 17 : isPortrait ? 20 : 24,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.02em",
            }}
          >
            {state.headline}
          </h2>
        </div>
      )}

      {/* ── Metadata row ───────────────────────────────── */}
      {state.metadata.length > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: isStory ? 160 : isPortrait ? "8%" : isBanner ? "8%" : "10%",
            right: isPortrait || isStory ? "6%" : isBanner ? "6%" : "8%",
            display: "flex",
            alignItems: "center",
            gap: 10,
            zIndex: 5,
          }}
        >
          {state.metadata.slice(0, 3).map((m, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {i > 0 && (
                <div
                  style={{
                    width: 3,
                    height: 3,
                    borderRadius: "50%",
                    backgroundColor: colors.accent,
                    opacity: 0.5,
                  }}
                />
              )}
              <span
                className="font-inter"
                style={{
                  ...metaStyle,
                  fontSize: isStory ? 8 : 9,
                  fontWeight: 500,
                  letterSpacing: "0.03em",
                  whiteSpace: "nowrap",
                }}
              >
                {m}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* ── CTA ────────────────────────────────────────── */}
      {state.cta && (
        <div
          style={{
            position: "absolute",
            bottom: isStory ? 170 : isPortrait ? "5%" : isBanner ? "10%" : "8%",
            left: isPortrait || isStory ? "7%" : isBanner ? "10%" : "12%",
            zIndex: 5,
          }}
        >
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: isStory ? "6px 14px" : "7px 18px",
              borderRadius: 20,
              backgroundColor: "var(--wk-green)",
              color: "#ffffff",
              fontSize: isStory ? 8 : 9,
              fontWeight: 700,
              letterSpacing: "0.03em",
              cursor: "default",
            }}
          >
            {state.cta}
          </div>
        </div>
      )}
    </div>
  );
}