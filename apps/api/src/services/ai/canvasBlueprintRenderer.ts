import { z, type ZodIssue } from 'zod';

// ═══════════════════════════════════════════════════════════════
// Canvas Blueprint Renderer v0.7
// Translates canvasBlueprintJson into renderable canvas documents.
// ═══════════════════════════════════════════════════════════════

export const RENDERER_VERSION = '0.7.0';

// ── Canvas Document Schema ──────────────────────────────────────

export const canvasDocumentLayerSchema = z.object({
  id: z.string(),
  type: z.enum(['text', 'image', 'logo', 'shape', 'cta', 'group']),
  role: z.string(),
  required: z.boolean(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  rotation: z.number().default(0),
  zIndex: z.number().default(0),
  styles: z.record(z.unknown()).optional(),
  contentBinding: z.record(z.unknown()).optional(),
  constraints: z.record(z.unknown()).optional(),
  responsiveBehavior: z.enum(['scale', 'reflow', 'hide', 'fixed']).optional(),
  sourceBlueprintLayerId: z.string().optional(),
});

export const canvasDocumentSchema = z.object({
  id: z.string(),
  width: z.number(),
  height: z.number(),
  background: z.record(z.unknown()).optional(),
  safeZones: z.array(z.object({
    name: z.string(),
    top: z.number(),
    bottom: z.number(),
    left: z.number(),
    right: z.number(),
  })).optional(),
  layers: z.array(canvasDocumentLayerSchema),
  tokenBindings: z.record(z.unknown()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const renderPreviewInputSchema = z.object({
  formatTarget: z.string().min(1),
  sampleContent: z.record(z.unknown()).optional(),
  renderMode: z.enum(['wireframe', 'styled_preview']).default('styled_preview'),
});

export const qualityGateResultSchema = z.object({
  rule: z.string(),
  passed: z.boolean(),
  severity: z.enum(['must', 'should', 'may']),
  message: z.string(),
  autoEnforceable: z.boolean().optional(),
  layerId: z.string().optional(),
});

export const renderPreviewOutputSchema = z.object({
  templateFamilyId: z.string(),
  formatTarget: z.string(),
  renderMode: z.enum(['wireframe', 'styled_preview']),
  canvasDocument: canvasDocumentSchema,
  warnings: z.array(z.string()),
  qualityGateResults: z.array(qualityGateResultSchema),
  provenance: z.object({
    rendererVersion: z.string(),
    renderedAt: z.string(),
    sourceFamilyId: z.string(),
    sourceBrandDesignSystemId: z.string(),
    sourceDraftId: z.string(),
    appliedVariant: z.string().optional(),
  }),
});

export type CanvasDocumentLayer = z.infer<typeof canvasDocumentLayerSchema>;
export type CanvasDocument = z.infer<typeof canvasDocumentSchema>;
export type RenderPreviewInput = z.infer<typeof renderPreviewInputSchema>;
export type RenderPreviewOutput = z.infer<typeof renderPreviewOutputSchema>;
export type QualityGateResult = z.infer<typeof qualityGateResultSchema>;

// ── Interfaces ────────────────────────────────────────────────

export interface PromotedTemplateFamily {
  id: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  templateFamilyDraftId: string;
  familyKey: string;
  displayName: string;
  surface: string;
  intent: string;
  formatTargets: string[];
  status: string;
  canvasBlueprintJson: Record<string, unknown>;
  rulesJson: Record<string, unknown>;
  provenanceJson: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface BrandDesignSystem {
  id: string;
  organizationId: string;
  brandId: string;
  payloadJson?: Record<string, unknown>;
  status: string;
  reviewStatus?: string;
}

export interface PromotedTemplateFamilyRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
}

export interface BrandDesignSystemRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
}

export interface RendererRepos {
  promotedTemplateFamilies: PromotedTemplateFamilyRepo;
  brandDesignSystems: BrandDesignSystemRepo;
}

export interface RenderPreviewResult {
  success: boolean;
  output?: RenderPreviewOutput;
  error?: string;
}

// ── Supported layer types v0.1 ────────────────────────────────

const SUPPORTED_LAYER_TYPES = new Set(['text', 'image', 'logo', 'shape', 'cta', 'group']);

// ── Default token values (fallback when BDS tokens unavailable) ─

type TokenValue = Record<string, unknown>;

type DefaultTokens = {
  typography: Record<string, TokenValue>;
  color: Record<string, TokenValue>;
};

function asTokenRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

const DEFAULT_TOKENS: DefaultTokens = {
  typography: {
    displayHeadline: { fontFamily: 'Inter', fontWeight: 700, fontSize: 48, lineHeight: 1.2 },
    bodyText: { fontFamily: 'Inter', fontWeight: 400, fontSize: 16, lineHeight: 1.5 },
    ctaText: { fontFamily: 'Inter', fontWeight: 600, fontSize: 14, lineHeight: 1.2 },
    subheadline: { fontFamily: 'Inter', fontWeight: 500, fontSize: 20, lineHeight: 1.3 },
    caption: { fontFamily: 'Inter', fontWeight: 400, fontSize: 12, lineHeight: 1.4 },
  },
  color: {
    textPrimary: { r: 42, g: 24, b: 16 },
    textSecondary: { r: 122, g: 112, b: 104 },
    textInverse: { r: 255, g: 255, b: 255 },
    background: { r: 250, g: 249, b: 247 },
    surface: { r: 255, g: 255, b: 255 },
    accent: { r: 196, g: 93, b: 58 },
    cta: { r: 42, g: 24, b: 16 },
  },
};

// ── Resolve token binding ─────────────────────────────────────

function resolveToken(
  binding: string | undefined,
  designSystemTokens: Record<string, unknown>,
  layerType: string
): Record<string, unknown> {
  if (!binding) return {};

  const parts = binding.split('.');
  let current: unknown = designSystemTokens;

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      // Try fallback
      const fallback = getDefaultToken(binding, layerType);
      return fallback;
    }
  }

  if (current && typeof current === 'object') {
    return current as Record<string, unknown>;
  }

  return getDefaultToken(binding, layerType);
}

function getDefaultToken(binding: string, layerType: string): Record<string, unknown> {
  // typography tokens
  if (binding.includes('display') || binding.includes('headline')) {
    return asTokenRecord(DEFAULT_TOKENS.typography.displayHeadline);
  }
  if (binding.includes('body')) {
    return asTokenRecord(DEFAULT_TOKENS.typography.bodyText);
  }
  if (binding.includes('cta')) {
    return asTokenRecord(DEFAULT_TOKENS.typography.ctaText);
  }
  if (binding.includes('sub') || binding.includes('caption')) {
    return asTokenRecord(DEFAULT_TOKENS.typography.subheadline);
  }

  // color tokens
  if (binding.includes('textPrimary')) {
    return asTokenRecord(DEFAULT_TOKENS.color.textPrimary);
  }
  if (binding.includes('textSecondary')) {
    return asTokenRecord(DEFAULT_TOKENS.color.textSecondary);
  }
  if (binding.includes('textInverse')) {
    return asTokenRecord(DEFAULT_TOKENS.color.textInverse);
  }
  if (binding.includes('background')) {
    return asTokenRecord(DEFAULT_TOKENS.color.background);
  }
  if (binding.includes('surface')) {
    return asTokenRecord(DEFAULT_TOKENS.color.surface);
  }
  if (binding.includes('accent')) {
    return asTokenRecord(DEFAULT_TOKENS.color.accent);
  }
  if (binding.includes('cta')) {
    return asTokenRecord(DEFAULT_TOKENS.color.cta);
  }

  // Layer-type defaults
  if (layerType === 'text') {
    return asTokenRecord(DEFAULT_TOKENS.typography.bodyText);
  }
  if (layerType === 'cta') {
    return {
      ...asTokenRecord(DEFAULT_TOKENS.typography.ctaText),
      ...asTokenRecord(DEFAULT_TOKENS.color.cta),
    };
  }

  return {};
}

// ── Color helpers ─────────────────────────────────────────────

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function tokenColorToHex(token: Record<string, unknown>): string | null {
  if (typeof token.hex === 'string') return token.hex;
  if (typeof token.r === 'number' && typeof token.g === 'number' && typeof token.b === 'number') {
    return rgbToHex(token.r, token.g, token.b);
  }
  if (typeof token.color === 'string') return token.color;
  return null;
}

// ── Contrast ratio ────────────────────────────────────────────

function luminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(rgb1: { r: number; g: number; b: number }, rgb2: { r: number; g: number; b: number }): number {
  const lum1 = luminance(rgb1.r, rgb1.g, rgb1.b);
  const lum2 = luminance(rgb2.r, rgb2.g, rgb2.b);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

// ── Position rule resolver ───────────────────────────────────

function resolvePosition(
  rule: string,
  canvasWidth: number,
  canvasHeight: number,
  layerWidth: number,
  layerHeight: number,
  safeZones: Array<{ name: string; top: number; bottom: number; left: number; right: number }>
): { x: number; y: number; width: number; height: number } {
  const margin = 24;
  const safeTop = safeZones.find((z) => z.name === 'top')?.bottom ?? 0;
  const safeBottom = safeZones.find((z) => z.name === 'bottom')?.top ?? canvasHeight;
  const safeLeft = safeZones.find((z) => z.name === 'left')?.right ?? 0;
  const safeRight = safeZones.find((z) => z.name === 'right')?.left ?? canvasWidth;

  const safeW = safeRight - safeLeft;
  const safeH = safeBottom - safeTop;

  switch (rule) {
    case 'top_left':
      return { x: safeLeft + margin, y: safeTop + margin, width: layerWidth, height: layerHeight };
    case 'top_center':
      return { x: safeLeft + safeW / 2 - layerWidth / 2, y: safeTop + margin, width: layerWidth, height: layerHeight };
    case 'top_right':
      return { x: safeRight - layerWidth - margin, y: safeTop + margin, width: layerWidth, height: layerHeight };
    case 'center':
      return { x: safeLeft + safeW / 2 - layerWidth / 2, y: safeTop + safeH / 2 - layerHeight / 2, width: layerWidth, height: layerHeight };
    case 'bottom_left':
      return { x: safeLeft + margin, y: safeBottom - layerHeight - margin, width: layerWidth, height: layerHeight };
    case 'bottom_center':
      return { x: safeLeft + safeW / 2 - layerWidth / 2, y: safeBottom - layerHeight - margin, width: layerWidth, height: layerHeight };
    case 'bottom_right':
      return { x: safeRight - layerWidth - margin, y: safeBottom - layerHeight - margin, width: layerWidth, height: layerHeight };
    case 'full_width_top':
      return { x: safeLeft + margin, y: safeTop + margin, width: safeW - margin * 2, height: layerHeight };
    case 'full_width_bottom':
      return { x: safeLeft + margin, y: safeBottom - layerHeight - margin, width: safeW - margin * 2, height: layerHeight };
    case 'full_height_left':
      return { x: safeLeft + margin, y: safeTop + margin, width: layerWidth, height: safeH - margin * 2 };
    case 'full_height_right':
      return { x: safeRight - layerWidth - margin, y: safeTop + margin, width: layerWidth, height: safeH - margin * 2 };
    case 'hero_full':
      return { x: safeLeft, y: safeTop, width: safeW, height: safeH };
    case 'left_split':
      return { x: safeLeft + margin, y: safeTop + margin, width: Math.floor(safeW * 0.45), height: safeH - margin * 2 };
    case 'right_split':
      return { x: safeLeft + Math.floor(safeW * 0.55), y: safeTop + margin, width: Math.floor(safeW * 0.45) - margin, height: safeH - margin * 2 };
    default:
      // Try to parse as percentages
      if (rule.includes('grid_anchor')) {
        // Default grid: divide canvas into 3x3
        const colSize = safeW / 3;
        const rowSize = safeH / 3;
        if (rule.includes('top_left')) {
          return { x: safeLeft + margin, y: safeTop + margin, width: Math.min(layerWidth, colSize - margin * 2), height: Math.min(layerHeight, rowSize - margin * 2) };
        }
        if (rule.includes('top_center')) {
          return { x: safeLeft + colSize + margin, y: safeTop + margin, width: Math.min(layerWidth, colSize - margin * 2), height: Math.min(layerHeight, rowSize - margin * 2) };
        }
        if (rule.includes('bottom_center')) {
          return { x: safeLeft + colSize + margin, y: safeTop + rowSize * 2 + margin, width: Math.min(layerWidth, colSize - margin * 2), height: Math.min(layerHeight, rowSize - margin * 2) };
        }
      }
      return { x: safeLeft + margin, y: safeTop + margin, width: layerWidth, height: layerHeight };
  }
}

// ── Format dimensions map ─────────────────────────────────────

const FORMAT_DIMENSIONS: Record<string, { width: number; height: number }> = {
  instagram_square: { width: 1080, height: 1080 },
  instagram_story: { width: 1080, height: 1920 },
  instagram_reels: { width: 1080, height: 1920 },
  facebook_feed: { width: 1200, height: 630 },
  facebook_story: { width: 1080, height: 1920 },
  twitter_post: { width: 1200, height: 675 },
  linkedin_post: { width: 1200, height: 627 },
  google_ads_display: { width: 300, height: 250 },
  google_ads_search: { width: 600, height: 200 },
  email_header: { width: 600, height: 200 },
  email_body: { width: 600, height: 800 },
  web_banner: { width: 1200, height: 400 },
  a4_portrait: { width: 794, height: 1123 },
  a4_landscape: { width: 1123, height: 794 },
  square: { width: 1080, height: 1080 },
  portrait: { width: 1080, height: 1350 },
  landscape: { width: 1200, height: 675 },
};

function getFormatDimensions(formatTarget: string, baseFormat: string, baseWidth: number, baseHeight: number): { width: number; height: number } {
  const key = formatTarget.toLowerCase().replace(/\s+/g, '_');
  if (FORMAT_DIMENSIONS[key]) {
    return FORMAT_DIMENSIONS[key];
  }
  const baseKey = baseFormat.toLowerCase().replace(/\s+/g, '_');
  if (FORMAT_DIMENSIONS[baseKey]) {
    return FORMAT_DIMENSIONS[baseKey];
  }
  return { width: baseWidth || 1080, height: baseHeight || 1080 };
}

// ── Main render function ──────────────────────────────────────

export async function renderTemplateFamilyPreview(
  templateFamilyId: string,
  input: RenderPreviewInput,
  repos: RendererRepos
): Promise<RenderPreviewResult> {
  // 1. Load the promoted template family
  const familyRaw = await repos.promotedTemplateFamilies.get(templateFamilyId);
  if (!familyRaw) {
    return { success: false, error: 'Promoted template family not found.' };
  }

  const family = familyRaw as unknown as PromotedTemplateFamily;

  // 2. Must be active
  if (family.status !== 'active') {
    return { success: false, error: `Template family must be active to render. Current status: ${family.status}.` };
  }

  // 3. Load source brand design system
  const systemRaw = await repos.brandDesignSystems.get(family.brandDesignSystemId);
  if (!systemRaw) {
    return { success: false, error: 'Source brand design system not found.' };
  }

  const system = systemRaw as unknown as BrandDesignSystem;

  // 4. Source brand system must be approved
  const systemStatus = String(system.status || '').toLowerCase();
  const systemReviewStatus = String(system.reviewStatus || '').toLowerCase();
  if (systemStatus !== 'approved' && systemReviewStatus !== 'approved') {
    return { success: false, error: 'Source brand design system must be approved before rendering.' };
  }

  // 5. Read canvas blueprint
  const blueprint = family.canvasBlueprintJson;
  const baseFormat = String(blueprint.baseFormat || 'instagram_square');
  const baseWidth = Number(blueprint.width || 1080);
  const baseHeight = Number(blueprint.height || 1080);
  const blueprintLayers = (blueprint.layers || []) as Array<Record<string, unknown>>;
  const blueprintSafeZones = (blueprint.safeZones || []) as Array<Record<string, unknown>>;

  if (blueprintLayers.length === 0) {
    return { success: false, error: 'Canvas blueprint has no layers to render.' };
  }

  // 6. Resolve format dimensions
  const { width, height } = getFormatDimensions(input.formatTarget, baseFormat, baseWidth, baseHeight);

  // 7. Apply variant if format matches a variant
  let variantLayers = blueprintLayers;
  let variantSafeZones = blueprintSafeZones;
  let appliedVariantName: string | undefined;

  const rules = family.rulesJson as Record<string, unknown>;
  const variants = (rules.variants || []) as Array<Record<string, unknown>>;

  const matchingVariant = variants.find((v) => {
    const vt = String(v.formatTarget || '').toLowerCase().replace(/\s+/g, '_');
    const ft = input.formatTarget.toLowerCase().replace(/\s+/g, '_');
    return vt === ft;
  });

  if (matchingVariant) {
    const variantBlueprint = matchingVariant.canvasBlueprint as Record<string, unknown> | undefined;
    if (variantBlueprint && variantBlueprint.layers) {
      variantLayers = variantBlueprint.layers as Array<Record<string, unknown>>;
      variantSafeZones = (variantBlueprint.safeZones || []) as Array<Record<string, unknown>>;
      appliedVariantName = String(matchingVariant.name || matchingVariant.id || '');
    }
  }

  // 8. Extract design system tokens
  const systemPayload = system.payloadJson || {};
  const designTokens = (systemPayload.designTokens || systemPayload.tokens || {}) as Record<string, unknown>;
  const typographySystem = (systemPayload.typographySystem || systemPayload.typography || {}) as Record<string, unknown>;
  const colorSystem = (systemPayload.colorSystem || systemPayload.color || {}) as Record<string, unknown>;

  const allTokens: Record<string, unknown> = {
    ...designTokens,
    typography: typographySystem,
    color: colorSystem,
  };

  // 9. Build safe zones
  const safeZones = variantSafeZones.map((sz) => ({
    name: String(sz.name || ''),
    top: Number(sz.top || 0),
    bottom: Number(sz.bottom || 0),
    left: Number(sz.left || 0),
    right: Number(sz.right || 0),
  }));

  // 10. Render layers
  const warnings: string[] = [];
  const renderedLayers: CanvasDocumentLayer[] = [];
  const tokenBindings: Record<string, unknown> = {};

  for (const layer of variantLayers) {
    const layerType = String(layer.type || '').toLowerCase();
    const layerId = String(layer.id || `layer_${renderedLayers.length}`);
    const role = String(layer.role || layerType);
    const required = Boolean(layer.required || false);
    const tokenBindingsRaw = (layer.tokenBindings || {}) as Record<string, string>;
    const constraints = (layer.constraints || {}) as Record<string, unknown>;
    const responsiveBehavior = String(layer.responsiveBehavior || 'scale') as 'scale' | 'reflow' | 'hide' | 'fixed';
    const zIndex = Number(layer.zIndex || 0);
    const positionRule = String(layer.positionRule || 'top_left');

    // Check unsupported layer types
    if (!SUPPORTED_LAYER_TYPES.has(layerType)) {
      warnings.push(`Unsupported layer type "${layerType}" for layer "${layerId}". Skipped.`);
      continue;
    }

    // Resolve token bindings
    const resolvedStyles: Record<string, unknown> = {};
    for (const [key, binding] of Object.entries(tokenBindingsRaw)) {
      const resolved = resolveToken(binding, allTokens, layerType);
      tokenBindings[`${layerId}.${key}`] = { binding, resolved };
      if (key === 'font' || key === 'typography') {
        resolvedStyles.fontFamily = resolved.fontFamily || 'Inter';
        resolvedStyles.fontWeight = resolved.fontWeight || 400;
        resolvedStyles.fontSize = resolved.fontSize || 16;
        resolvedStyles.lineHeight = resolved.lineHeight || 1.5;
      }
      if (key === 'color' || key === 'textColor') {
        const hex = tokenColorToHex(resolved);
        resolvedStyles.color = hex || '#2a1810';
      }
      if (key === 'backgroundColor' || key === 'bg') {
        const hex = tokenColorToHex(resolved);
        resolvedStyles.backgroundColor = hex || 'transparent';
      }
    }

    // Apply render mode overrides
    if (input.renderMode === 'wireframe') {
      resolvedStyles.border = '2px dashed #c45d3a';
      resolvedStyles.backgroundColor = 'transparent';
      if (layerType === 'text') {
        resolvedStyles.color = '#2a1810';
      }
    }

    // Layer-type specific styling
    if (layerType === 'cta') {
      resolvedStyles.backgroundColor = resolvedStyles.backgroundColor || '#2a1810';
      resolvedStyles.color = resolvedStyles.color || '#ffffff';
      resolvedStyles.borderRadius = '8px';
      resolvedStyles.display = 'flex';
      resolvedStyles.alignItems = 'center';
      resolvedStyles.justifyContent = 'center';
      resolvedStyles.fontWeight = 600;
      resolvedStyles.cursor = 'pointer';
    }

    if (layerType === 'logo') {
      resolvedStyles.display = 'flex';
      resolvedStyles.alignItems = 'center';
      resolvedStyles.justifyContent = 'center';
      resolvedStyles.backgroundColor = 'transparent';
      resolvedStyles.border = input.renderMode === 'wireframe' ? '2px dashed #c45d3a' : '1px solid #eceae6';
    }

    if (layerType === 'image') {
      resolvedStyles.backgroundColor = '#eceae6';
      resolvedStyles.display = 'flex';
      resolvedStyles.alignItems = 'center';
      resolvedStyles.justifyContent = 'center';
      resolvedStyles.overflow = 'hidden';
    }

    if (layerType === 'shape') {
      resolvedStyles.borderRadius = '4px';
    }

    if (layerType === 'group') {
      resolvedStyles.border = input.renderMode === 'wireframe' ? '2px dashed #7a7068' : '1px solid #eceae6';
    }

    // Determine default dimensions
    const maxChars = Number(constraints.maxCharacters || 100);
    const fontSize = Number(resolvedStyles.fontSize || 16);
    const maxLines = Number(constraints.maxLines || 3);
    const estimatedLineWidth = fontSize * 0.6 * maxChars;
    const defaultLayerWidth = Math.min(estimatedLineWidth / maxLines, width * 0.8);
    const defaultLayerHeight = layerType === 'text' ? fontSize * maxLines * 1.5 : layerType === 'cta' ? 48 : layerType === 'logo' ? 48 : 120;

    const layerWidth = Number(constraints.maxWidth || defaultLayerWidth);
    const layerHeight = Number(constraints.maxHeight || defaultLayerHeight);

    // Resolve position
    const position = resolvePosition(positionRule, width, height, layerWidth, layerHeight, safeZones);

    // Sample content
    const sampleContent = input.sampleContent || {};
    const contentBinding: Record<string, unknown> = {
      role,
      type: layerType,
    };

    if (layerType === 'text') {
      const headline = String(sampleContent.headline || sampleContent.title || 'Sample Headline Text');
      const subline = String(sampleContent.subline || sampleContent.body || 'Sample body text for this layer.');
      const cta = String(sampleContent.cta || 'Call to Action');
      if (role === 'headline' || role === 'title') {
        contentBinding.text = headline.substring(0, maxChars);
      } else if (role === 'subheadline' || role === 'body') {
        contentBinding.text = subline.substring(0, maxChars);
      } else if (role === 'cta') {
        contentBinding.text = cta.substring(0, maxChars);
      } else {
        contentBinding.text = 'Sample text';
      }
      contentBinding.maxCharacters = maxChars;
      contentBinding.maxLines = maxLines;
    }

    if (layerType === 'cta') {
      contentBinding.text = String(sampleContent.cta || 'Click Here');
      contentBinding.action = 'placeholder';
    }

    if (layerType === 'image') {
      contentBinding.placeholder = true;
      contentBinding.role = role === 'hero' ? 'hero' : 'supporting';
    }

    if (layerType === 'logo') {
      contentBinding.placeholder = true;
      contentBinding.brand = 'Logo Placeholder';
    }

    if (layerType === 'shape') {
      contentBinding.shapeType = 'rectangle';
    }

    if (layerType === 'group') {
      contentBinding.children = (layer as Record<string, unknown>).children || [];
    }

    // Build layer
    renderedLayers.push({
      id: layerId,
      type: layerType as 'text' | 'image' | 'logo' | 'shape' | 'cta' | 'group',
      role,
      required,
      x: position.x,
      y: position.y,
      width: position.width,
      height: position.height,
      rotation: 0,
      zIndex,
      styles: resolvedStyles,
      contentBinding,
      constraints,
      responsiveBehavior,
      sourceBlueprintLayerId: layerId,
    });
  }

  // Sort by zIndex
  renderedLayers.sort((a, b) => a.zIndex - b.zIndex);

  // 11. Background from design system
  const backgroundColor = tokenColorToHex(resolveToken('color.background', allTokens, 'shape'));
  const background: Record<string, unknown> = {
    color: backgroundColor || '#faf9f7',
    type: 'solid',
  };

  // 12. Build canvas document
  const canvasDocument: CanvasDocument = {
    id: `render_${templateFamilyId}_${input.formatTarget}_${Date.now()}`,
    width,
    height,
    background,
    safeZones,
    layers: renderedLayers,
    tokenBindings,
    metadata: {
      renderMode: input.renderMode,
      formatTarget: input.formatTarget,
      appliedVariant: appliedVariantName || null,
      sourceFamily: family.displayName,
      sourceFamilyKey: family.familyKey,
      layerCount: renderedLayers.length,
      warnings: warnings.length,
    },
  };

  // 13. Quality gate checks
  const qualityGateResults: QualityGateResult[] = [];

  // Check: required layers present
  const requiredLayers = variantLayers.filter((l) => Boolean(l.required));
  for (const req of requiredLayers) {
    const found = renderedLayers.find((l) => l.sourceBlueprintLayerId === req.id);
    qualityGateResults.push({
      rule: `Required layer "${req.id}" present`,
      passed: !!found,
      severity: 'must',
      message: found ? `Layer "${req.id}" is present.` : `Layer "${req.id}" is missing.`,
      autoEnforceable: true,
      layerId: String(req.id),
    });
  }

  // Check: no layer outside canvas bounds
  for (const layer of renderedLayers) {
    const outOfBounds = layer.x < 0 || layer.y < 0 || layer.x + layer.width > width || layer.y + layer.height > height;
    qualityGateResults.push({
      rule: `Layer "${layer.id}" within canvas bounds`,
      passed: !outOfBounds,
      severity: 'must',
      message: outOfBounds ? `Layer "${layer.id}" extends outside canvas (${width}x${height}).` : `Layer "${layer.id}" is within bounds.`,
      autoEnforceable: true,
      layerId: layer.id,
    });
  }

  // Check: CTA exists when required
  const ctaRules = Array.isArray(rules.ctaRules) ? rules.ctaRules : [];
  const ctaRequired = ctaRules.length > 0;
  const ctaLayer = renderedLayers.find((l) => l.type === 'cta');
  if (ctaRequired) {
    qualityGateResults.push({
      rule: 'CTA layer exists when CTA rules are defined',
      passed: !!ctaLayer,
      severity: 'must',
      message: ctaLayer ? 'CTA layer is present.' : 'CTA rules exist but no CTA layer found.',
      autoEnforceable: true,
    });
  }

  // Check: logo exists when required
  const logoRequired = (rules.requiredElements || []) as string[];
  const needsLogo = logoRequired.some((e) => String(e).toLowerCase().includes('logo'));
  const logoLayer = renderedLayers.find((l) => l.type === 'logo');
  if (needsLogo) {
    qualityGateResults.push({
      rule: 'Logo layer exists when required',
      passed: !!logoLayer,
      severity: 'must',
      message: logoLayer ? 'Logo layer is present.' : 'Logo is required but no logo layer found.',
      autoEnforceable: true,
    });
  }

  // Check: text max character warnings
  for (const layer of renderedLayers.filter((l) => l.type === 'text')) {
    const maxChars = Number(layer.constraints?.maxCharacters || 100);
    const text = String(layer.contentBinding?.text || '');
    if (text.length > maxChars) {
      qualityGateResults.push({
        rule: `Text layer "${layer.id}" within max characters (${maxChars})`,
        passed: false,
        severity: 'should',
        message: `Text layer "${layer.id}" exceeds max characters (${text.length} > ${maxChars}).`,
        autoEnforceable: false,
        layerId: layer.id,
      });
    } else {
      qualityGateResults.push({
        rule: `Text layer "${layer.id}" within max characters (${maxChars})`,
        passed: true,
        severity: 'should',
        message: `Text layer "${layer.id}" is within character limit (${text.length}/${maxChars}).`,
        autoEnforceable: true,
        layerId: layer.id,
      });
    }
  }

  // Check: contrast where foreground/background tokens are available
  const bgColor = resolveToken('color.background', allTokens, 'shape');
  const bgRgb = { r: Number(bgColor.r || 250), g: Number(bgColor.g || 249), b: Number(bgColor.b || 247) };
  for (const layer of renderedLayers.filter((l) => l.type === 'text')) {
    const textColorToken = resolveToken('color.textPrimary', allTokens, 'text');
    const textRgb = { r: Number(textColorToken.r || 42), g: Number(textColorToken.g || 24), b: Number(textColorToken.b || 16) };
    const ratio = contrastRatio(textRgb, bgRgb);
    const passed = ratio >= 4.5;
    qualityGateResults.push({
      rule: `Text layer "${layer.id}" contrast ratio (WCAG AA)`,
      passed,
      severity: 'must',
      message: passed ? `Contrast ratio ${ratio.toFixed(2)}:1 meets WCAG AA.` : `Contrast ratio ${ratio.toFixed(2)}:1 fails WCAG AA (needs 4.5:1).`,
      autoEnforceable: true,
      layerId: layer.id,
    });
  }

  // Check: safe zone violations
  for (const layer of renderedLayers) {
    const safeTop = safeZones.find((z) => z.name === 'top')?.bottom ?? 0;
    const safeBottom = safeZones.find((z) => z.name === 'bottom')?.top ?? height;
    const safeLeft = safeZones.find((z) => z.name === 'left')?.right ?? 0;
    const safeRight = safeZones.find((z) => z.name === 'right')?.left ?? width;

    const violatesSafeZone = layer.x < safeLeft || layer.y < safeTop || layer.x + layer.width > safeRight || layer.y + layer.height > safeBottom;
    if (violatesSafeZone) {
      qualityGateResults.push({
        rule: `Layer "${layer.id}" respects safe zones`,
        passed: false,
        severity: 'should',
        message: `Layer "${layer.id}" extends into a safe zone.`,
        autoEnforceable: false,
        layerId: layer.id,
      });
    }
  }

  // 14. Build output
  const output: RenderPreviewOutput = {
    templateFamilyId: family.id,
    formatTarget: input.formatTarget,
    renderMode: input.renderMode,
    canvasDocument,
    warnings,
    qualityGateResults,
    provenance: {
      rendererVersion: RENDERER_VERSION,
      renderedAt: new Date().toISOString(),
      sourceFamilyId: family.id,
      sourceBrandDesignSystemId: family.brandDesignSystemId,
      sourceDraftId: family.templateFamilyDraftId,
      appliedVariant: appliedVariantName,
    },
  };

  return { success: true, output };
}

// ── Synchronous helpers for route ───────────────────────────

export function validateRenderPreviewInput(body: unknown): { valid: true; data: RenderPreviewInput } | { valid: false; error: string } {
  const result = renderPreviewInputSchema.safeParse(body);
  if (!result.success) {
    return { valid: false, error: result.error.issues.map((i: ZodIssue) => `${i.path.join('.')}: ${i.message}`).join('; ') };
  }
  return { valid: true, data: result.data };
}