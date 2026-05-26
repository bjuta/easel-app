import SCHOOL_ATOMS, {
  type SchoolAtoms,
  type AtomWeight,
} from "@/pages/studio/admin/design-library/lib/schoolAtoms";

export interface SVGSpecimen {
  school: string;
  format?: string;
  headline?: string;
  subline?: string;
  cta?: string;
  layout_family?: string;
  entity_type?: string;
  imageUrl?: string;
  /** Specific atom assignments to use instead of random sampling */
  atoms?: Record<string, string>;
}

const FORMAT_DIMS: Record<string, { w: number; h: number }> = {
  feed: { w: 400, h: 400 },
  portrait: { w: 400, h: 500 },
  story: { w: 360, h: 640 },
  banner: { w: 640, h: 360 },
  carousel: { w: 400, h: 400 },
};

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pickFromPool(pool: string[], rand: () => number): string {
  if (pool.length === 0) return "";
  return pool[Math.floor(rand() * pool.length)];
}

function sampleCategory(
  school: SchoolAtoms,
  category: keyof SchoolAtoms,
  rand: () => number
): string {
  const weights = school[category] as Record<string, AtomWeight>;
  const pool: string[] = [];
  Object.entries(weights).forEach(([atom, weight]) => {
    if (weight === "refused") return;
    const count =
      weight === "primary" ? 8 : weight === "common" ? 5 : weight === "occasional" ? 2 : 1;
    for (let i = 0; i < count; i++) pool.push(atom);
  });
  return pickFromPool(pool, rand);
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [text];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function svgTextLines(
  text: string,
  x: number,
  y: number,
  maxChars: number,
  fontSize: number,
  lineHeight: number,
  opts: {
    fill?: string;
    weight?: string;
    anchor?: string;
    style?: string;
    family?: string;
  }
): string {
  const lines = wrapLines(text, maxChars);
  let out = `<text x="${x}" y="${y}" font-family="${opts.family || "Inter, sans-serif"}" font-size="${fontSize}" fill="${opts.fill || "#1a1a1a"}" font-weight="${opts.weight || "normal"}" font-style="${opts.style || "normal"}" text-anchor="${opts.anchor || "start"}">`;
  lines.forEach((line, i) => {
    const dy = i === 0 ? 0 : lineHeight;
    out += `<tspan x="${x}" dy="${dy}">${escapeXml(line)}</tspan>`;
  });
  out += "</text>";
  return out;
}

function fontSizeForWidth(width: number): number {
  return Math.max(14, Math.min(42, width * 0.045));
}

function isDarkColor(hex: string): boolean {
  const c = hex.replace("#", "");
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness < 128;
}

/** Build a deterministic atom map from specific assignments, or sample randomly */
function buildAtomMap(
  school: SchoolAtoms,
  rand: () => number,
  specificAtoms?: Record<string, string>
): Record<string, string> {
  const categories: Array<keyof SchoolAtoms> = [
    "composition_bias",
    "density",
    "typography",
    "color",
    "imagery",
    "cta",
    "logo",
    "device",
  ];

  const map: Record<string, string> = {};
  categories.forEach((cat) => {
    const key = String(cat);
    if (specificAtoms?.[key]) {
      map[key] = specificAtoms[key];
    } else {
      map[key] = sampleCategory(school, cat, rand);
    }
  });
  return map;
}

export function generateCompositionSVG(specimen: SVGSpecimen, seed: number): string {
  const schoolKey = (specimen.school || "swiss").toLowerCase().replace(/\s+/g, "_");
  const school = SCHOOL_ATOMS[schoolKey] || SCHOOL_ATOMS["swiss"];
  const fmtKey = (specimen.format || "feed").replace(/:/g, "");
  const dims = FORMAT_DIMS[fmtKey] || FORMAT_DIMS.feed;
  const w = dims.w;
  const h = dims.h;
  const rand = seededRandom(seed);

  // Build atom map — use specific atoms if provided, else sample randomly
  const atoms = buildAtomMap(school, rand, specimen.atoms);

  const compositionBias = atoms.composition_bias;
  const density = atoms.density;
  const typography = atoms.typography;
  const colorAtom = atoms.color;
  const imagery = atoms.imagery;
  const ctaStyle = atoms.cta;
  const logoStyle = atoms.logo;
  const device = atoms.device;

  // Color palette
  const palette = [...school.palette].sort(() => rand() - 0.5);
  const bg = palette[0];
  const text = palette[1];
  const accent = palette[2];
  const meta = palette[3];
  const darkBg = isDarkColor(bg);
  const textColor = darkBg ? "#FFFFFF" : text;
  const metaColor = darkBg ? "rgba(255,255,255,0.7)" : meta;
  const accentColor = accent;

  // Density affects padding and spacing
  let pad = 24;
  if (density === "sparse") pad = 40;
  if (density === "dense") pad = 14;
  if (density === "maximal") pad = 10;

  // Typography affects font and sizing
  let fontFamily = school.fonts.headline;
  let bodyFont = school.fonts.body;
  let metaFont = school.fonts.meta;
  let headlineWeight = "700";
  let headlineStyle = "normal";

  if (typography === "restrained_geometric") {
    headlineWeight = "400";
  } else if (typography === "loose_small_editorial") {
    headlineWeight = "400";
    headlineStyle = "italic";
  } else if (typography === "utility_monospace") {
    fontFamily = "'JetBrains Mono', monospace";
  } else if (typography === "mixed_weight_aggressive") {
    headlineWeight = "900";
  } else if (typography === "tight_stacked_display") {
    headlineWeight = "800";
  }

  const headline = specimen.headline || "Untitled";
  const subline = specimen.subline || "";
  const cta = specimen.cta || "";

  let svg = "";
  const defs: string[] = [];

  // Background
  svg += `<rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" />`;

  // IMAGERY
  if (imagery === "full_bleed_background" || imagery === "editorial_crop") {
    if (specimen.imageUrl) {
      svg += `<image href="${escapeXml(specimen.imageUrl)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" />`;
    }
    if (imagery === "full_bleed_background") {
      svg += `<rect x="0" y="0" width="${w}" height="${h}" fill="${darkBg ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.2)"}" />`;
    }
  } else if (imagery === "abstract_shapes") {
    const shapeCount = density === "maximal" ? 6 : density === "dense" ? 4 : 2;
    for (let i = 0; i < shapeCount; i++) {
      const sx = Math.floor(rand() * w);
      const sy = Math.floor(rand() * h);
      const sr = 20 + Math.floor(rand() * 80);
      const sc = palette[Math.floor(rand() * palette.length)];
      const opacity = 0.15 + rand() * 0.25;
      const shapeType = Math.floor(rand() * 3);
      if (shapeType === 0) {
        svg += `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${sc}" opacity="${opacity}" />`;
      } else if (shapeType === 1) {
        svg += `<rect x="${sx}" y="${sy}" width="${sr * 1.5}" height="${sr}" rx="${sr * 0.2}" fill="${sc}" opacity="${opacity}" />`;
      } else {
        svg += `<polygon points="${sx},${sy - sr} ${sx + sr},${sy + sr} ${sx - sr},${sy + sr}" fill="${sc}" opacity="${opacity}" />`;
      }
    }
  } else if (imagery === "duotone_image") {
    defs.push(
      `<linearGradient id="duo-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${palette[0]}" /><stop offset="1" stop-color="${palette[2]}" /></linearGradient>`
    );
    if (specimen.imageUrl) {
      svg += `<image href="${escapeXml(specimen.imageUrl)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" style="filter: grayscale(100%)" />`;
    }
    svg += `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#duo-grad)" opacity="0.6" style="mix-blend-mode: multiply" />`;
  } else if (imagery === "illustration_system") {
    const cx = w / 2;
    const cy = h / 2;
    const size = Math.min(w, h) * 0.25;
    svg += `<circle cx="${cx}" cy="${cy}" r="${size}" fill="none" stroke="${accentColor}" stroke-width="2" opacity="0.4" />`;
    svg += `<circle cx="${cx}" cy="${cy}" r="${size * 0.6}" fill="${accentColor}" opacity="0.15" />`;
    svg += `<circle cx="${cx}" cy="${cy}" r="${size * 0.3}" fill="${accentColor}" opacity="0.3" />`;
  }

  // COMPOSITION BIAS → layout arrangement
  let headlineX = pad;
  let headlineY = h * 0.35;
  let headlineMaxChars = Math.floor((w - pad * 2) / (fontSizeForWidth(w) * 0.55));
  let textAnchor = "start";
  let sublineX = pad;
  let sublineY = 0;
  let ctaX = pad;
  let ctaY = h - pad - 30;
  let typeLabelX = pad;
  let typeLabelY = pad + 24;
  let logoX = pad;
  let logoY = pad;

  if (compositionBias === "centered_symmetric") {
    headlineX = w / 2;
    textAnchor = "middle";
    sublineX = w / 2;
    ctaX = w / 2;
    typeLabelX = w / 2;
    logoX = w / 2 - 30;
  } else if (compositionBias === "edge_anchored") {
    headlineX = pad;
    textAnchor = "start";
    ctaX = w - pad;
    ctaY = h - pad - 30;
    if (rand() > 0.5) {
      headlineX = w - pad;
      textAnchor = "end";
      sublineX = w - pad;
      typeLabelX = w - pad;
      ctaX = w - pad;
      logoX = w - pad - 40;
    }
  } else if (compositionBias === "poster_stack") {
    headlineY = h * 0.18;
    ctaY = h - pad - 50;
  } else if (compositionBias === "modular_grid") {
    headlineX = pad;
    headlineY = h * 0.55;
    typeLabelY = h * 0.42;
  } else if (compositionBias === "asymmetric") {
    if (rand() > 0.5) {
      headlineX = w * 0.55;
      textAnchor = "start";
    }
  }

  const hlSize = Math.min(
    42,
    Math.max(16, ((w - pad * 2) / Math.max(1, headline.length)) * 1.6)
  );
  const lineH = hlSize * 1.2;

  // LOGO
  if (logoStyle === "small_confident_corner") {
    svg += `<rect x="${logoX}" y="${logoY}" width="30" height="12" fill="${textColor}" opacity="0.6" rx="2" />`;
    svg += `<text x="${logoX + 15}" y="${logoY + 9}" font-family="${metaFont}" font-size="7" fill="${darkBg ? bg : "#FFFFFF"}" text-anchor="middle" font-weight="bold">${escapeXml(specimen.school?.slice(0, 2).toUpperCase() || "WK")}</text>`;
  } else if (logoStyle === "large_brand_mark") {
    svg += `<text x="${w / 2}" y="${pad + 30}" font-family="${fontFamily}" font-size="${Math.min(24, w * 0.06)}" fill="${textColor}" text-anchor="middle" font-weight="${headlineWeight}" opacity="0.15">${escapeXml(specimen.school?.toUpperCase() || "WAKILISHA")}</text>`;
  } else if (logoStyle === "stamp_overlay") {
    const stampSize = 40;
    svg += `<rect x="${w - pad - stampSize}" y="${pad}" width="${stampSize}" height="${stampSize}" fill="none" stroke="${accentColor}" stroke-width="1.5" opacity="0.5" />`;
    svg += `<text x="${w - pad - stampSize / 2}" y="${pad + stampSize / 2 + 3}" font-family="${metaFont}" font-size="8" fill="${accentColor}" text-anchor="middle" font-weight="bold">${escapeXml(specimen.school?.slice(0, 3).toUpperCase() || "WKS")}</text>`;
  } else if (logoStyle === "header_anchored") {
    svg += `<rect x="0" y="0" width="${w}" height="${pad + 12}" fill="${darkBg ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)"}" />`;
    svg += `<text x="${pad}" y="${pad}" font-family="${metaFont}" font-size="9" fill="${metaColor}" font-weight="bold" letter-spacing="2">${escapeXml(specimen.school?.toUpperCase() || "WAKILISHA")}</text>`;
  } else if (logoStyle === "signature_bottom") {
    svg += `<text x="${w / 2}" y="${h - pad - 8}" font-family="${metaFont}" font-size="8" fill="${metaColor}" text-anchor="middle" letter-spacing="3">${escapeXml(specimen.school?.toUpperCase() || "WAKILISHA")}</text>`;
  }

  // TYPE LABEL
  const typeLabel = specimen.entity_type
    ? specimen.entity_type.charAt(0).toUpperCase() + specimen.entity_type.slice(1)
    : "Content";
  svg += svgTextLines(
    typeLabel.toUpperCase(),
    typeLabelX,
    typeLabelY,
    Math.floor((w - pad * 2) / 6),
    9,
    14,
    { fill: accentColor, weight: "bold", anchor: textAnchor, family: metaFont }
  );

  // HEADLINE
  svg += svgTextLines(
    headline,
    headlineX,
    headlineY,
    Math.floor((w - pad * 2) / (hlSize * 0.52)),
    hlSize,
    lineH,
    { fill: textColor, weight: headlineWeight, anchor: textAnchor, style: headlineStyle, family: fontFamily }
  );

  // Calculate subline Y based on headline lines
  const hlLines = wrapLines(headline, Math.floor((w - pad * 2) / (hlSize * 0.52)));
  sublineY = headlineY + lineH * (hlLines.length + 0.5);

  // SUBLINE
  if (subline) {
    svg += svgTextLines(
      subline,
      sublineX,
      sublineY,
      Math.floor((w - pad * 2) / 6),
      11,
      18,
      { fill: metaColor, anchor: textAnchor, family: bodyFont }
    );
  }

  // CTA
  if (cta) {
    if (ctaStyle === "prominent_button" || ctaStyle === "badge_cta") {
      const ctaW = Math.min(140, cta.length * 11 + 32);
      const ctaH = 28;
      const ctaRectX =
        ctaStyle === "badge_cta"
          ? w - pad - ctaW
          : textAnchor === "middle"
          ? (w - ctaW) / 2
          : ctaX;
      svg += `<rect x="${ctaRectX}" y="${ctaY}" width="${ctaW}" height="${ctaH}" rx="${ctaStyle === "badge_cta" ? 4 : 14}" fill="${accentColor}" />`;
      svg += `<text x="${ctaRectX + ctaW / 2}" y="${ctaY + 19}" font-family="${metaFont}" font-size="9" fill="${isDarkColor(accentColor) ? "#FFFFFF" : "#000000"}" text-anchor="middle" font-weight="bold">${escapeXml(cta)}</text>`;
    } else if (ctaStyle === "text_link" || ctaStyle === "edge_tab") {
      svg += `<text x="${ctaX}" y="${ctaY + 14}" font-family="${metaFont}" font-size="10" fill="${accentColor}" font-weight="bold" text-anchor="${textAnchor}">${escapeXml(cta)} ${textAnchor === "end" ? "←" : "→"}</text>`;
    } else if (ctaStyle === "quiet_bottom_rail") {
      svg += `<rect x="0" y="${h - 2}" width="${w}" height="2" fill="${accentColor}" opacity="0.6" />`;
    } else if (ctaStyle === "embedded_signature") {
      svg += `<text x="${textAnchor === "middle" ? w / 2 : pad}" y="${h - pad}" font-family="${bodyFont}" font-size="9" fill="${metaColor}" text-anchor="${textAnchor}" font-style="italic">${escapeXml(cta)}</text>`;
    }
  }

  // DEVICE decorative elements
  if (device === "editorial_hairline") {
    const hairY = headlineY - 20;
    svg += `<line x1="${pad}" y1="${hairY}" x2="${w - pad}" y2="${hairY}" stroke="${accentColor}" stroke-width="0.5" opacity="0.5" />`;
  } else if (device === "column_rule") {
    const colW = (w - pad * 2) / 3;
    svg += `<line x1="${pad + colW}" y1="${pad}" x2="${pad + colW}" y2="${h - pad}" stroke="${accentColor}" stroke-width="0.5" opacity="0.3" />`;
    svg += `<line x1="${pad + colW * 2}" y1="${pad}" x2="${pad + colW * 2}" y2="${h - pad}" stroke="${accentColor}" stroke-width="0.5" opacity="0.3" />`;
  } else if (device === "numeric_overlay") {
    svg += `<text x="${w - pad - 10}" y="${h - pad - 20}" font-family="${metaFont}" font-size="${Math.min(48, w * 0.1)}" fill="${accentColor}" opacity="0.08" text-anchor="end" font-weight="bold">${String(Math.floor(rand() * 99) + 1).padStart(2, "0")}</text>`;
  } else if (device === "oversized_punctuation") {
    svg += `<text x="${textAnchor === "middle" ? w / 2 : pad}" y="${headlineY - 30}" font-family="${fontFamily}" font-size="${Math.min(72, w * 0.15)}" fill="${accentColor}" opacity="0.2" text-anchor="${textAnchor}" font-weight="bold">${escapeXml(["\"", "'", "&", "#", "*", "§"][Math.floor(rand() * 6)])}</text>`;
  } else if (device === "letterform_motif") {
    const letter = specimen.school?.charAt(0).toUpperCase() || "W";
    svg += `<text x="${w / 2}" y="${h / 2 + 20}" font-family="${fontFamily}" font-size="${Math.min(200, w * 0.45)}" fill="${accentColor}" opacity="0.06" text-anchor="middle" font-weight="bold">${escapeXml(letter)}</text>`;
  } else if (device === "negative_third") {
    const thirdW = w / 3;
    const side = rand() > 0.5 ? "left" : "right";
    const nx = side === "left" ? 0 : w - thirdW;
    svg += `<rect x="${nx}" y="0" width="${thirdW}" height="${h}" fill="${textColor}" opacity="0.92" />`;
    svg += `<text x="${nx + thirdW / 2}" y="${h / 2}" font-family="${fontFamily}" font-size="${Math.min(24, thirdW * 0.12)}" fill="${bg}" text-anchor="middle" font-weight="bold">${escapeXml(headline.slice(0, 12))}</text>`;
  } else if (device === "text_as_pattern") {
    const patternText = specimen.school?.toUpperCase() || "WAKILISHA";
    defs.push(
      `<pattern id="textpat" x="0" y="0" width="${patternText.length * 8 + 20}" height="20" patternUnits="userSpaceOnUse"><text x="5" y="14" font-family="${metaFont}" font-size="8" fill="${accentColor}" opacity="0.08">${escapeXml(patternText)}</text></pattern></defs>`
    );
    svg += `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#textpat)" />`;
  } else if (device === "stamped_initials") {
    svg += `<rect x="${pad}" y="${h - pad - 24}" width="30" height="20" fill="none" stroke="${accentColor}" stroke-width="1" opacity="0.5" />`;
    svg += `<text x="${pad + 15}" y="${h - pad - 10}" font-family="${metaFont}" font-size="9" fill="${accentColor}" text-anchor="middle" font-weight="bold">${escapeXml(specimen.school?.slice(0, 2).toUpperCase() || "WK")}</text>`;
  } else if (device === "brand_vector_corner") {
    const triSize = 30;
    svg += `<polygon points="0,0 ${triSize},0 0,${triSize}" fill="${accentColor}" opacity="0.3" />`;
    svg += `<polygon points="${w},${h} ${w - triSize},${h} ${w},${h - triSize}" fill="${accentColor}" opacity="0.3" />`;
  } else if (device === "corner_frame") {
    const fw = 20;
    svg += `<rect x="${fw}" y="${fw}" width="${w - fw * 2}" height="${h - fw * 2}" fill="none" stroke="${accentColor}" stroke-width="1" opacity="0.3" />`;
  }

  // Grid lines for modular_grid
  if (compositionBias === "modular_grid") {
    const cols = 3;
    const rows = 3;
    for (let c = 1; c < cols; c++) {
      svg += `<line x1="${(w / cols) * c}" y1="0" x2="${(w / cols) * c}" y2="${h}" stroke="${accentColor}" stroke-width="0.5" opacity="0.08" />`;
    }
    for (let r = 1; r < rows; r++) {
      svg += `<line x1="0" y1="${(h / rows) * r}" x2="${w}" y2="${(h / rows) * r}" stroke="${accentColor}" stroke-width="0.5" opacity="0.08" />`;
    }
  }

  // Density-specific additions
  if (density === "maximal") {
    for (let i = 0; i < 5; i++) {
      const lx = Math.floor(rand() * w);
      const ly = Math.floor(rand() * h);
      svg += `<circle cx="${lx}" cy="${ly}" r="3" fill="${accentColor}" opacity="0.4" />`;
    }
  }

  // Watermark
  svg += `<text x="${w - 60}" y="${h - 14}" font-family="Inter, sans-serif" font-size="10" fill="${darkBg ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.15)"}" font-weight="600" letter-spacing="1">EASEL</text>`;

  if (defs.length) {
    svg = `<defs>${defs.join("")}</defs>` + svg;
  }

  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svg}</svg>`;
}

/** Convert an SVG string to a base64 data URL */
export function svgToDataURL(svg: string): string {
  const base64 = btoa(unescape(encodeURIComponent(svg)));
  return `data:image/svg+xml;base64,${base64}`;
}

/** Generate a preview data URL for a specimen record */
export function generateSpecimenPreviewDataURL(specimen: SVGSpecimen, seed = 1): string {
  const svg = generateCompositionSVG(specimen, seed);
  return svgToDataURL(svg);
}