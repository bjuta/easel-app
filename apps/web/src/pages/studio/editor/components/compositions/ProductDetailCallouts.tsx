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

const CALLOUT_CIRCLE = "w-5 h-5 rounded-full border-2 flex items-center justify-center text-[9px] font-bold font-inter shadow-sm cursor-default";

export default function ProductDetailCallouts({ state }: CompositionProps) {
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

      {/* Background gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: isLight
            ? "radial-gradient(ellipse at 70% 40%, rgba(0,0,0,0.03) 0%, transparent 60%)"
            : "radial-gradient(ellipse at 70% 40%, rgba(255,255,255,0.06) 0%, transparent 60%)",
          zIndex: 0,
        }}
      />

      {/* Main product image area — right side */}
      <div
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          width: isBanner ? "50%" : isPortrait ? "58%" : "55%",
          height: "100%",
          zIndex: 1,
        }}
      >
        {/* Subtle grid pattern behind product */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: isLight
              ? "linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px)"
              : "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            zIndex: 0,
          }}
        />

        {hasImage ? (
          <img
            src={state.imageUrl}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              objectPosition: `${state.focalX}% ${state.focalY}%`,
              position: "relative",
              zIndex: 1,
              padding: isPortrait ? "8% 6%" : "10% 8%",
            }}
          />
        ) : (
          <div
            style={{
              position: "absolute",
              inset: isPortrait ? "12% 10%" : "14% 12%",
              borderRadius: 12,
              backgroundColor: isLight ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.05)",
              border: `1px dashed ${isLight ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.1)"}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              className="font-inter"
              style={{ fontSize: 10, color: colors.meta, textAlign: "center", padding: "0 12px" }}
            >
              Drop product image
            </span>
          </div>
        )}
      </div>

      {/* Left content panel */}
      <div
        style={{
          position: "relative",
          zIndex: 3,
          width: isBanner ? "50%" : isPortrait ? "42%" : "45%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: isStory ? "80px 24px 140px" : isPortrait ? "28px 22px" : isBanner ? "24px 28px" : "28px 24px",
        }}
      >
        {/* Type label */}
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

        {/* Headline */}
        {state.headline && (
          <h2
            className={`${getFontClass(state.typographyMode, "headline")}`}
            style={{
              ...textStyle,
              fontSize: isBanner ? 26 : isStory ? 18 : isPortrait ? 20 : 22,
              fontWeight: 700,
              lineHeight: 1.1,
              marginBottom: 8,
              letterSpacing: "-0.01em",
            }}
          >
            {state.headline}
          </h2>
        )}

        {/* Subline */}
        {state.subline && (
          <p
            className={`${getFontClass(state.typographyMode, "body")}`}
            style={{
              ...metaStyle,
              fontSize: isStory ? 9 : 10,
              lineHeight: 1.5,
              marginBottom: 16,
            }}
          >
            {state.subline}
          </p>
        )}

        {/* Detail callout points */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          {[
            { num: 1, label: "4K HDR Sensor", detail: "48MP · f/1.78 aperture" },
            { num: 2, label: "A17 Pro Chip", detail: "3nm · 19B transistors" },
            { num: 3, label: "Titanium Frame", detail: "Grade 5 · 19% lighter" },
          ].map((callout) => (
            <div key={callout.num} style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
              <div
                className={CALLOUT_CIRCLE}
                style={{
                  borderColor: colors.accent,
                  backgroundColor: `${colors.accent}14`,
                  color: colors.accent,
                  marginTop: 1,
                  flexShrink: 0,
                }}
              >
                {callout.num}
              </div>
              <div>
                <p
                  className="font-inter"
                  style={{ ...textStyle, fontSize: isStory ? 9 : 10, fontWeight: 600, lineHeight: 1.3 }}
                >
                  {callout.label}
                </p>
                <p
                  className="font-inter"
                  style={{ ...metaStyle, fontSize: isStory ? 8 : 9, lineHeight: 1.4 }}
                >
                  {callout.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        {state.cta && (
          <div
            className="font-inter"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: isStory ? "7px 16px" : "8px 20px",
              borderRadius: 20,
              backgroundColor: "var(--wk-green)",
              color: "#ffffff",
              fontSize: isStory ? 9 : 10,
              fontWeight: 700,
              letterSpacing: "0.02em",
              cursor: "default",
              alignSelf: "flex-start",
            }}
          >
            {state.cta}
          </div>
        )}
      </div>

      {/* Vertical divider */}
      <div
        style={{
          position: "absolute",
          left: isBanner ? "50%" : isPortrait ? "42%" : "45%",
          top: "10%",
          bottom: "10%",
          width: 1,
          backgroundColor: isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)",
          zIndex: 2,
        }}
      />
    </div>
  );
}