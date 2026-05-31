import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════
// Brand Design System Generation Schema v0.4
// Strict validation for AI-generated brand design systems.
// ═══════════════════════════════════════════════════════════════

// ── Color System ─────────────────────────────────────────────────
export const colorTokenSchema = z.object({
  value: z.string(),
  usage: z.string(),
  do: z.string(),
  dont: z.string(),
  surfaceExceptions: z.array(z.string()).optional(),
});

export const colorSystemSchema = z.object({
  primary: colorTokenSchema.optional(),
  secondary: colorTokenSchema.optional(),
  accent: colorTokenSchema.optional(),
  background: colorTokenSchema.optional(),
  surface: colorTokenSchema.optional(),
  text: colorTokenSchema.optional(),
  warning: colorTokenSchema.optional(),
  error: colorTokenSchema.optional(),
  success: colorTokenSchema.optional(),
  neutral: colorTokenSchema.optional(),
  philosophy: z.string().optional(),
});

// ── Typography System ───────────────────────────────────────────
export const typographyTokenSchema = z.object({
  value: z.string(),
  usage: z.string(),
  do: z.string(),
  dont: z.string(),
});

export const typographySystemSchema = z.object({
  display: typographyTokenSchema.optional(),
  section: typographyTokenSchema.optional(),
  body: typographyTokenSchema.optional(),
  caption: typographyTokenSchema.optional(),
  metadata: typographyTokenSchema.optional(),
  cta: typographyTokenSchema.optional(),
  warning: typographyTokenSchema.optional(),
  legal: typographyTokenSchema.optional(),
  scale: z.record(z.string()).optional(),
  philosophy: z.string().optional(),
});

// ── Design Tokens ───────────────────────────────────────────────
export const designTokensSchema = z.object({
  color: z.record(colorTokenSchema).optional(),
  typography: z.record(typographyTokenSchema).optional(),
  spacing: z.record(z.object({
    value: z.string(),
    usage: z.string(),
    do: z.string(),
    dont: z.string(),
  })).optional(),
  grid: z.record(z.object({
    value: z.string(),
    usage: z.string(),
    do: z.string(),
    dont: z.string(),
  })).optional(),
  radius: z.record(z.object({
    value: z.string(),
    usage: z.string(),
    do: z.string(),
    dont: z.string(),
  })).optional(),
  stroke: z.record(z.object({
    value: z.string(),
    usage: z.string(),
    do: z.string(),
    dont: z.string(),
  })).optional(),
  shadow: z.record(z.object({
    value: z.string(),
    usage: z.string(),
    do: z.string(),
    dont: z.string(),
  })).optional(),
  motion: z.record(z.object({
    value: z.string(),
    usage: z.string(),
    do: z.string(),
    dont: z.string(),
  })).optional(),
});

// ── Layout System ───────────────────────────────────────────────
export const layoutSystemSchema = z.object({
  layoutPrinciples: z.array(z.string()).optional(),
  hierarchyRules: z.array(z.string()).optional(),
  negativeSpaceRules: z.array(z.string()).optional(),
  logoPlacementRules: z.array(z.string()).optional(),
  imageCropRules: z.array(z.string()).optional(),
  densityRules: z.array(z.string()).optional(),
  safeZones: z.record(z.object({
    top: z.number(),
    bottom: z.number(),
    left: z.number(),
    right: z.number(),
  })).optional(),
  aspectRatioDefaults: z.record(z.string()).optional(),
});

// ── Imagery System ──────────────────────────────────────────────
export const imagerySystemSchema = z.object({
  photographyStyle: z.string().optional(),
  croppingRules: z.string().optional(),
  portraitTreatment: z.string().optional(),
  productTreatment: z.string().optional(),
  backgroundTreatment: z.string().optional(),
  illustrationRules: z.string().optional(),
  iconography: z.string().optional(),
  textureRules: z.string().optional(),
  colorTreatment: z.string().optional(),
});

// ── Motion System ───────────────────────────────────────────────
export const motionSystemSchema = z.object({
  personality: z.string().optional(),
  allowedTransitions: z.array(z.string()).optional(),
  forbiddenTransitions: z.array(z.string()).optional(),
  kineticTypeRules: z.string().optional(),
  videoIntroBehavior: z.string().optional(),
  videoOutroBehavior: z.string().optional(),
  logoAnimation: z.string().optional(),
  ctaAnimation: z.string().optional(),
  warningAnimation: z.string().optional(),
  reducedMotionFallback: z.string().optional(),
  maxDurationSeconds: z.number().optional(),
});

// ── CTA System ─────────────────────────────────────────────────
export const ctaIntentSchema = z.object({
  intent: z.string(),
  visualTreatment: z.string(),
  tone: z.string(),
  placement: z.string(),
  riskLevel: z.enum(['low', 'medium', 'high']),
  surfaceCompatibility: z.array(z.string()),
});

export const ctaSystemSchema = z.object({
  philosophy: z.string().optional(),
  intents: z.array(ctaIntentSchema).optional(),
  hierarchyRules: z.array(z.string()).optional(),
  safetyOverrides: z.array(z.string()).optional(),
});

// ── Surface Rules ───────────────────────────────────────────────
export const surfaceRuleSchema = z.object({
  purpose: z.string(),
  brandBehavior: z.string(),
  layoutRules: z.array(z.string()).optional(),
  typographyRules: z.array(z.string()).optional(),
  imageRules: z.array(z.string()).optional(),
  ctaRules: z.array(z.string()).optional(),
  do: z.array(z.string()).optional(),
  dont: z.array(z.string()).optional(),
  formats: z.array(z.string()).optional(),
  safetyOverrides: z.array(z.string()).optional(),
});

export const surfaceRulesSchema = z.record(surfaceRuleSchema);

// ── Template Briefs ─────────────────────────────────────────────
export const templateBriefSchema = z.object({
  id: z.string(),
  name: z.string(),
  surface: z.string(),
  intent: z.string(),
  ctaBehavior: z.string().optional(),
  responsiveVariants: z.array(z.string()).optional(),
  status: z.enum(['ready', 'generated', 'draft', 'needs_review']).optional(),
  compositionType: z.string().optional(),
  requiredElements: z.array(z.string()).optional(),
  minConfidence: z.number().optional(),
});

// ── Quality Gates ───────────────────────────────────────────────
export const qualityGatesSchema = z.object({
  mustAlways: z.array(z.string()).optional(),
  mustNever: z.array(z.string()).optional(),
  needsHumanReviewWhen: z.array(z.string()).optional(),
  accessibilityRequirements: z.array(z.string()).optional(),
  brandRiskChecks: z.array(z.string()).optional(),
});

// ── Review Flags ───────────────────────────────────────────────
export const reviewFlagSchema = z.object({
  category: z.string(),
  severity: z.enum(['info', 'warning', 'critical']),
  message: z.string(),
  context: z.string().optional(),
});

// ── Art Direction DNA ──────────────────────────────────────────
export const artDirectionDnaSchema = z.object({
  primaryReferenceSchool: z.string(),
  secondaryReferenceSchools: z.array(z.string()).optional(),
  forbiddenReferenceSchools: z.array(z.string()).optional(),
  rationale: z.string(),
  coreVisualPromise: z.string(),
  risks: z.array(z.string()).optional(),
  whenToBreak: z.string().optional(),
  whenNotToBreak: z.string().optional(),
  culturalSensitivity: z.string().optional(),
});

// ── Brand Summary ─────────────────────────────────────────────
export const brandSummarySchema = z.object({
  name: z.string().optional(),
  industry: z.string().optional(),
  subIndustry: z.string().optional(),
  positioning: z.string().optional(),
  audience: z.array(z.string()).optional(),
  trustNeeds: z.array(z.string()).optional(),
  riskProfile: z.array(z.string()).optional(),
  businessModel: z.string().optional(),
  pricePosition: z.string().optional(),
  salesCycle: z.string().optional(),
  regulated: z.boolean().optional(),
});

// ── Source Knowledge Used ──────────────────────────────────────
export const sourceKnowledgeItemSchema = z.object({
  type: z.string(),
  id: z.string(),
  name: z.string(),
  version: z.string(),
  relevance: z.string(),
  fieldsUsed: z.array(z.string()).optional(),
});

// ── Full Output Schema ─────────────────────────────────────────
export const brandDesignSystemOutputSchema = z.object({
  brandSummary: brandSummarySchema,
  artDirectionDna: artDirectionDnaSchema,
  designTokens: designTokensSchema,
  typographySystem: typographySystemSchema,
  colorSystem: colorSystemSchema,
  layoutSystem: layoutSystemSchema,
  imagerySystem: imagerySystemSchema,
  motionSystem: motionSystemSchema,
  ctaSystem: ctaSystemSchema,
  surfaceRules: surfaceRulesSchema,
  templateBriefs: z.array(templateBriefSchema),
  qualityGates: qualityGatesSchema,
  reviewFlags: z.array(reviewFlagSchema),
  sourceKnowledgeUsed: z.array(sourceKnowledgeItemSchema),
  confidence: z.number().min(0).max(1),
  requiresHumanApproval: z.literal(true),
  reasoning: z.string(),
  unresolvedQuestions: z.array(z.string()).optional(),
  risks: z.array(z.string()).optional(),
});

export type BrandDesignSystemOutput = z.infer<typeof brandDesignSystemOutputSchema>;

// ── Input Schema ───────────────────────────────────────────────
export const brandDesignSystemGenerationInputSchema = z.object({
  organizationId: z.string().uuid(),
  brandId: z.string().uuid(),
  name: z.string().min(1),
  onboardingInput: z.record(z.unknown()),
  sourcePackIds: z.array(z.string().uuid()).optional(),
  requiredSurfaces: z.array(z.string()).optional(),
  preferredReferenceSchools: z.array(z.string()).optional(),
  excludedReferenceSchools: z.array(z.string()).optional(),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});

export type BrandDesignSystemGenerationInput = z.infer<typeof brandDesignSystemGenerationInputSchema>;

// ── Job Input Schema (standalone for this module) ──────────────────
export const createBrandDesignSystemJobBodySchema = z.object({
  organizationId: z.string().uuid(),
  jobType: z.literal('brand_design_system_generation'),
  input: z.record(z.unknown()),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});