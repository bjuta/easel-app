import { z } from 'zod';
import { getProvider } from './providers/index.js';
import type { BaseProvider } from './providers/baseProvider.js';
import {
  createAiJob,
  createAiArtifact,
  createProviderAudit,
  updateAiJobStatus,
  type AiJob,
} from './aiJobService.js';
import {
  brandDesignSystemOutputSchema,
  brandDesignSystemGenerationInputSchema,
  type BrandDesignSystemOutput,
  type BrandDesignSystemGenerationInput,
} from './brandDesignSystemSchemas.js';

// ═══════════════════════════════════════════════════════════════
// Brand Design System Generator v0.4
// Orchestrates AI generation of brand design systems from active knowledge.
// ═══════════════════════════════════════════════════════════════

export interface GenerationContext {
  organizationId: string;
  brandId: string;
  name: string;
  onboardingInput: Record<string, unknown>;
  sourcePackIds?: string[];
  requiredSurfaces?: string[];
  preferredReferenceSchools?: string[];
  excludedReferenceSchools?: string[];
  preferredProvider?: string;
  preferredModel?: string;
}

export interface GenerationResult {
  success: boolean;
  brandDesignSystemId?: string;
  jobId?: string;
  error?: string;
  output?: BrandDesignSystemOutput;
  validationErrors?: string[];
}

export interface KnowledgeRepo {
  list(filters?: Record<string, unknown>): Promise<{ data: Record<string, unknown>[]; count: number }>;
  get(id: string): Promise<Record<string, unknown> | null>;
}

export interface BrandRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
}

export interface SourcePackRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
  list(filters?: Record<string, unknown>): Promise<{ data: Record<string, unknown>[]; count: number }>;
}

export interface BrandDesignSystemRepo {
  create(data: Record<string, unknown>): Promise<Record<string, unknown>>;
  get(id: string): Promise<Record<string, unknown> | null>;
  update(id: string, patch: Record<string, unknown>): Promise<Record<string, unknown> | null>;
}

export interface ArtDirectionReviewRepo {
  create(data: Record<string, unknown>): Promise<Record<string, unknown>>;
}

export interface GeneratorRepos {
  knowledgeRepos: {
    art_direction_constitutions: KnowledgeRepo;
    art_direction_taxonomies: KnowledgeRepo;
    art_direction_reference_schools: KnowledgeRepo;
    art_direction_surface_systems: KnowledgeRepo;
    art_direction_specimens: KnowledgeRepo;
    art_direction_schemas: KnowledgeRepo;
    art_direction_examples: KnowledgeRepo;
  };
  brands: BrandRepo;
  sourcePacks: SourcePackRepo;
  brandDesignSystems: BrandDesignSystemRepo;
  artDirectionReviews: ArtDirectionReviewRepo;
}

const GENERATOR_VERSION = '0.4.0';
const PROMPT_VERSION = '0.4.0';

// ─── Prompt Builder ─────────────────────────────────────────────

function buildBrandDesignSystemPrompt(context: GenerationContext, knowledge: RelevantKnowledge): string {
  return `You are a senior brand design system architect. Your task is to generate a complete, operationally precise Brand Design System for a specific brand using the provided active knowledge base.

## Core Principles

1. **Industry is context, not visual destiny.** Do not hardcode industry style. Use the industry to understand constraints and audience expectations, not to default to cliché visual language.
2. **Explain every art direction decision.** Every reference school, every token choice, every surface rule must have a rationale.
3. **Generate a system before templates.** The system must be coherent before any template briefs are generated.
4. **Surface behavior may override general brand behavior.** For safety, compliance, ads, warnings, or small-format constraints, surface-specific rules take precedence.
5. **Do not invent cultural motifs without source context.** If a reference school has cultural origins, you must cite the source knowledge used.
6. **Do not output decorative style labels without operational meaning.** Every label must be actionable by a template engine.

## Brand Context

${JSON.stringify(context.onboardingInput, null, 2)}

## Required Surfaces

${(context.requiredSurfaces || []).join(', ') || 'All surfaces'}

## Preferred Reference Schools

${(context.preferredReferenceSchools || []).join(', ') || 'None specified'}

## Excluded Reference Schools

${(context.excludedReferenceSchools || []).join(', ') || 'None specified'}

## Active Knowledge Base

### Reference Schools
${JSON.stringify(knowledge.referenceSchools, null, 2)}

### Surface Systems
${JSON.stringify(knowledge.surfaceSystems, null, 2)}

### Taxonomies
${JSON.stringify(knowledge.taxonomies, null, 2)}

### Specimens
${JSON.stringify(knowledge.specimens, null, 2)}

### Constitution
${JSON.stringify(knowledge.constitution, null, 2)}

### Schemas
${JSON.stringify(knowledge.schemas, null, 2)}

## Output Requirements

Return ONLY a JSON object matching this exact shape. All fields are required unless marked optional.

{
  "brandSummary": {
    "name": "string",
    "industry": "string (optional)",
    "subIndustry": "string (optional)",
    "positioning": "string (optional)",
    "audience": ["string"],
    "trustNeeds": ["string"],
    "riskProfile": ["string"],
    "businessModel": "string (optional)",
    "pricePosition": "string (optional)",
    "salesCycle": "string (optional)",
    "regulated": "boolean (optional)"
  },
  "artDirectionDna": {
    "primaryReferenceSchool": "string",
    "secondaryReferenceSchools": ["string (optional)"],
    "forbiddenReferenceSchools": ["string (optional)"],
    "rationale": "string",
    "coreVisualPromise": "string",
    "risks": ["string (optional)"],
    "whenToBreak": "string (optional)",
    "whenNotToBreak": "string (optional)",
    "culturalSensitivity": "string (optional)"
  },
  "designTokens": {
    "color": { "tokenName": { "value": "hex", "usage": "string", "do": "string", "dont": "string", "surfaceExceptions": ["string (optional)"] } },
    "typography": { "tokenName": { "value": "string", "usage": "string", "do": "string", "dont": "string" } },
    "spacing": { "tokenName": { "value": "string", "usage": "string", "do": "string", "dont": "string" } },
    "grid": { "tokenName": { "value": "string", "usage": "string", "do": "string", "dont": "string" } },
    "radius": { "tokenName": { "value": "string", "usage": "string", "do": "string", "dont": "string" } },
    "stroke": { "tokenName": { "value": "string", "usage": "string", "do": "string", "dont": "string" } },
    "shadow": { "tokenName": { "value": "string", "usage": "string", "do": "string", "dont": "string" } },
    "motion": { "tokenName": { "value": "string", "usage": "string", "do": "string", "dont": "string" } }
  },
  "typographySystem": {
    "display": { "value": "string", "usage": "string", "do": "string", "dont": "string" },
    "section": { "value": "string", "usage": "string", "do": "string", "dont": "string" },
    "body": { "value": "string", "usage": "string", "do": "string", "dont": "string" },
    "caption": { "value": "string", "usage": "string", "do": "string", "dont": "string" },
    "metadata": { "value": "string", "usage": "string", "do": "string", "dont": "string" },
    "cta": { "value": "string", "usage": "string", "do": "string", "dont": "string" },
    "warning": { "value": "string", "usage": "string", "do": "string", "dont": "string" },
    "legal": { "value": "string", "usage": "string", "do": "string", "dont": "string" },
    "scale": { "key": "value" },
    "philosophy": "string (optional)"
  },
  "colorSystem": {
    "primary": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "secondary": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "accent": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "background": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "surface": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "text": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "warning": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "error": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "success": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "neutral": { "value": "hex", "usage": "string", "do": "string", "dont": "string" },
    "philosophy": "string (optional)"
  },
  "layoutSystem": {
    "layoutPrinciples": ["string (optional)"],
    "hierarchyRules": ["string (optional)"],
    "negativeSpaceRules": ["string (optional)"],
    "logoPlacementRules": ["string (optional)"],
    "imageCropRules": ["string (optional)"],
    "densityRules": ["string (optional)"],
    "safeZones": { "surfaceName": { "top": 0, "bottom": 0, "left": 0, "right": 0 } },
    "aspectRatioDefaults": { "surfaceName": "ratio" }
  },
  "imagerySystem": {
    "photographyStyle": "string (optional)",
    "croppingRules": "string (optional)",
    "portraitTreatment": "string (optional)",
    "productTreatment": "string (optional)",
    "backgroundTreatment": "string (optional)",
    "illustrationRules": "string (optional)",
    "iconography": "string (optional)",
    "textureRules": "string (optional)",
    "colorTreatment": "string (optional)"
  },
  "motionSystem": {
    "personality": "string (optional)",
    "allowedTransitions": ["string (optional)"],
    "forbiddenTransitions": ["string (optional)"],
    "kineticTypeRules": "string (optional)",
    "videoIntroBehavior": "string (optional)",
    "videoOutroBehavior": "string (optional)",
    "logoAnimation": "string (optional)",
    "ctaAnimation": "string (optional)",
    "warningAnimation": "string (optional)",
    "reducedMotionFallback": "string (optional)",
    "maxDurationSeconds": "number (optional)"
  },
  "ctaSystem": {
    "philosophy": "string (optional)",
    "intents": [
      {
        "intent": "string",
        "visualTreatment": "string",
        "tone": "string",
        "placement": "string",
        "riskLevel": "low|medium|high",
        "surfaceCompatibility": ["string"]
      }
    ],
    "hierarchyRules": ["string (optional)"],
    "safetyOverrides": ["string (optional)"]
  },
  "surfaceRules": {
    "surfaceName": {
      "purpose": "string",
      "brandBehavior": "string",
      "layoutRules": ["string (optional)"],
      "typographyRules": ["string (optional)"],
      "imageRules": ["string (optional)"],
      "ctaRules": ["string (optional)"],
      "do": ["string (optional)"],
      "dont": ["string (optional)"],
      "formats": ["string (optional)"],
      "safetyOverrides": ["string (optional)"]
    }
  },
  "templateBriefs": [
    {
      "id": "string",
      "name": "string",
      "surface": "string",
      "intent": "string",
      "ctaBehavior": "string (optional)",
      "responsiveVariants": ["string (optional)"],
      "status": "ready|generated|draft|needs_review",
      "compositionType": "string (optional)",
      "requiredElements": ["string (optional)"],
      "minConfidence": "number (optional)"
    }
  ],
  "qualityGates": {
    "mustAlways": ["string (optional)"],
    "mustNever": ["string (optional)"],
    "needsHumanReviewWhen": ["string (optional)"],
    "accessibilityRequirements": ["string (optional)"],
    "brandRiskChecks": ["string (optional)"]
  },
  "reviewFlags": [
    {
      "category": "string",
      "severity": "info|warning|critical",
      "message": "string",
      "context": "string (optional)"
    }
  ],
  "sourceKnowledgeUsed": [
    {
      "type": "string",
      "id": "string",
      "name": "string",
      "version": "string",
      "relevance": "string",
      "fieldsUsed": ["string (optional)"]
    }
  ],
  "confidence": 0.0-1.0,
  "requiresHumanApproval": true,
  "reasoning": "string",
  "unresolvedQuestions": ["string (optional)"],
  "risks": ["string (optional)"]
}

Remember: Do not use blue or purple as default colors unless the brand explicitly requires them. Use the brand's natural palette derived from its identity and industry context. Every token must have a "do" and "dont" explanation. Every surface rule must explain WHY, not just WHAT.`;
}

// ─── Knowledge Retrieval ───────────────────────────────────────

interface RelevantKnowledge {
  referenceSchools: Record<string, unknown>[];
  surfaceSystems: Record<string, unknown>[];
  taxonomies: Record<string, unknown>[];
  specimens: Record<string, unknown>[];
  constitution: Record<string, unknown> | null;
  schemas: Record<string, unknown>[];
  examples: Record<string, unknown>[];
}

async function loadRelevantKnowledge(
  organizationId: string,
  repos: GeneratorRepos['knowledgeRepos'],
  context: GenerationContext
): Promise<RelevantKnowledge> {
  const limit = 100;

  const [referenceSchools, surfaceSystems, taxonomies, specimens, constitutions, schemas, examples] = await Promise.all([
    repos.art_direction_reference_schools.list({ organizationId, status: 'active', limit }).then(r => r.data),
    repos.art_direction_surface_systems.list({ organizationId, status: 'active', limit }).then(r => r.data),
    repos.art_direction_taxonomies.list({ organizationId, status: 'active', limit }).then(r => r.data),
    repos.art_direction_specimens.list({ organizationId, status: 'active', limit }).then(r => r.data),
    repos.art_direction_constitutions.list({ organizationId, status: 'active', limit: 1 }).then(r => r.data[0] ?? null),
    repos.art_direction_schemas.list({ organizationId, status: 'active', limit }).then(r => r.data),
    repos.art_direction_examples.list({ organizationId, status: 'active', limit }).then(r => r.data),
  ]);

  // Filter by preferred/excluded reference schools
  const filteredRefSchools = referenceSchools.filter((rs) => {
    const name = String(rs.name || rs.key || '').toLowerCase();
    if (context.excludedReferenceSchools?.length) {
      if (context.excludedReferenceSchools.some((ex) => name.includes(ex.toLowerCase()))) return false;
    }
    if (context.preferredReferenceSchools?.length) {
      return context.preferredReferenceSchools.some((pref) => name.includes(pref.toLowerCase()));
    }
    return true;
  });

  // Filter surface systems by required surfaces
  const filteredSurfaceSystems = context.requiredSurfaces?.length
    ? surfaceSystems.filter((ss) => {
        const key = String(ss.key || '').toLowerCase();
        const name = String(ss.name || '').toLowerCase();
        return context.requiredSurfaces!.some(
          (req) => key.includes(req.toLowerCase()) || name.includes(req.toLowerCase())
        );
      })
    : surfaceSystems;

  // Sample specimens by relevance (reference school + surface matching)
  const filteredSpecimens = specimens.slice(0, 20);

  return {
    referenceSchools: filteredRefSchools.slice(0, 10),
    surfaceSystems: filteredSurfaceSystems.slice(0, 10),
    taxonomies: taxonomies.slice(0, 5),
    specimens: filteredSpecimens,
    constitution: constitutions,
    schemas: schemas.slice(0, 5),
    examples: examples.slice(0, 10),
  };
}

// ─── Core Generation ─────────────────────────────────────────────

export async function generateBrandDesignSystem(
  context: GenerationContext,
  repos: GeneratorRepos,
  userId: string
): Promise<GenerationResult> {
  const provider = getProvider(context.preferredProvider);

  // 1. Load active knowledge
  const knowledge = await loadRelevantKnowledge(context.organizationId, repos.knowledgeRepos, context);

  // 2. Check if any active knowledge exists
  const hasKnowledge =
    knowledge.referenceSchools.length > 0 ||
    knowledge.surfaceSystems.length > 0 ||
    knowledge.constitution !== null;

  if (!hasKnowledge) {
    return {
      success: false,
      error: 'No active art direction knowledge exists for this organization. Upload, map, review, and activate a research pack first.',
    };
  }

  // 3. Check required surfaces
  const missingSurfaces: string[] = [];
  if (context.requiredSurfaces) {
    const availableSurfaceKeys = knowledge.surfaceSystems.map((ss) => String(ss.key || ss.name || '').toLowerCase());
    for (const req of context.requiredSurfaces) {
      const hasMatch = availableSurfaceKeys.some((key) => key.includes(req.toLowerCase()) || req.toLowerCase().includes(key));
      if (!hasMatch) missingSurfaces.push(req);
    }
  }

  // 4. Load brand
  const brand = await repos.brands.get(context.brandId);
  if (!brand) {
    return { success: false, error: 'Brand not found.' };
  }

  // 5. Load source packs if provided
  const sourcePacks: Record<string, unknown>[] = [];
  if (context.sourcePackIds) {
    for (const spId of context.sourcePackIds) {
      const sp = await repos.sourcePacks.get(spId);
      if (sp) sourcePacks.push(sp);
    }
  }

  // 6. Create AI job
  const job = await createAiJob({
    organizationId: context.organizationId,
    createdByUserId: userId,
    jobType: 'brand_design_system_generation',
    providerKey: context.preferredProvider ?? provider.name,
    modelKey: context.preferredModel ?? provider.model,
    inputJson: {
      ...context,
      knowledgeSnapshot: {
        referenceSchoolCount: knowledge.referenceSchools.length,
        surfaceSystemCount: knowledge.surfaceSystems.length,
        taxonomyCount: knowledge.taxonomies.length,
        specimenCount: knowledge.specimens.length,
        hasConstitution: !!knowledge.constitution,
        schemaCount: knowledge.schemas.length,
        exampleCount: knowledge.examples.length,
        missingSurfaces,
        sourcePackCount: sourcePacks.length,
      },
    },
    sourcePackId: null,
    specimenId: null,
    assetId: null,
    brandId: context.brandId,
  });

  // 7. Run generation
  await updateAiJobStatus(job.id, 'running');

  const prompt = buildBrandDesignSystemPrompt(context, knowledge);
  const systemPrompt = 'You are a senior brand design system architect. You generate complete, operationally precise brand design systems. You never invent cultural motifs without source context. You never output decorative style labels without operational meaning. You explain every decision.';

  const response = await provider.generateStructured(
    prompt,
    systemPrompt,
    JSON.stringify(Object.keys(brandDesignSystemOutputSchema.shape)),
    { maxTokens: 8000, temperature: 0.6 }
  );

  // 8. Log provider audit
  await createProviderAudit({
    organizationId: context.organizationId,
    aiJobId: job.id,
    providerKey: provider.name,
    modelKey: provider.model,
    operation: 'brand_design_system_generation',
    inputTokenCount: response.usage?.inputTokens ?? null,
    outputTokenCount: response.usage?.outputTokens ?? null,
    latencyMs: response.latencyMs,
    success: !response.error,
    errorCode: response.error ?? null,
  });

  if (response.error) {
    await updateAiJobStatus(job.id, 'failed', null, { message: response.error });
    return { success: false, error: response.error, jobId: job.id };
  }

  // 9. Parse and validate
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(response.text) as Record<string, unknown>;
  } catch {
    const err = 'Model returned invalid JSON.';
    await updateAiJobStatus(job.id, 'failed', null, { message: err });
    return { success: false, error: err, jobId: job.id };
  }

  const validation = brandDesignSystemOutputSchema.safeParse(parsed);
  if (!validation.success) {
    const errors = validation.error?.issues?.map((i) => `${i.path.join('.')}: ${i.message}`) ?? ['Validation failed'];
    await updateAiJobStatus(job.id, 'failed', null, { message: errors.join('; '), raw: parsed });
    return { success: false, error: `Schema validation failed: ${errors.join('; ')}`, jobId: job.id, validationErrors: errors };
  }

  const output = validation.data;

  // 10. Store the generated system
  const systemRecord = await repos.brandDesignSystems.create({
    organizationId: context.organizationId,
    brandId: context.brandId,
    name: context.name,
    version: '1.0',
    status: 'draft',
    reviewStatus: 'draft',
    confidence: output.confidence,
    brandSummary: output.brandSummary,
    artDirectionDna: output.artDirectionDna,
    tokens: output.designTokens,
    compositionRules: output.layoutSystem,
    surfaceRules: output.surfaceRules,
    ctaSystem: output.ctaSystem,
    qualityGates: output.qualityGates,
    templateBriefs: output.templateBriefs,
    templateBriefsStatus: {},
    reviewNotes: null,
    payloadJson: output,
    provenanceJson: {
      generatorVersion: GENERATOR_VERSION,
      promptVersion: PROMPT_VERSION,
      provider: provider.name,
      model: provider.model,
      jobId: job.id,
      generatedAt: new Date().toISOString(),
      generatedByUserId: userId,
      missingSurfaces,
      sourcePackIds: context.sourcePackIds || [],
    },
    sourceKnowledgeUsed: output.sourceKnowledgeUsed,
    risks: output.risks || [],
    unresolvedQuestions: output.unresolvedQuestions || [],
    requiresHumanApproval: true,
    aiJobId: job.id,
    generatedAt: new Date().toISOString(),
  });

  // 11. Create review item
  const reviewItem = await repos.artDirectionReviews.create({
    organizationId: context.organizationId,
    itemType: 'brand_design_system',
    itemId: String(systemRecord.id),
    itemName: context.name,
    source: 'ai_generation',
    confidence: output.confidence,
    riskLevel: output.reviewFlags.some((f) => f.severity === 'critical') ? 'high' :
               output.reviewFlags.some((f) => f.severity === 'warning') ? 'medium' : 'low',
    status: 'pending',
    createdBy: userId,
    reviewNotes: output.reviewFlags.map((f) => `[${f.severity}] ${f.category}: ${f.message}`).join('\n'),
    payloadJson: {
      generatedSystemId: systemRecord.id,
      confidence: output.confidence,
      reviewFlags: output.reviewFlags,
      missingSurfaces,
      reasoning: output.reasoning,
    },
    provenanceJson: {
      generatorVersion: GENERATOR_VERSION,
      promptVersion: PROMPT_VERSION,
      jobId: job.id,
      provider: provider.name,
      model: provider.model,
    },
    validationWarnings: missingSurfaces.length > 0
      ? [{ code: 'MISSING_SURFACE_SYSTEM', message: `Missing surface systems for: ${missingSurfaces.join(', ')}` }]
      : [],
  });

  // 12. Update job status
  await updateAiJobStatus(job.id, 'succeeded', {
    brandDesignSystemId: systemRecord.id,
    reviewItemId: reviewItem.id,
    confidence: output.confidence,
    missingSurfaces,
  });

  // 13. Create artifact
  await createAiArtifact({
    organizationId: context.organizationId,
    aiJobId: job.id,
    artifactType: 'suggestion',
    payloadJson: output as unknown as Record<string, unknown>,
    reviewStatus: 'needs_review',
    provenanceJson: {
      provider: provider.name,
      model: provider.model,
      jobType: 'brand_design_system_generation',
      brandDesignSystemId: systemRecord.id,
    },
  });

  return {
    success: true,
    brandDesignSystemId: String(systemRecord.id),
    jobId: job.id,
    output,
  };
}

// ─── Synchronous Helper (for direct API calls) ──────────────────

export async function runBrandDesignSystemGeneration(
  input: GenerationContext,
  repos: GeneratorRepos,
  userId: string,
  provider?: BaseProvider
): Promise<{ success: boolean; output?: BrandDesignSystemOutput; error?: string; validationErrors?: string[]; brandDesignSystemId?: string; jobId?: string }> {
  return generateBrandDesignSystem(input, repos, userId);
}

// ─── Source Knowledge Retrieval ─────────────────────────────────

export async function getSourceKnowledgeUsed(
  brandDesignSystemId: string,
  brandDesignSystemsRepo: BrandDesignSystemRepo
): Promise<{ success: boolean; sourceKnowledge?: Record<string, unknown>[]; error?: string }> {
  const system = await brandDesignSystemsRepo.get(brandDesignSystemId);
  if (!system) {
    return { success: false, error: 'Brand design system not found.' };
  }

  const sourceKnowledge = (system.sourceKnowledgeUsed as Record<string, unknown>[]) || [];
  const provenance = (system.provenanceJson as Record<string, unknown>) || {};

  return {
    success: true,
    sourceKnowledge: [
      ...sourceKnowledge,
      {
        type: 'provenance',
        id: 'generator',
        name: 'Generation Provenance',
        version: String(provenance.generatorVersion || 'unknown'),
        relevance: 'generation metadata',
        fieldsUsed: ['provider', 'model', 'jobId', 'generatedAt'],
      },
    ],
  };
}