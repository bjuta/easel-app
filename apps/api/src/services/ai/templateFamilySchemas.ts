import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════
// Template Family Generation Schema v0.5
// Strict validation for AI-generated template family drafts.
// ═══════════════════════════════════════════════════════════════

// ── Canvas Element Blueprint ───────────────────────────────────
export const canvasLayerSchema = z.object({
  id: z.string(),
  type: z.enum(['text', 'image', 'shape', 'cta', 'group', 'spacer']),
  role: z.string(),
  required: z.boolean(),
  positionRule: z.string(),
  tokenBindings: z.record(z.string()).optional(),
  constraints: z.object({
    maxCharacters: z.number().optional(),
    minContrastRatio: z.number().optional(),
    allowLineBreaks: z.boolean().optional(),
    maxLines: z.number().optional(),
    minFontSize: z.number().optional(),
    maxFontSize: z.number().optional(),
    aspectRatio: z.string().optional(),
    minWidth: z.number().optional(),
    maxWidth: z.number().optional(),
    minHeight: z.number().optional(),
    maxHeight: z.number().optional(),
  }).optional(),
  responsiveBehavior: z.enum(['scale', 'reflow', 'hide', 'fixed']).optional(),
  zIndex: z.number().optional(),
});

export const canvasBlueprintSchema = z.object({
  baseFormat: z.string(),
  width: z.number(),
  height: z.number(),
  safeZones: z.array(z.object({
    name: z.string(),
    top: z.number(),
    bottom: z.number(),
    left: z.number(),
    right: z.number(),
  })).optional(),
  layers: z.array(canvasLayerSchema),
});

// ── Variant ───────────────────────────────────────────────────
export const variantSchema = z.object({
  id: z.string(),
  name: z.string(),
  formatTarget: z.string(),
  canvasBlueprint: canvasBlueprintSchema,
  modifications: z.array(z.object({
    layerId: z.string(),
    change: z.string(),
    reason: z.string(),
  })).optional(),
});

// ── Quality Gates ───────────────────────────────────────────────
export const qualityGateSchema = z.object({
  rule: z.string(),
  check: z.string(),
  severity: z.enum(['must', 'should', 'may']),
  autoEnforceable: z.boolean().optional(),
});

// ── Provenance ───────────────────────────────────────────────
export const provenanceSchema = z.object({
  generatorVersion: z.string(),
  promptVersion: z.string(),
  provider: z.string(),
  model: z.string(),
  jobId: z.string(),
  generatedAt: z.string(),
  generatedByUserId: z.string(),
  brandDesignSystemId: z.string(),
  sourceBriefIds: z.array(z.string()).optional(),
});

// ── Full Template Family Output ─────────────────────────────
export const templateFamilyOutputSchema = z.object({
  name: z.string(),
  key: z.string(),
  surface: z.string(),
  intent: z.string(),
  formatTargets: z.array(z.string()),
  compositionType: z.string(),
  supportedContentTypes: z.array(z.string()),
  requiredElements: z.array(z.string()),
  optionalElements: z.array(z.string()).optional(),
  forbiddenElements: z.array(z.string()).optional(),
  layoutRules: z.array(z.string()),
  typographyRules: z.array(z.string()),
  colorRules: z.array(z.string()),
  imageryRules: z.array(z.string()).optional(),
  ctaRules: z.array(z.string()),
  motionRules: z.array(z.string()).optional(),
  responsiveRules: z.array(z.string()),
  accessibilityRules: z.array(z.string()),
  qualityGates: z.array(qualityGateSchema),
  canvasElementBlueprint: canvasBlueprintSchema,
  variants: z.array(variantSchema),
  provenance: provenanceSchema,
  confidence: z.number().min(0).max(1),
  requiresHumanApproval: z.literal(true),
  risks: z.array(z.string()).optional(),
  unresolvedQuestions: z.array(z.string()).optional(),
});

// ── Full Generation Output (batch of families) ─────────────
export const templateFamilyGenerationOutputSchema = z.object({
  templateFamilies: z.array(templateFamilyOutputSchema),
  sourceBrandSystemUsed: z.object({
    id: z.string(),
    name: z.string(),
    version: z.string(),
  }),
  risks: z.array(z.string()).optional(),
  unresolvedQuestions: z.array(z.string()).optional(),
  confidence: z.number().min(0).max(1),
  requiresHumanApproval: z.literal(true),
});

export type TemplateFamilyOutput = z.infer<typeof templateFamilyOutputSchema>;
export type TemplateFamilyGenerationOutput = z.infer<typeof templateFamilyGenerationOutputSchema>;
export type CanvasBlueprint = z.infer<typeof canvasBlueprintSchema>;
export type CanvasLayer = z.infer<typeof canvasLayerSchema>;
export type Variant = z.infer<typeof variantSchema>;
export type QualityGate = z.infer<typeof qualityGateSchema>;

// ── Input Schema ─────────────────────────────────────────────
export const templateFamilyGenerationInputSchema = z.object({
  organizationId: z.string().uuid(),
  brandId: z.string().uuid(),
  brandDesignSystemId: z.string().uuid(),
  selectedTemplateBriefIds: z.array(z.string()).optional(),
  selectedSurfaces: z.array(z.string()).optional(),
  selectedIntents: z.array(z.string()).optional(),
  formatTargets: z.array(z.string()).optional(),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});

export type TemplateFamilyGenerationInput = z.infer<typeof templateFamilyGenerationInputSchema>;

// ── Job Body Schema ──────────────────────────────────────────
export const createTemplateFamilyJobBodySchema = z.object({
  organizationId: z.string().uuid(),
  jobType: z.literal('template_family_generation'),
  input: z.record(z.unknown()),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});