import { z } from 'zod';
import {
  CHECKER_VERSION,
  canvasQaInputSchema,
  canvasQaOutputSchema,
  violationSchema,
  recommendationSchema,
  autoFixSuggestionSchema,
  type CanvasQaInput,
  type CanvasQaOutput,
  type Violation,
  type CheckResult,
  type Recommendation,
  type AutoFixSuggestion,
} from './canvasRuleCheckerSchemas.js';

// ═══════════════════════════════════════════════════════════════
// Canvas Rule Checker v0.8
// Evaluates rendered canvas documents against approved BDS,
// template family rules, quality gates, and surface constraints.
// ═══════════════════════════════════════════════════════════════

// ── Interfaces ────────────────────────────────────────────────

interface BrandDesignSystem {
  id: string;
  organizationId: string;
  brandId: string;
  payloadJson?: Record<string, unknown>;
  status: string;
  reviewStatus?: string;
}

interface PromotedTemplateFamily {
  id: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  status: string;
  canvasBlueprintJson: Record<string, unknown>;
  rulesJson: Record<string, unknown>;
  provenanceJson: Record<string, unknown>;
  familyKey: string;
  displayName: string;
  surface: string;
  intent: string;
  formatTargets: string[];
}

interface CanvasDocument {
  id: string;
  width: number;
  height: number;
  background?: Record<string, unknown>;
  safeZones?: Array<{ name: string; top: number; bottom: number; left: number; right: number }>;
  layers: Array<{
    id: string;
    type: string;
    role: string;
    required: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    zIndex: number;
    styles?: Record<string, unknown>;
    contentBinding?: Record<string, unknown>;
    constraints?: Record<string, unknown>;
    responsiveBehavior?: string;
    sourceBlueprintLayerId?: string;
  }>;
  tokenBindings?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

interface QaRepos {
  brandDesignSystems: {
    get: (id: string) => Promise<Record<string, unknown> | null>;
  };
  promotedTemplateFamilies: {
    get: (id: string) => Promise<Record<string, unknown> | null>;
  };
  canvasQaRuns: {
    create: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
  };
}

interface QaResult {
  success: boolean;
  output?: CanvasQaOutput;
  error?: string;
}

// ── Color helpers ───────────────────────────────────────────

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

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return null;
  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  };
}

function parseColor(val: unknown): { r: number; g: number; b: number } | null {
  if (typeof val === 'string') {
    const rgb = hexToRgb(val);
    if (rgb) return rgb;
  }
  if (typeof val === 'object' && val !== null) {
    const o = val as Record<string, unknown>;
    if (typeof o.r === 'number' && typeof o.g === 'number' && typeof o.b === 'number') {
      return { r: o.r, g: o.g, b: o.b };
    }
    if (typeof o.hex === 'string') return hexToRgb(o.hex);
    if (typeof o.color === 'string') return hexToRgb(o.color);
  }
  return null;
}

// ── Check helpers ───────────────────────────────────────────

function makeId(): string {
  return `chk_${Math.random().toString(36).substring(2, 10)}_${Date.now()}`;
}

function makeViolation(
  severity: Violation['severity'],
  category: Violation['category'],
  ruleSource: Violation['ruleSource'],
  message: string,
  whyItMatters: string,
  suggestedFix: string,
  layerId?: string,
  autoFixable = false
): Violation {
  return {
    id: makeId(),
    severity,
    category,
    layerId,
    ruleSource,
    message,
    whyItMatters,
    suggestedFix,
    autoFixable,
  };
}

function makeRecommendation(
  category: string,
  priority: Recommendation['priority'],
  message: string,
  action: string,
  estimatedEffort?: Recommendation['estimatedEffort']
): Recommendation {
  return { id: makeId(), category, priority, message, action, estimatedEffort };
}

function makeAutoFix(
  category: string,
  description: string,
  appliesTo: string,
  reason: string,
  targetLayerId?: string
): AutoFixSuggestion {
  return { id: makeId(), targetLayerId, description, category, appliesTo, reason };
}

// ── Main check function ─────────────────────────────────────

export async function checkCanvasDocument(
  input: CanvasQaInput,
  repos: QaRepos,
  userId?: string
): Promise<QaResult> {
  // 1. Validate input
  const parsed = canvasQaInputSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
  }

  const { brandDesignSystemId, templateFamilyId, surface, formatTarget, canvasDocument, checkMode } = parsed.data;
  const strict = checkMode === 'strict';

  // 2. Load approved BDS
  const systemRaw = await repos.brandDesignSystems.get(brandDesignSystemId);
  if (!systemRaw) {
    return { success: false, error: 'Brand design system not found.' };
  }
  const system = systemRaw as unknown as BrandDesignSystem;
  const systemStatus = String(system.status || '').toLowerCase();
  const systemReviewStatus = String(system.reviewStatus || '').toLowerCase();
  if (systemStatus !== 'approved' && systemReviewStatus !== 'approved') {
    return { success: false, error: 'Brand design system must be approved before QA checking.' };
  }

  // 3. Load template family if provided
  let family: PromotedTemplateFamily | null = null;
  if (templateFamilyId) {
    const familyRaw = await repos.promotedTemplateFamilies.get(templateFamilyId);
    if (familyRaw) {
      family = familyRaw as unknown as PromotedTemplateFamily;
      if (family.status !== 'active') {
        return { success: false, error: `Template family must be active. Current status: ${family.status}.` };
      }
    }
  }

  // 4. Extract canvas document
  const doc = canvasDocument as unknown as CanvasDocument;
  const layers = doc.layers || [];
  const safeZones = doc.safeZones || [];
  const docWidth = Number(doc.width || 0);
  const docHeight = Number(doc.height || 0);

  // 5. Extract BDS payload rules
  const payload = system.payloadJson || {};
  const surfaceRules = (payload.surfaceRules || {}) as Record<string, unknown>;
  const ctaSystem = (payload.ctaSystem || {}) as Record<string, unknown>;
  const qualityGates = (payload.qualityGates || {}) as Record<string, unknown>;
  const typographySystem = (payload.typographySystem || payload.typography || {}) as Record<string, unknown>;
  const colorSystem = (payload.colorSystem || payload.color || {}) as Record<string, unknown>;
  const compositionRules = (payload.compositionRules || {}) as Record<string, unknown>;
  const brandSummary = (payload.brandSummary || {}) as Record<string, unknown>;

  // 6. Extract template family rules
  const familyRules = family?.rulesJson || {};
  const familyQualityGates = (familyRules.qualityGates || []) as Array<Record<string, unknown>>;
  const familyRequiredElements = (familyRules.requiredElements || []) as string[];
  const familyLayoutRules = (familyRules.layoutRules || []) as string[];
  const familyCtaRules = (familyRules.ctaRules || []) as string[];
  const familyTypographyRules = (familyRules.typographyRules || []) as string[];
  const familyColorRules = (familyRules.colorRules || []) as string[];
  const familyAccessibilityRules = (familyRules.accessibilityRules || []) as string[];

  // 7. Run all checks
  const violations: Violation[] = [];
  const recommendations: Recommendation[] = [];
  const autoFixSuggestions: AutoFixSuggestion[] = [];
  const checks: CheckResult[] = [];

  // ── Brand System Checks ───────────────────────────────────
  const brandViolations: Violation[] = [];

  // Check: approved BDS exists (already done above)
  // Check: forbidden reference direction flags
  const forbiddenSchools = (brandSummary.forbiddenReferenceSchools || []) as string[];
  if (forbiddenSchools.length > 0) {
    brandViolations.push(makeViolation(
      'warning', 'brand', 'brand_design_system',
      `Forbidden reference schools defined: ${forbiddenSchools.join(', ')}`,
      'Using forbidden reference directions may dilute brand consistency.',
      'Review and remove forbidden reference schools if no longer applicable.',
      undefined, false
    ));
  }

  // Check: logo behavior matches rules
  const logoLayers = layers.filter((l) => l.type === 'logo');
  const logoRule = (compositionRules.logoPosition || '') as string;
  if (logoRule && logoLayers.length === 0) {
    brandViolations.push(makeViolation(
      strict ? 'error' : 'warning', 'logo', 'brand_design_system',
      'Logo is required by brand composition rules but no logo layer found.',
      'Brand recognition relies on consistent logo placement.',
      'Add a logo layer to the canvas blueprint.',
      undefined, false
    ));
  }

  // Check: typography roles use approved token bindings
  const textLayers = layers.filter((l) => l.type === 'text');
  const approvedFonts = (typographySystem.fonts || typographySystem.approvedFonts || []) as string[];
  if (approvedFonts.length > 0) {
    for (const layer of textLayers) {
      const fontFamily = String(layer.styles?.fontFamily || '');
      if (fontFamily && !approvedFonts.some((f) => String(f).toLowerCase() === fontFamily.toLowerCase())) {
        brandViolations.push(makeViolation(
          'warning', 'typography', 'brand_design_system',
          `Layer "${layer.id}" uses font "${fontFamily}" not in approved font list.`,
          'Unapproved fonts may break brand typography consistency.',
          `Switch to an approved font: ${approvedFonts.slice(0, 3).join(', ')}.`,
          layer.id, true
        ));
        autoFixSuggestions.push(makeAutoFix('typography', `Switch font to ${approvedFonts[0]}`, layer.id, 'Font not in approved list', layer.id));
      }
    }
  }

  // Check: color usage follows token rules
  const approvedColors = (colorSystem.tokens || colorSystem.approvedColors || []) as string[];
  if (approvedColors.length > 0) {
    for (const layer of layers) {
      const color = String(layer.styles?.color || layer.styles?.backgroundColor || '');
      if (color && !approvedColors.some((c) => String(c).toLowerCase() === color.toLowerCase())) {
        // Only warn for non-essential layers in advisory mode
        if (layer.type === 'cta' || layer.type === 'text') {
          brandViolations.push(makeViolation(
            'warning', 'color', 'brand_design_system',
            `Layer "${layer.id}" uses color "${color}" not in approved palette.`,
            'Off-brand colors weaken visual identity recognition.',
            `Use an approved color token.`,
            layer.id, true
          ));
        }
      }
    }
  }

  // Check: CTA behavior matches approved CTA system
  const ctaLayers = layers.filter((l) => l.type === 'cta');
  const ctaIntents = (ctaSystem.intents || []) as Array<Record<string, unknown>>;
  if (ctaIntents.length > 0 && ctaLayers.length === 0) {
    brandViolations.push(makeViolation(
      strict ? 'error' : 'warning', 'cta', 'brand_design_system',
      'CTA system requires at least one CTA intent, but no CTA layer found.',
      'CTA layers drive user action and conversion.',
      'Add a CTA layer with approved intent.',
      undefined, false
    ));
  }

  // Check: CTA copy matches approved intents
  for (const ctaLayer of ctaLayers) {
    const ctaText = String(ctaLayer.contentBinding?.text || '').toLowerCase();
    const approvedLabels = ctaIntents.map((i) => String(i.label || '').toLowerCase()).filter(Boolean);
    if (approvedLabels.length > 0 && ctaText && !approvedLabels.some((l) => ctaText.includes(l))) {
      brandViolations.push(makeViolation(
        'warning', 'cta', 'brand_design_system',
        `CTA text "${ctaText}" does not match approved CTA labels.`,
        'CTA copy should align with approved messaging to maintain brand voice.',
        `Use approved CTA label: ${approvedLabels.slice(0, 3).join(', ')}.`,
        ctaLayer.id, true
      ));
    }
  }

  checks.push({
    category: 'Brand',
    passed: brandViolations.filter((v) => v.severity === 'error' || v.severity === 'critical').length === 0,
    score: Math.max(0, 1 - brandViolations.length * 0.05),
    violations: brandViolations,
  });
  violations.push(...brandViolations);

  // ── Surface Checks ────────────────────────────────────────
  const surfaceViolations: Violation[] = [];

  // Required elements for surface
  const surfaceRequired = (surfaceRules.requiredElements || {}) as Record<string, string[]>;
  const requiredForSurface = surfaceRequired[surface] || [];
  for (const req of requiredForSurface) {
    const found = layers.find((l) => l.role === req || l.type === req);
    if (!found) {
      surfaceViolations.push(makeViolation(
        'error', 'surface', 'surface_rule',
        `Required element "${req}" for surface "${surface}" is missing.`,
        `Surface ${surface} has specific requirements that must be met for compliance.`,
        `Add a ${req} layer to the canvas.`,
        undefined, false
      ));
    }
  }

  // Small-format surfaces not overloaded
  const smallFormats = ['google_ads_display', 'google_ads_search', 'email_header'];
  const isSmallFormat = smallFormats.includes(formatTarget.toLowerCase());
  if (isSmallFormat && layers.length > 6) {
    surfaceViolations.push(makeViolation(
      'warning', 'surface', 'surface_rule',
      `Small format "${formatTarget}" has ${layers.length} layers — may be overloaded.`,
      'Small formats need clarity. Too many layers reduce readability.',
      'Reduce to 4-6 essential layers max.',
      undefined, false
    ));
    recommendations.push(makeRecommendation('surface', 'medium', 'Small format overloaded', 'Consolidate layers into 4-6 essential ones.', 'medium'));
  }

  // Social/editorial surfaces respect safe zones
  const socialSurfaces = ['instagram_square', 'instagram_story', 'facebook_feed', 'facebook_story', 'twitter_post', 'linkedin_post'];
  if (socialSurfaces.includes(surface.toLowerCase())) {
    for (const layer of layers) {
      const safeTop = safeZones.find((z) => z.name === 'top')?.bottom ?? 0;
      const safeBottom = safeZones.find((z) => z.name === 'bottom')?.top ?? docHeight;
      const safeLeft = safeZones.find((z) => z.name === 'left')?.right ?? 0;
      const safeRight = safeZones.find((z) => z.name === 'right')?.left ?? docWidth;
      if (layer.y < safeTop || layer.y + layer.height > safeBottom || layer.x < safeLeft || layer.x + layer.width > safeRight) {
        surfaceViolations.push(makeViolation(
          'warning', 'surface', 'surface_rule',
          `Layer "${layer.id}" extends into safe zone on social surface.`,
          'Social platforms overlay UI elements in safe zones.',
          `Reposition layer inside safe zone margins.`,
          layer.id, true
        ));
        autoFixSuggestions.push(makeAutoFix('surface', 'Move layer inside safe zone', layer.id, 'Safe zone violation on social surface', layer.id));
      }
    }
  }

  // Google ads: visible brand + CTA + short message
  if (formatTarget.toLowerCase().includes('google_ads')) {
    const hasText = layers.some((l) => l.type === 'text');
    const hasCta = layers.some((l) => l.type === 'cta');
    const hasLogo = layers.some((l) => l.type === 'logo');
    if (!hasText) {
      surfaceViolations.push(makeViolation(
        'error', 'content', 'surface_rule',
        'Google Ads format requires a visible message (text layer).',
        'Google Ads policy requires clear ad messaging.',
        'Add a text layer with concise message.',
        undefined, false
      ));
    }
    if (!hasCta) {
      surfaceViolations.push(makeViolation(
        'error', 'cta', 'surface_rule',
        'Google Ads format requires a visible CTA.',
        'Google Ads policy requires clear call-to-action.',
        'Add a CTA layer.',
        undefined, false
      ));
    }
    if (!hasLogo) {
      surfaceViolations.push(makeViolation(
        'warning', 'logo', 'surface_rule',
        'Google Ads format should show brand logo.',
        'Brand visibility improves ad trust and recall.',
        'Add a logo layer.',
        undefined, false
      ));
    }
  }

  checks.push({
    category: 'Surface',
    passed: surfaceViolations.filter((v) => v.severity === 'error' || v.severity === 'critical').length === 0,
    score: Math.max(0, 1 - surfaceViolations.length * 0.08),
    violations: surfaceViolations,
  });
  violations.push(...surfaceViolations);

  // ── Layout Checks ───────────────────────────────────────────
  const layoutViolations: Violation[] = [];

  // No required layer outside canvas
  for (const layer of layers) {
    if (layer.required && (layer.x < 0 || layer.y < 0 || layer.x + layer.width > docWidth || layer.y + layer.height > docHeight)) {
      layoutViolations.push(makeViolation(
        'error', 'layout', 'template_family',
        `Required layer "${layer.id}" extends outside canvas bounds (${docWidth}x${docHeight}).`,
        'Required layers must be fully visible within the canvas.',
        'Resize or reposition layer to fit within canvas.',
        layer.id, true
      ));
      autoFixSuggestions.push(makeAutoFix('layout', 'Resize layer to fit canvas', layer.id, 'Required layer out of bounds', layer.id));
    }
  }

  // Safe zones respected
  for (const layer of layers) {
    const safeTop = safeZones.find((z) => z.name === 'top')?.bottom ?? 0;
    const safeBottom = safeZones.find((z) => z.name === 'bottom')?.top ?? docHeight;
    const safeLeft = safeZones.find((z) => z.name === 'left')?.right ?? 0;
    const safeRight = safeZones.find((z) => z.name === 'right')?.left ?? docWidth;
    if (layer.x < safeLeft || layer.y < safeTop || layer.x + layer.width > safeRight || layer.y + layer.height > safeBottom) {
      layoutViolations.push(makeViolation(
        'warning', 'layout', 'template_family',
        `Layer "${layer.id}" extends into safe zone.`,
        'Safe zones protect content from platform overlays and cropping.',
        'Reposition layer to respect safe zone margins.',
        layer.id, true
      ));
    }
  }

  // z-index order logical
  const zIndices = layers.map((l) => l.zIndex || 0);
  const hasDuplicateZ = zIndices.some((z, i) => zIndices.indexOf(z) !== i);
  if (hasDuplicateZ) {
    layoutViolations.push(makeViolation(
      'info', 'layout', 'template_family',
      'Multiple layers share the same z-index value.',
      'Duplicate z-index may cause unpredictable rendering order.',
      'Assign unique z-index values to each layer.',
      undefined, true
    ));
  }

  // Image/text collision warnings
  const imageLayers = layers.filter((l) => l.type === 'image');
  const textLayers = layers.filter((l) => l.type === 'text');
  for (const textLayer of textLayers) {
    for (const imgLayer of imageLayers) {
      const overlap = !(
        textLayer.x + textLayer.width < imgLayer.x ||
        imgLayer.x + imgLayer.width < textLayer.x ||
        textLayer.y + textLayer.height < imgLayer.y ||
        imgLayer.y + imgLayer.height < textLayer.y
      );
      if (overlap && textLayer.zIndex !== undefined && imgLayer.zIndex !== undefined && textLayer.zIndex < imgLayer.zIndex) {
        layoutViolations.push(makeViolation(
          'warning', 'layout', 'template_family',
          `Text layer "${textLayer.id}" may be hidden behind image layer "${imgLayer.id}".`,
          'Text behind images becomes unreadable.',
          'Raise text layer z-index or move it out of image area.',
          textLayer.id, true
        ));
      }
    }
  }

  // Layer density appropriate for format
  if (isSmallFormat && layers.length > 5) {
    layoutViolations.push(makeViolation(
      'warning', 'layout', 'template_family',
      `Small format has ${layers.length} layers — high density may reduce clarity.`,
      'Dense layouts on small formats reduce scannability.',
      'Consolidate or remove non-essential layers.',
      undefined, false
    ));
  }

  // Whitespace/density matches BDS surface rules
  const densityRule = (surfaceRules.density || '') as string;
  if (densityRule === 'sparse' && layers.length > 4) {
    layoutViolations.push(makeViolation(
      'warning', 'layout', 'brand_design_system',
      'Surface rules require sparse layout but canvas has many layers.',
      'Sparse layouts require intentional whitespace for breathing room.',
      'Remove non-essential layers or increase spacing.',
      undefined, false
    ));
  }

  checks.push({
    category: 'Layout',
    passed: layoutViolations.filter((v) => v.severity === 'error' || v.severity === 'critical').length === 0,
    score: Math.max(0, 1 - layoutViolations.length * 0.06),
    violations: layoutViolations,
  });
  violations.push(...layoutViolations);

  // ── Accessibility Checks ─────────────────────────────────
  const accessibilityViolations: Violation[] = [];

  // Contrast ratio
  const bgColor = parseColor(doc.background?.color) || { r: 250, g: 249, b: 247 };
  for (const layer of textLayers) {
    const textColor = parseColor(layer.styles?.color) || { r: 42, g: 24, b: 16 };
    const ratio = contrastRatio(textColor, bgColor);
    const passed = ratio >= 4.5;
    if (!passed) {
      accessibilityViolations.push(makeViolation(
        'error', 'accessibility', 'accessibility',
        `Text layer "${layer.id}" contrast ratio ${ratio.toFixed(2)}:1 fails WCAG AA (needs 4.5:1).`,
        'Low contrast text is unreadable for users with visual impairments.',
        'Increase text color contrast against background.',
        layer.id, true
      ));
      autoFixSuggestions.push(makeAutoFix('accessibility', 'Increase contrast ratio to 4.5:1', layer.id, 'WCAG AA contrast failure', layer.id));
    }
  }

  // Minimum text size
  for (const layer of textLayers) {
    const fontSize = Number(layer.styles?.fontSize || 16);
    if (fontSize < 12) {
      accessibilityViolations.push(makeViolation(
        'error', 'accessibility', 'accessibility',
        `Text layer "${layer.id}" font size ${fontSize}px is below minimum 12px.`,
        'Small text is difficult to read, especially on mobile.',
        'Increase font size to at least 12px.',
        layer.id, true
      ));
    }
  }

  // Legal/warning copy legibility
  const legalLayers = layers.filter((l) => l.role === 'legal' || l.role === 'disclaimer' || l.role === 'warning');
  for (const layer of legalLayers) {
    const fontSize = Number(layer.styles?.fontSize || 12);
    if (fontSize < 10) {
      accessibilityViolations.push(makeViolation(
        'error', 'accessibility', 'accessibility',
        `Legal layer "${layer.id}" font size ${fontSize}px is too small for legibility.`,
        'Legal copy must be clearly legible to meet compliance requirements.',
        'Increase legal copy font size to at least 10px.',
        layer.id, true
      ));
    }
  }

  // Reduced-motion fallback if motion layer exists
  const motionLayer = layers.find((l) => l.type === 'group' && l.role === 'motion');
  if (motionLayer) {
    accessibilityViolations.push(makeViolation(
      'info', 'accessibility', 'accessibility',
      'Motion layer detected — ensure reduced-motion fallback is available.',
        'Some users prefer reduced motion for accessibility.',
        'Provide a static version when prefers-reduced-motion is set.',
        motionLayer.id, false
      ));
    recommendations.push(makeRecommendation('accessibility', 'medium', 'Motion layer without reduced-motion fallback', 'Add static frame fallback for reduced-motion preference.', 'medium'));
  }

  // No essential information embedded only in image
  for (const imgLayer of imageLayers) {
    const hasTextOverlay = textLayers.some((t) => {
      const overlap = !(t.x + t.width < imgLayer.x || imgLayer.x + imgLayer.width < t.x || t.y + t.height < imgLayer.y || imgLayer.y + imgLayer.height < t.y);
      return overlap;
    });
    if (!hasTextOverlay && imgLayer.role === 'hero') {
      // Not a violation per se, just a recommendation
      recommendations.push(makeRecommendation('accessibility', 'low', 'Hero image without text overlay', 'Ensure critical info is not image-only for screen readers.', 'quick'));
    }
  }

  checks.push({
    category: 'Accessibility',
    passed: accessibilityViolations.filter((v) => v.severity === 'error' || v.severity === 'critical').length === 0,
    score: Math.max(0, 1 - accessibilityViolations.length * 0.08),
    violations: accessibilityViolations,
  });
  violations.push(...accessibilityViolations);

  // ── Content Checks ──────────────────────────────────────────
  const contentViolations: Violation[] = [];

  // Headline length
  const headlineLayer = layers.find((l) => l.role === 'headline' || l.role === 'title');
  if (headlineLayer) {
    const headlineText = String(headlineLayer.contentBinding?.text || '');
    const maxHeadlineLength = Number(headlineLayer.constraints?.maxCharacters || 80);
    if (headlineText.length > maxHeadlineLength) {
      contentViolations.push(makeViolation(
        'warning', 'content', 'content',
        `Headline "${headlineText.substring(0, 30)}..." exceeds max length (${headlineText.length} > ${maxHeadlineLength}).`,
        'Long headlines are truncated on many surfaces and reduce impact.',
        'Shorten headline to fit within character limit.',
        headlineLayer.id, true
      ));
      autoFixSuggestions.push(makeAutoFix('content', `Trim headline to ${maxHeadlineLength} characters`, headlineLayer.id, 'Headline too long', headlineLayer.id));
    }
  }

  // CTA required/optional
  if (familyRequiredElements.includes('cta') && ctaLayers.length === 0) {
    contentViolations.push(makeViolation(
      'error', 'cta', 'template_family',
      'CTA is required by template family but no CTA layer found.',
      'CTA drives conversion and is often required by campaign intent.',
      'Add a CTA layer to the canvas.',
      undefined, false
    ));
  }

  // Proof point presence if required
  if (familyRequiredElements.includes('proof_point')) {
    const hasProof = layers.some((l) => l.role === 'proof_point' || l.role === 'statistic');
    if (!hasProof) {
      contentViolations.push(makeViolation(
        'warning', 'content', 'template_family',
        'Proof point is required by template family but no proof point layer found.',
        'Proof points build credibility and trust.',
        'Add a proof point layer (statistic, testimonial, etc.).',
        undefined, false
      ));
    }
  }

  // Disclaimer presence if required
  if (familyRequiredElements.includes('disclaimer')) {
    const hasDisclaimer = layers.some((l) => l.role === 'disclaimer' || l.role === 'legal');
    if (!hasDisclaimer) {
      contentViolations.push(makeViolation(
        'error', 'content', 'template_family',
        'Disclaimer is required by template family but no disclaimer layer found.',
        'Legal disclaimers are mandatory for regulated industries.',
        'Add a disclaimer layer with required legal copy.',
        undefined, false
      ));
    }
  }

  // Banned words / forbidden claims
  const bannedWords = (brandSummary.bannedWords || brandSummary.forbiddenWords || []) as string[];
  if (bannedWords.length > 0) {
    for (const layer of textLayers) {
      const text = String(layer.contentBinding?.text || '').toLowerCase();
      for (const word of bannedWords) {
        if (text.includes(word.toLowerCase())) {
          contentViolations.push(makeViolation(
            'critical', 'content', 'brand_design_system',
            `Layer "${layer.id}" contains banned word: "${word}".`,
            'Banned words may violate brand guidelines or legal constraints.',
            `Remove or replace "${word}" with approved language.`,
            layer.id, true
          ));
          autoFixSuggestions.push(makeAutoFix('content', `Remove banned word "${word}"`, layer.id, 'Banned word detected', layer.id));
        }
      }
    }
  }

  checks.push({
    category: 'Content',
    passed: contentViolations.filter((v) => v.severity === 'error' || v.severity === 'critical').length === 0,
    score: Math.max(0, 1 - contentViolations.length * 0.07),
    violations: contentViolations,
  });
  violations.push(...contentViolations);

  // ── Template Family Quality Gates ───────────────────────────
  const gateViolations: Violation[] = [];
  for (const gate of familyQualityGates) {
    const gateRule = String(gate.rule || '');
    const gateCheck = String(gate.check || '');
    const gateSeverity = String(gate.severity || 'should') as 'must' | 'should' | 'may';
    const autoEnforceable = Boolean(gate.autoEnforceable || false);

    // Simple gate evaluations based on check string
    let gatePassed = true;
    let gateLayerId: string | undefined;
    let gateMessage = gateCheck;

    if (gateCheck.includes('logo') && logoLayers.length === 0) {
      gatePassed = false;
      gateMessage = 'Logo layer required by quality gate but not found';
    }
    if (gateCheck.includes('cta') && ctaLayers.length === 0) {
      gatePassed = false;
      gateMessage = 'CTA layer required by quality gate but not found';
    }
    if (gateCheck.includes('contrast') || gateCheck.includes('WCAG')) {
      const worstRatio = textLayers.reduce((worst, layer) => {
        const tc = parseColor(layer.styles?.color) || { r: 42, g: 24, b: 16 };
        const bc = parseColor(doc.background?.color) || { r: 250, g: 249, b: 247 };
        const r = contrastRatio(tc, bc);
        return Math.min(worst, r);
      }, 21);
      if (worstRatio < 4.5) {
        gatePassed = false;
        gateMessage = `Contrast ratio ${worstRatio.toFixed(2)}:1 fails WCAG AA`;
      }
    }
    if (gateCheck.includes('safe zone')) {
      for (const layer of layers) {
        const safeTop = safeZones.find((z) => z.name === 'top')?.bottom ?? 0;
        const safeBottom = safeZones.find((z) => z.name === 'bottom')?.top ?? docHeight;
        const safeLeft = safeZones.find((z) => z.name === 'left')?.right ?? 0;
        const safeRight = safeZones.find((z) => z.name === 'right')?.left ?? docWidth;
        if (layer.x < safeLeft || layer.y < safeTop || layer.x + layer.width > safeRight || layer.y + layer.height > safeBottom) {
          gatePassed = false;
          gateLayerId = layer.id;
          gateMessage = `Layer "${layer.id}" violates safe zone`;
          break;
        }
      }
    }
    if (gateCheck.includes('max characters') || gateCheck.includes('character limit')) {
      for (const layer of textLayers) {
        const maxChars = Number(layer.constraints?.maxCharacters || 100);
        const text = String(layer.contentBinding?.text || '');
        if (text.length > maxChars) {
          gatePassed = false;
          gateLayerId = layer.id;
          gateMessage = `Text layer "${layer.id}" exceeds ${maxChars} characters`;
          break;
        }
      }
    }

    if (!gatePassed && gateSeverity === 'must') {
      gateViolations.push(makeViolation(
        'error', 'brand', 'template_family',
        gateMessage,
        `Quality gate "${gateRule}" is mandatory and must pass.`,
        `Review and fix: ${gateCheck}`,
        gateLayerId, autoEnforceable
      ));
    } else if (!gatePassed && gateSeverity === 'should') {
      gateViolations.push(makeViolation(
        'warning', 'brand', 'template_family',
        gateMessage,
        `Quality gate "${gateRule}" is recommended but not enforced.`,
        `Review: ${gateCheck}`,
        gateLayerId, autoEnforceable
      ));
    }
  }

  if (gateViolations.length > 0) {
    checks.push({
      category: 'Quality Gates',
      passed: gateViolations.filter((v) => v.severity === 'error' || v.severity === 'critical').length === 0,
      score: Math.max(0, 1 - gateViolations.length * 0.05),
      violations: gateViolations,
    });
    violations.push(...gateViolations);
  }

  // ── Score calculation ─────────────────────────────────────
  const errorCount = violations.filter((v) => v.severity === 'error' || v.severity === 'critical').length;
  const warningCount = violations.filter((v) => v.severity === 'warning').length;
  const infoCount = violations.filter((v) => v.severity === 'info').length;

  let score = 100;
  score -= errorCount * 15;
  score -= warningCount * 5;
  score -= infoCount * 1;
  score = Math.max(0, Math.min(100, Math.round(score)));

  let status: CanvasQaOutput['status'] = 'pass';
  if (errorCount > 0) status = 'fail';
  else if (warningCount > 0) status = 'warning';

  if (strict && warningCount > 0) status = 'fail';

  const summary = `${errorCount} error${errorCount !== 1 ? 's' : ''}, ${warningCount} warning${warningCount !== 1 ? 's' : ''}, ${infoCount} info. Score: ${score}/100.`;

  // ── Build recommendations from violations ─────────────────
  for (const v of violations) {
    if (v.suggestedFix) {
      recommendations.push(makeRecommendation(
        v.category,
        v.severity === 'critical' ? 'high' : v.severity === 'error' ? 'high' : v.severity === 'warning' ? 'medium' : 'low',
        v.message,
        v.suggestedFix,
        v.autoFixable ? 'quick' : 'medium'
      ));
    }
  }

  // Deduplicate recommendations
  const uniqueRecs = recommendations.filter((r, i, arr) => arr.findIndex((x) => x.message === r.message && x.action === r.action) === i);

  // ── Build output ────────────────────────────────────────────
  const output: CanvasQaOutput = {
    score,
    status,
    summary,
    checks,
    violations,
    recommendations: uniqueRecs.slice(0, 20),
    autoFixSuggestions,
    provenance: {
      checkerVersion: CHECKER_VERSION,
      checkedAt: new Date().toISOString(),
      brandDesignSystemId: system.id,
      templateFamilyId: family?.id,
      surface,
      formatTarget,
      checkMode: checkMode,
    },
  };

  // Validate output
  const outputValidation = canvasQaOutputSchema.safeParse(output);
  if (!outputValidation.success) {
    return { success: false, error: `QA output validation failed: ${outputValidation.error.message}` };
  }

  // 8. Store QA run
  try {
    await repos.canvasQaRuns.create({
      organization_id: input.organizationId,
      brand_id: input.brandId,
      brand_design_system_id: brandDesignSystemId,
      template_family_id: templateFamilyId || null,
      surface,
      format_target: formatTarget,
      score,
      status,
      input_json: { canvasDocument: canvasDocument, checkMode },
      result_json: output,
      created_by_user_id: userId || null,
    });
  } catch {
    // Store failure is non-blocking
  }

  return { success: true, output };
}

// ── Synchronous helpers for route ───────────────────────────

export function validateCanvasQaInput(body: unknown): { valid: true; data: CanvasQaInput } | { valid: false; error: string } {
  const result = canvasQaInputSchema.safeParse(body);
  if (!result.success) {
    return { valid: false, error: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
  }
  return { valid: true, data: result.data };
}

export type { CanvasQaInput, CanvasQaOutput, QaResult, Violation, CheckResult, Recommendation, AutoFixSuggestion };
export { CHECKER_VERSION };