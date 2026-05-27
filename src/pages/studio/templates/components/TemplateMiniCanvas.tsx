import { useBrandConfig } from "@/contexts/BrandConfigContext";

interface TemplateMiniCanvasProps {
  composition: string;
  colorMode: string;
  typographyMode: string;
}

export function TemplateMiniCanvas({
  composition,
  colorMode,
}: TemplateMiniCanvasProps) {
  const { config } = useBrandConfig();

  // Resolve colors from brand config based on colorMode
  const isLight =
    colorMode.toLowerCase().includes("white") ||
    colorMode.toLowerCase().includes("paper") ||
    colorMode.toLowerCase().includes("gallery");

  const bg = isLight ? config.bg_paper : config.bg_dark;
  const text = isLight ? config.text_dark : config.text_light;
  const meta = config.text_muted;
  const accent = config.primary_color;

  const baseStyle: React.CSSProperties = {
    width: "100%",
    height: "100%",
    backgroundColor: bg,
    color: text,
    position: "relative",
    overflow: "hidden",
    borderRadius: 6,
  };

  const metaColor = isLight ? meta : `${config.text_light}99`;

  const comp = composition.toLowerCase().replace(/_/g, "").replace(/-/g, "");

  switch (comp) {
    case "editorialsplit":
      return (
        <div style={{ ...baseStyle, display: "flex" }}>
          <div
            style={{
              width: "45%",
              height: "100%",
              backgroundColor: isLight
                ? `${config.text_dark}14`
                : `${config.text_light}1A`,
            }}
          />
          <div
            style={{
              flex: 1,
              padding: "10px 8px",
              display: "flex",
              flexDirection: "column",
              gap: 3,
            }}
          >
            <div
              style={{
                width: 20,
                height: 2,
                backgroundColor: accent,
                borderRadius: 2,
              }}
            />
            <div
              style={{
                height: 4,
                borderRadius: 2,
                width: "90%",
                backgroundColor: text,
                opacity: 0.85,
              }}
            />
            <div
              style={{
                height: 3,
                borderRadius: 2,
                width: "75%",
                backgroundColor: text,
                opacity: 0.85,
                marginTop: 1,
              }}
            />
            <div
              style={{
                height: 3,
                borderRadius: 2,
                width: "60%",
                backgroundColor: metaColor,
                opacity: 0.6,
                marginTop: 6,
              }}
            />
            <div
              style={{
                height: 3,
                borderRadius: 2,
                width: "80%",
                backgroundColor: metaColor,
                opacity: 0.45,
              }}
            />
            <div
              style={{ marginTop: "auto", display: "flex", gap: 3 }}
            >
              {[0, 1].map((i) => (
                <div
                  key={i}
                  style={{
                    height: 9,
                    borderRadius: 3,
                    flex: 1,
                    border: `1px solid ${isLight ? `${config.text_dark}1A` : `${config.text_light}33`}`,
                  }}
                />
              ))}
            </div>
            <div
              style={{
                height: 2,
                width: 30,
                backgroundColor: accent,
                opacity: 0.8,
                borderRadius: 1,
              }}
            />
          </div>
        </div>
      );

    case "herotextbottom":
      return (
        <div
          style={{
            ...baseStyle,
            background: `linear-gradient(to top, ${config.bg_dark}D9 0%, ${config.bg_dark}4D 50%, ${config.bg_dark}0D 100%)`,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(135deg, ${config.bg_dark}, ${config.secondary_color || config.bg_dark})`,
              zIndex: 0,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 10,
              left: 10,
              right: 10,
              zIndex: 1,
            }}
          >
            <div
              style={{
                width: 18,
                height: 1.5,
                backgroundColor: accent,
                marginBottom: 5,
                borderRadius: 2,
              }}
            />
            <div
              style={{
                height: 5,
                borderRadius: 2,
                width: "90%",
                backgroundColor: `${config.text_light}E6`,
                marginBottom: 3,
              }}
            />
            <div
              style={{
                height: 3,
                borderRadius: 2,
                width: "70%",
                backgroundColor: `${config.text_light}99`,
              }}
            />
            <div
              style={{
                height: 2,
                width: 24,
                backgroundColor: accent,
                marginTop: 5,
                borderRadius: 1,
              }}
            />
          </div>
        </div>
      );

    case "announcementbanner":
      return (
        <div
          style={{
            ...baseStyle,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 12px",
          }}
        >
          <div
            style={{
              width: 24,
              height: 1.5,
              backgroundColor: isLight
                ? `${config.text_dark}33`
                : `${config.text_light}4D`,
              borderRadius: 1,
            }}
          />
          <div
            style={{
              width: "55%",
              aspectRatio: "1",
              borderRadius: 5,
              backgroundColor: isLight
                ? `${config.text_dark}1A`
                : `${config.text_light}26`,
            }}
          />
          <div style={{ textAlign: "center", width: "100%" }}>
            <div
              style={{
                height: 5,
                borderRadius: 2,
                width: "80%",
                backgroundColor: text,
                opacity: 0.85,
                margin: "0 auto 3px",
              }}
            />
            <div
              style={{
                height: 3,
                borderRadius: 2,
                width: "65%",
                backgroundColor: metaColor,
                opacity: 0.6,
                margin: "0 auto 6px",
              }}
            />
            <div
              style={{
                height: 14,
                borderRadius: 8,
                backgroundColor: accent,
                width: "45%",
                margin: "0 auto",
              }}
            />
          </div>
        </div>
      );

    case "numberedlist":
      return (
        <div style={{ ...baseStyle, padding: "10px" }}>
          <div
            style={{
              height: 4,
              borderRadius: 2,
              width: "70%",
              backgroundColor: text,
              opacity: 0.85,
              marginBottom: 8,
            }}
          />
          {[80, 65, 55, 45].map((w, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                marginBottom: 5,
              }}
            >
              <span
                style={{
                  fontSize: 7,
                  color: text,
                  opacity: 0.15,
                  fontWeight: 300,
                  minWidth: 8,
                }}
              >
                {i + 1}
              </span>
              <div
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 3,
                  backgroundColor: isLight
                    ? `${config.text_dark}12`
                    : `${config.text_light}1A`,
                  flexShrink: 0,
                }}
              />
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                <div
                  style={{
                    height: 3,
                    borderRadius: 2,
                    width: `${w}%`,
                    backgroundColor: text,
                    opacity: 0.8,
                  }}
                />
                <div
                  style={{
                    height: 2,
                    borderRadius: 2,
                    width: "50%",
                    backgroundColor: metaColor,
                    opacity: 0.5,
                  }}
                />
              </div>
              {i === 0 && (
                <div
                  style={{
                    width: 2,
                    height: 14,
                    borderRadius: 1,
                    backgroundColor: accent,
                  }}
                />
              )}
            </div>
          ))}
        </div>
      );

    case "textoverlay":
    case "playlistcover":
      return (
        <div
          style={{
            ...baseStyle,
            background: `linear-gradient(135deg, ${config.bg_dark}BF 0%, ${config.bg_dark}59 50%, ${config.bg_dark}B3 100%)`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "12px",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(135deg, ${config.secondary_color || config.bg_dark}, ${config.bg_dark})`,
              zIndex: 0,
            }}
          />
          <div
            style={{
              fontSize: 14,
              color: accent,
              opacity: 0.7,
              marginBottom: 3,
              lineHeight: 1,
              zIndex: 1,
            }}
          >
            &ldquo;
          </div>
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "85%",
              backgroundColor: `${config.text_light}D9`,
              marginBottom: 2,
              zIndex: 1,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "70%",
              backgroundColor: `${config.text_light}CC`,
              marginBottom: 2,
              zIndex: 1,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "55%",
              backgroundColor: `${config.text_light}99`,
              marginBottom: 5,
              zIndex: 1,
            }}
          />
          <div
            style={{
              height: 2,
              width: "40%",
              backgroundColor: `${config.text_light}66`,
              borderRadius: 1,
              zIndex: 1,
            }}
          />
        </div>
      );

    case "eventcard":
      return (
        <div style={{ ...baseStyle, padding: "10px" }}>
          <div
            style={{
              width: 20,
              height: 2,
              backgroundColor: accent,
              marginBottom: 5,
              borderRadius: 2,
            }}
          />
          <div
            style={{
              height: 5,
              borderRadius: 2,
              width: "90%",
              backgroundColor: text,
              opacity: 0.9,
              marginBottom: 3,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "70%",
              backgroundColor: metaColor,
              opacity: 0.6,
              marginBottom: 8,
            }}
          />
          <div
            style={{
              display: "flex",
              gap: 3,
              marginBottom: 8,
              flexWrap: "wrap",
            }}
          >
            {[40, 50, 35].map((w, i) => (
              <div
                key={i}
                style={{
                  height: 10,
                  borderRadius: 4,
                  width: w,
                  border: `1px solid ${isLight ? `${config.text_dark}1A` : `${config.text_light}33`}`,
                }}
              />
            ))}
          </div>
          <div
            style={{
              height: 14,
              borderRadius: 8,
              backgroundColor: accent,
              width: "45%",
            }}
          />
        </div>
      );

    case "reportsummary":
      return (
        <div style={{ ...baseStyle, padding: "10px" }}>
          <div
            style={{
              width: 20,
              height: 2,
              backgroundColor: accent,
              marginBottom: 5,
              borderRadius: 2,
            }}
          />
          <div
            style={{
              height: 4,
              borderRadius: 2,
              width: "90%",
              backgroundColor: text,
              opacity: 0.9,
              marginBottom: 2,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "70%",
              backgroundColor: metaColor,
              opacity: 0.6,
              marginBottom: 8,
            }}
          />
          {[75, 60, 80].map((w, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 4,
                marginBottom: 4,
              }}
            >
              <div
                style={{
                  width: 4,
                  height: 4,
                  borderRadius: "50%",
                  backgroundColor: accent,
                  marginTop: 2,
                  flexShrink: 0,
                }}
              />
              <div
                style={{
                  height: 3,
                  borderRadius: 2,
                  width: `${w}%`,
                  backgroundColor: text,
                  opacity: 0.7,
                }}
              />
            </div>
          ))}
        </div>
      );

    case "editorialessay":
      return (
        <div style={{ ...baseStyle, padding: "10px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              marginBottom: 5,
            }}
          >
            <div
              style={{
                width: 12,
                height: 1,
                backgroundColor: accent,
              }}
            />
            <div
              style={{
                height: 2,
                width: 28,
                backgroundColor: metaColor,
                opacity: 0.5,
                borderRadius: 1,
              }}
            />
          </div>
          <div
            style={{
              height: 5,
              borderRadius: 2,
              width: "95%",
              backgroundColor: text,
              opacity: 0.9,
              marginBottom: 2,
            }}
          />
          <div
            style={{
              height: 4,
              borderRadius: 2,
              width: "80%",
              backgroundColor: text,
              opacity: 0.8,
              marginBottom: 8,
            }}
          />
          <div style={{ display: "flex", gap: 6 }}>
            <div
              style={{
                width: "36%",
                aspectRatio: "3/4",
                borderRadius: 3,
                backgroundColor: isLight
                  ? `${config.text_dark}14`
                  : `${config.text_light}1F`,
                flexShrink: 0,
              }}
            />
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              {[100, 90, 95, 80].map((w, i) => (
                <div
                  key={i}
                  style={{
                    height: 3,
                    borderRadius: 2,
                    width: `${w}%`,
                    backgroundColor: metaColor,
                    opacity: 0.65,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      );

    case "centeredminimal":
    case "briefhighlight":
    case "productshowcase":
    case "quotecard":
    case "newarrivalsgrid":
    case "objectgrid":
      return (
        <div
          style={{
            ...baseStyle,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "12px 10px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              border: `1.5px solid ${isLight ? `${config.text_dark}1F` : `${config.text_light}33`}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 7,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: accent,
                opacity: 0.5,
              }}
            />
          </div>
          <div
            style={{
              height: 4,
              borderRadius: 2,
              width: "75%",
              backgroundColor: text,
              opacity: 0.85,
              marginBottom: 4,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "85%",
              backgroundColor: metaColor,
              opacity: 0.6,
              marginBottom: 2,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "65%",
              backgroundColor: metaColor,
              opacity: 0.5,
              marginBottom: 8,
            }}
          />
          <div
            style={{
              height: 2,
              width: 24,
              backgroundColor: accent,
              borderRadius: 1,
            }}
          />
        </div>
      );

    default:
      return (
        <div style={{ ...baseStyle, padding: "10px" }}>
          <div
            style={{
              height: 5,
              borderRadius: 2,
              width: "80%",
              backgroundColor: text,
              opacity: 0.85,
              marginBottom: 6,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "70%",
              backgroundColor: metaColor,
              opacity: 0.6,
              marginBottom: 2,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "90%",
              backgroundColor: metaColor,
              opacity: 0.5,
              marginBottom: 2,
            }}
          />
          <div
            style={{
              height: 3,
              borderRadius: 2,
              width: "60%",
              backgroundColor: metaColor,
              opacity: 0.45,
            }}
          />
        </div>
      );
  }
}