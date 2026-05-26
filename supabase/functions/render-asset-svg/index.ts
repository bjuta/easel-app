// Edge function: render-asset-svg
// Generates an SVG string from editor state for high-resolution export.
// The browser rasterizes the SVG to PNG/JPG using native canvas.

const ASPECTS: Record<string, { w: number; h: number }> = {
  feed: { w: 400, h: 400 },
  portrait: { w: 400, h: 500 },
  story: { w: 360, h: 640 },
  banner: { w: 640, h: 360 },
  carousel: { w: 400, h: 400 },
};

const COLORS: Record<string, { bg: string; text: string; meta: string; accent: string }> = {
  "Clean Editorial White": { bg: "#FFFFFF", text: "#1a1a1a", meta: "#8a8a8a", accent: "#4ade80" },
  "Editorial Black": { bg: "#0f0f0f", text: "#FFFFFF", meta: "#a0a0a0", accent: "#4ade80" },
  "Vibrant Portrait Field": { bg: "#6b3a5e", text: "#FFFFFF", meta: "#f5f5f0", accent: "#4ade80" },
  "Image Full-Bleed": { bg: "#1a1a1a", text: "#FFFFFF", meta: "#a0a0a0", accent: "#4ade80" },
  "Object Gallery": { bg: "#f5f5f0", text: "#1a1a1a", meta: "#8a8a8a", accent: "#4ade80" },
  Paper: { bg: "#f5f5f0", text: "#1a1a1a", meta: "#8a8a8a", accent: "#4ade80" },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxWidth: number, fontSize: number): string[] {
  const avgCharWidth = fontSize * 0.52;
  const maxChars = Math.max(1, Math.floor(maxWidth / avgCharWidth));
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [text];
}

function svgTextLines(
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
  options?: { fill?: string; fontWeight?: string; fontStyle?: string; textAnchor?: string }
): string {
  const lines = wrapText(text, maxWidth, fontSize);
  const fill = options?.fill || "#1a1a1a";
  const fontWeight = options?.fontWeight || "normal";
  const fontStyle = options?.fontStyle || "normal";
  const textAnchor = options?.textAnchor || "start";
  let out = `<text x="${x}" y="${y}" font-family="Inter, sans-serif" font-size="${fontSize}" fill="${fill}" font-weight="${fontWeight}" font-style="${fontStyle}" text-anchor="${textAnchor}">`;
  lines.forEach((line, i) => {
    const dy = i === 0 ? 0 : lineHeight;
    out += `<tspan x="${x}" dy="${dy}">${escapeXml(line)}</tspan>`;
  });
  out += "</text>";
  return out;
}

function typeLabel(entityType: string, compositionType: string): string {
  if (compositionType && compositionType !== "default") {
    return compositionType.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return entityType ? entityType.charAt(0).toUpperCase() + entityType.slice(1) : "Content";
}

function renderGenericFallback(params: any, w: number, h: number, colors: any): string {
  const pad = 28;
  const hasImage = !!params.imageUrl;
  let out = "";

  if (hasImage) {
    out += `<image href="${escapeXml(params.imageUrl)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" />`;
    out += `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#grad-${pad})" />`;
    out += `<defs><linearGradient id="grad-${pad}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(0,0,0,0.15)" /><stop offset="0.4" stop-color="rgba(0,0,0,0.35)" /><stop offset="1" stop-color="rgba(0,0,0,0.75)" /></linearGradient></defs>`;
  } else {
    out += `<rect x="0" y="0" width="${w}" height="${h}" fill="${colors.bg}" />`;
  }

  // Logo
  if (params.logoUrl) {
    out += `<image href="${escapeXml(params.logoUrl)}" x="${pad}" y="${pad + 6}" height="22" preserveAspectRatio="xMidYMid meet" />`;
  }

  // Type label
  const tl = typeLabel(params.entityType || "", params.compositionType || "");
  const isDark = colors.bg === "#0f0f0f" || colors.bg === "#1a1a1a" || colors.bg === "#6b3a5e";
  const textColor = isDark || hasImage ? "#FFFFFF" : colors.text;
  const metaColor = isDark || hasImage ? "rgba(255,255,255,0.7)" : colors.meta;

  out += svgTextLines(tl.toUpperCase(), pad, h * 0.42, w - pad * 2, 11, 16, { fill: colors.accent, fontWeight: "bold" });

  // Headline
  const hlSize = Math.min(42, Math.max(18, (w - pad * 2) / (params.headline?.length || 1) * 1.4));
  const headlineSize = Math.min(hlSize, w * 0.08);
  out += svgTextLines(params.headline || "", pad, h * 0.42 + 20, w - pad * 2, headlineSize, headlineSize * 1.15, { fill: textColor, fontWeight: "bold" });

  // Subline
  if (params.subline) {
    out += svgTextLines(params.subline, pad, h * 0.42 + 24 + headlineSize * 1.15 * (Math.min(3, Math.ceil((params.headline?.length || 1) * headlineSize * 0.52 / (w - pad * 2))) + 1), w - pad * 2, 12, 18, { fill: metaColor });
  }

  // CTA
  if (params.cta) {
    const ctaY = h * 0.42 + 60;
    out += `<text x="${pad}" y="${ctaY}" font-family="Inter, sans-serif" font-size="11" fill="${colors.accent}" font-weight="bold">${escapeXml(params.cta)} →</text>`;
  }

  // Watermark
  if (!params.canRemoveWatermark) {
    out += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="${isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.25)"}" font-weight="600" letter-spacing="1">EASEL</text>`;
  }

  return out;
}

function renderEditorialSplit(params: any, w: number, h: number, colors: any): string {
  const pad = 22;
  const imgW = w * 0.5;
  let out = "";

  // Background
  out += `<rect x="0" y="0" width="${w}" height="${h}" fill="${colors.bg}" />`;

  // Left image
  if (params.imageUrl) {
    out += `<image href="${escapeXml(params.imageUrl)}" x="0" y="0" width="${imgW}" height="${h}" preserveAspectRatio="xMidYMid slice" />`;
  } else {
    out += `<rect x="0" y="0" width="${imgW}" height="${h}" fill="${colors.meta}" opacity="0.08" />`;
  }

  // Right text
  const textX = imgW + pad;
  const textW = w - imgW - pad * 2;
  const isDark = colors.bg === "#0f0f0f" || colors.bg === "#1a1a1a" || colors.bg === "#6b3a5e";

  // Logo
  if (params.logoUrl) {
    out += `<image href="${escapeXml(params.logoUrl)}" x="${textX}" y="${pad + 6}" height="18" preserveAspectRatio="xMidYMid meet" />`;
  }

  const tl = typeLabel(params.entityType || "", params.compositionType || "");
  out += svgTextLines(tl.toUpperCase(), textX, pad + 42, textW, 9, 14, { fill: colors.accent, fontWeight: "bold" });

  const hlSize = Math.min(32, Math.max(16, textW / (params.headline?.length || 1) * 1.6));
  out += svgTextLines(params.headline || "", textX, pad + 58, textW, hlSize, hlSize * 1.15, { fill: colors.text, fontWeight: "bold" });

  if (params.subline) {
    const linesCount = Math.min(3, Math.ceil((params.headline?.length || 1) * hlSize * 0.52 / textW));
    out += svgTextLines(params.subline, textX, pad + 62 + hlSize * 1.15 * (linesCount + 0.5), textW, 11, 16, { fill: colors.meta });
  }

  if (params.cta) {
    const ctaY = h - 40;
    out += `<text x="${textX}" y="${ctaY}" font-family="Inter, sans-serif" font-size="10" fill="${colors.accent}" font-weight="bold">${escapeXml(params.cta)} →</text>`;
  }

  if (!params.canRemoveWatermark) {
    out += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="${isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.25)"}" font-weight="600" letter-spacing="1">EASEL</text>`;
  }

  return out;
}

function renderCenteredMinimal(params: any, w: number, h: number, colors: any): string {
  const pad = 32;
  const isDark = colors.bg === "#0f0f0f" || colors.bg === "#1a1a1a" || colors.bg === "#6b3a5e";
  let out = `<rect x="0" y="0" width="${w}" height="${h}" fill="${colors.bg}" />`;

  // Logo
  if (params.logoUrl) {
    out += `<image href="${escapeXml(params.logoUrl)}" x="${w / 2 - 40}" y="${h * 0.18}" height="18" preserveAspectRatio="xMidYMid meet" />`;
  }

  // Decorative circle
  out += `<circle cx="${w / 2}" cy="${h * 0.28}" r="12" fill="${colors.accent}" opacity="0.3" />`;
  out += `<circle cx="${w / 2}" cy="${h * 0.28}" r="6" fill="${colors.accent}" opacity="0.5" />`;

  const textW = w - pad * 2;
  const hlSize = Math.min(36, Math.max(18, textW / (params.headline?.length || 1) * 1.4));
  const midY = h * 0.38;

  out += svgTextLines(params.headline || "", w / 2, midY, textW, hlSize, hlSize * 1.2, { fill: colors.text, fontWeight: "bold", textAnchor: "middle" });

  if (params.subline) {
    const lines = Math.ceil((params.headline?.length || 1) * hlSize * 0.52 / textW);
    out += svgTextLines(params.subline, w / 2, midY + hlSize * 1.2 * (lines + 0.8), textW, 12, 18, { fill: colors.meta, textAnchor: "middle" });
  }

  if (params.cta) {
    const ctaY = midY + 80;
    out += `<text x="${w / 2}" y="${ctaY}" font-family="Inter, sans-serif" font-size="10" fill="${colors.accent}" font-weight="bold" text-anchor="middle" letter-spacing="1">${escapeXml(params.cta.toUpperCase())}</text>`;
  }

  if (!params.canRemoveWatermark) {
    out += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="${isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.25)"}" font-weight="600" letter-spacing="1">EASEL</text>`;
  }

  return out;
}

function renderTextOverlay(params: any, w: number, h: number, colors: any): string {
  const pad = 28;
  let out = "";

  if (params.imageUrl) {
    out += `<image href="${escapeXml(params.imageUrl)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" />`;
  } else {
    out += `<rect x="0" y="0" width="${w}" height="${h}" fill="#444" />`;
  }
  out += `<rect x="0" y="0" width="${w}" height="${h}" fill="rgba(0,0,0,0.55)" />`;

  if (params.logoUrl) {
    out += `<image href="${escapeXml(params.logoUrl)}" x="${pad}" y="${h * 0.12}" height="18" preserveAspectRatio="xMidYMid meet" />`;
  }

  // Quote mark
  out += `<text x="${w / 2}" y="${h * 0.22}" font-family="EB Garamond, serif" font-size="${Math.min(72, w * 0.12)}" fill="${colors.accent}" opacity="0.5" text-anchor="middle">&ldquo;</text>`;

  const textW = w - pad * 2;
  const hlSize = Math.min(28, Math.max(14, textW / (params.headline?.length || 1) * 1.3));
  out += svgTextLines(params.headline || "", w / 2, h * 0.28, textW, hlSize, hlSize * 1.3, { fill: "#FFFFFF", fontStyle: "italic", textAnchor: "middle" });

  if (params.subline) {
    const lines = Math.ceil((params.headline?.length || 1) * hlSize * 0.48 / textW);
    out += svgTextLines(`— ${params.subline}`, w / 2, h * 0.28 + hlSize * 1.3 * (lines + 0.6), textW, 11, 18, { fill: "rgba(255,255,255,0.6)", fontWeight: "bold", textAnchor: "middle" });
  }

  if (!params.canRemoveWatermark) {
    out += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="rgba(255,255,255,0.35)" font-weight="600" letter-spacing="1">EASEL</text>`;
  }

  return out;
}

function renderQuoteCard(params: any, w: number, h: number, colors: any): string {
  const pad = 32;
  const isDark = colors.bg === "#0f0f0f" || colors.bg === "#1a1a1a" || colors.bg === "#6b3a5e";
  let out = `<rect x="0" y="0" width="${w}" height="${h}" fill="${colors.bg}" />`;

  if (params.logoUrl) {
    out += `<image href="${escapeXml(params.logoUrl)}" x="${w / 2 - 40}" y="${pad + 6}" height="18" preserveAspectRatio="xMidYMid meet" />`;
  }

  out += `<text x="${w / 2}" y="${h * 0.18}" font-family="EB Garamond, serif" font-size="${Math.min(72, w * 0.12)}" fill="${colors.accent}" opacity="0.5" text-anchor="middle">&ldquo;</text>`;

  const textW = w - pad * 2;
  const hlSize = Math.min(28, Math.max(14, textW / (params.headline?.length || 1) * 1.3));
  out += svgTextLines(params.headline || "", w / 2, h * 0.24, textW, hlSize, hlSize * 1.35, { fill: colors.text, fontStyle: "italic", textAnchor: "middle" });

  if (params.subline) {
    const lines = Math.ceil((params.headline?.length || 1) * hlSize * 0.48 / textW);
    out += svgTextLines(`— ${params.subline}`, w / 2, h * 0.24 + hlSize * 1.35 * (lines + 0.6), textW, 11, 18, { fill: colors.meta, fontWeight: "bold", textAnchor: "middle" });
  }

  if (!params.canRemoveWatermark) {
    out += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="${isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.25)"}" font-weight="600" letter-spacing="1">EASEL</text>`;
  }

  return out;
}

function renderAnnouncementBanner(params: any, w: number, h: number, colors: any): string {
  const pad = 24;
  const isDark = colors.bg === "#0f0f0f" || colors.bg === "#1a1a1a" || colors.bg === "#6b3a5e";
  let out = `<rect x="0" y="0" width="${w}" height="${h}" fill="${colors.bg}" />`;

  if (params.logoUrl) {
    out += `<image href="${escapeXml(params.logoUrl)}" x="${w / 2 - 40}" y="${pad + 6}" height="18" preserveAspectRatio="xMidYMid meet" />`;
  }

  const tl = typeLabel(params.entityType || "", params.compositionType || "");
  out += `<text x="${w / 2}" y="${pad + 38}" font-family="Inter, sans-serif" font-size="10" fill="${isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)"}" font-weight="bold" text-anchor="middle" letter-spacing="1.2">${escapeXml(tl.toUpperCase())}</text>`;

  // Center image
  if (params.imageUrl) {
    const imgSize = w * 0.55;
    const imgY = h * 0.15;
    out += `<rect x="${(w - imgSize) / 2}" y="${imgY}" width="${imgSize}" height="${imgSize}" rx="8" fill="rgba(0,0,0,0.08)" />`;
    out += `<image href="${escapeXml(params.imageUrl)}" x="${(w - imgSize) / 2}" y="${imgY}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid slice" clip-path="inset(0% round 8px)" />`;
  }

  const textW = w - pad * 2;
  const hlSize = Math.min(32, Math.max(16, textW / (params.headline?.length || 1) * 1.4));
  const textY = params.imageUrl ? h * 0.15 + w * 0.55 + 20 : h * 0.35;

  out += svgTextLines(params.headline || "", w / 2, textY, textW, hlSize, hlSize * 1.15, { fill: colors.text, fontWeight: "bold", textAnchor: "middle" });

  if (params.subline) {
    const lines = Math.ceil((params.headline?.length || 1) * hlSize * 0.52 / textW);
    out += svgTextLines(params.subline, w / 2, textY + hlSize * 1.15 * (lines + 0.5), textW, 11, 18, { fill: colors.meta, textAnchor: "middle" });
  }

  if (params.cta) {
    const ctaY = textY + 60;
    const ctaW = Math.min(140, params.cta.length * 11 + 32);
    out += `<rect x="${(w - ctaW) / 2}" y="${ctaY}" width="${ctaW}" height="32" rx="16" fill="${colors.accent}" />`;
    out += `<text x="${w / 2}" y="${ctaY + 21}" font-family="Inter, sans-serif" font-size="10" fill="#FFFFFF" font-weight="bold" text-anchor="middle">${escapeXml(params.cta)}</text>`;
  }

  if (!params.canRemoveWatermark) {
    out += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="${isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.25)"}" font-weight="600" letter-spacing="1">EASEL</text>`;
  }

  return out;
}

function renderPlaylistCover(params: any, w: number, h: number, colors: any): string {
  const pad = 28;
  let out = "";

  if (params.imageUrl) {
    out += `<image href="${escapeXml(params.imageUrl)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" />`;
  } else {
    out += `<rect x="0" y="0" width="${w}" height="${h}" fill="#333" />`;
  }

  // Diagonal gradient
  out += `<defs><linearGradient id="playlist-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(0,0,0,0.7)" /><stop offset="0.5" stop-color="rgba(0,0,0,0.3)" /><stop offset="1" stop-color="rgba(0,0,0,0.65)" /></linearGradient></defs>`;
  out += `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#playlist-grad)" />`;

  if (params.logoUrl) {
    out += `<image href="${escapeXml(params.logoUrl)}" x="${pad}" y="${pad + 6}" height="18" preserveAspectRatio="xMidYMid meet" />`;
  }

  const tl = typeLabel(params.entityType || "", params.compositionType || "");
  const textW = w - pad * 2;

  out += `<text x="${w / 2}" y="${h * 0.28}" font-family="Inter, sans-serif" font-size="10" fill="${colors.accent}" font-weight="bold" text-anchor="middle" letter-spacing="1.2">${escapeXml(tl.toUpperCase())}</text>`;

  const hlSize = Math.min(42, Math.max(20, textW / (params.headline?.length || 1) * 1.5));
  out += svgTextLines(params.headline || "", w / 2, h * 0.32, textW, hlSize, hlSize * 1.1, { fill: "#FFFFFF", fontWeight: "bold", textAnchor: "middle" });

  if (params.subline) {
    const lines = Math.ceil((params.headline?.length || 1) * hlSize * 0.52 / textW);
    out += svgTextLines(params.subline, w / 2, h * 0.32 + hlSize * 1.1 * (lines + 0.6), textW, 12, 18, { fill: "rgba(255,255,255,0.7)", textAnchor: "middle" });
  }

  if (!params.canRemoveWatermark) {
    out += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="rgba(255,255,255,0.35)" font-weight="600" letter-spacing="1">EASEL</text>`;
  }

  return out;
}

function renderHeroTextBottom(params: any, w: number, h: number, colors: any): string {
  const pad = 24;
  let out = "";

  if (params.imageUrl) {
    out += `<image href="${escapeXml(params.imageUrl)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" />`;
  } else {
    out += `<rect x="0" y="0" width="${w}" height="${h}" fill="#333" />`;
  }

  // Bottom gradient
  out += `<defs><linearGradient id="htb-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(0,0,0,0.05)" /><stop offset="0.45" stop-color="rgba(0,0,0,0.4)" /><stop offset="1" stop-color="rgba(0,0,0,0.82)" /></linearGradient></defs>`;
  out += `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#htb-grad)" />`;

  if (params.logoUrl) {
    out += `<image href="${escapeXml(params.logoUrl)}" x="${pad}" y="${pad + 6}" height="18" preserveAspectRatio="xMidYMid meet" />`;
  }

  const tl = typeLabel(params.entityType || "", params.compositionType || "");
  const textW = w - pad * 2;
  const bottomY = h - 110;

  out += svgTextLines(tl.toUpperCase(), pad, bottomY - 30, textW, 10, 16, { fill: colors.accent, fontWeight: "bold" });

  const hlSize = Math.min(36, Math.max(18, textW / (params.headline?.length || 1) * 1.4));
  out += svgTextLines(params.headline || "", pad, bottomY, textW, hlSize, hlSize * 1.15, { fill: "#FFFFFF", fontWeight: "bold" });

  if (params.subline) {
    const lines = Math.ceil((params.headline?.length || 1) * hlSize * 0.52 / textW);
    out += svgTextLines(params.subline, pad, bottomY + hlSize * 1.15 * (lines + 0.5), textW, 12, 18, { fill: "rgba(255,255,255,0.75)" });
  }

  if (params.cta) {
    const ctaY = bottomY + 60;
    out += `<text x="${pad}" y="${ctaY}" font-family="Inter, sans-serif" font-size="10" fill="${colors.accent}" font-weight="bold">${escapeXml(params.cta)} →</text>`;
  }

  if (!params.canRemoveWatermark) {
    out += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="rgba(255,255,255,0.35)" font-weight="600" letter-spacing="1">EASEL</text>`;
  }

  return out;
}

function generateSVG(params: any): string {
  const aspect = ASPECTS[params.format] || ASPECTS.feed;
  const scale = Math.max(1, params.pixelRatio || 2);
  const w = Math.round((params.width || aspect.w) * scale);
  const h = Math.round((params.height || aspect.h) * scale);
  const colors = COLORS[params.colorMode] || COLORS["Clean Editorial White"];
  const ct = params.compositionType || "default";

  let content = "";
  switch (ct) {
    case "editorial_split":
    case "product_showcase":
      content = renderEditorialSplit(params, w, h, colors);
      break;
    case "centered_minimal":
    case "signal_card":
    case "guide_object":
      content = renderCenteredMinimal(params, w, h, colors);
      break;
    case "text_overlay":
      content = renderTextOverlay(params, w, h, colors);
      break;
    case "quote_card":
      content = renderQuoteCard(params, w, h, colors);
      break;
    case "announcement_banner":
    case "release_announcement":
    case "launch_announcement":
      content = renderAnnouncementBanner(params, w, h, colors);
      break;
    case "playlist_cover":
    case "collection_cover":
      content = renderPlaylistCover(params, w, h, colors);
      break;
    case "hero_text_bottom":
    case "full_bleed_question":
      content = renderHeroTextBottom(params, w, h, colors);
      break;
    default:
      // Generic fallback for grids, lists, essays, etc.
      content = renderGenericFallback(params, w, h, colors);
      break;
  }

  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    });
  }

  try {
    const body = await req.json();
    const svg = generateSVG(body);
    return new Response(JSON.stringify({ svg }), {
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    });
  }
});