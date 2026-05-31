import { z, type ZodIssue } from 'zod';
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
  templateFamilyGenerationOutputSchema,
  templateFamilyGenerationInputSchema,
  type TemplateFamilyGenerationOutput,
  type TemplateFamilyGenerationInput,
  type TemplateFamilyOutput,
} from './templateFamilySchemas.js';

// ═══════════════════════════════════════════════════════════════
// Template Family Generator v0.5
// Orchestrates AI generation of template family drafts from
// approved brand design systems.
// ═══════════════════════════════════════════════════════════════

export interface GenerationContext {
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  name?: string;
  selectedTemplateBriefIds?: string[];
  selectedSurfaces?: string[];
  selectedIntents?: string[];
  formatTargets?: string[];
  preferredProvider?: string;
  preferredModel?: string;
}

export interface GenerationResult {
  success: boolean;
  templateFamilyDraftIds?: string[];
  jobId?: string;
  error?: string;
  output?: TemplateFamilyGenerationOutput;
  validationErrors?: string[];
}

export interface BrandDesignSystemRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
}

export interface TemplateFamilyDraftRepo {
  create(data: Record<string, unknown>): Promise<Record<string, unknown>>;
  get(id: string): Promise<Record<string, unknown> | null>;
  update(id: string, patch: Record<string, unknown>): Promise<Record<string, unknown> | null>;
  list(filters?: Record<string, unknown>): Promise<{ data: Record<string, unknown>[]; count: number }>;
}

export interface GeneratorRepos {
  brandDesignSystems: BrandDesignSystemRepo;
  templateFamilyDrafts: TemplateFamilyDraftRepo;
}

const GENERATOR_VERSION = '0.5.0';
const PROMPT_VERSION = '0.5.0';

// ─── Prompt Builder ─────────────────────────────────────────────

function buildTemplateFamilyPrompt(
  context: GenerationContext,
  brandDesignSystem: Record<string, unknown>,
  selectedBriefs: Record<string, unknown>[]
): string {
  const payload = brandDesignSystem.payloadJson as Record<string, unknown> | undefined;
  const surfaceRules = payload?.surfaceRules as Record<string, unknown> | undefined;
  const ctaSystem = payload?.ctaSystem as Record<string, unknown> | undefined;
  const designTokens = payload?.designTokens as Record<string, unknown> | undefined;
  const typographySystem = payload?.typographySystem as Record<string, unknown> | undefined;
  const colorSystem = payload?.colorSystem as Record<string, unknown> | undefined;
  const layoutSystem = payload?.layoutSystem as Record<string, unknown> | undefined;
  const imagerySystem = payload?.imagerySystem as Record<string, unknown> | undefined;
  const motionSystem = payload?.motionSystem as Record<string, unknown> | undefined;
  const qualityGates = payload?.qualityGates as Record<string, unknown> | undefined;
  const artDirectionDna = payload?.artDirectionDna as Record<string, unknown> | undefined;

  return `You are a senior template system architect. Your task is to generate structured, reviewable template family drafts from an approved Brand Design System.

## Core Principles

1. **Template families are reusable systems, not one-off artworks.** Every template family must be usable across multiple campaigns and content variations.
2. **Template families must preserve the approved brand design system.** Every layout rule, color choice, and type treatment must be traceable to the source system.
3. **Surface constraints may override expressive choices.** Google Ads, warnings, legal disclaimers, and small-format surfaces must reduce complexity.
4. **CTAs must match surface intent and risk level.** High-risk CTAs (purchase, contract) need clear hierarchy and safety margins.
5. **Warning/legal templates must prioritize clarity over style.** Readability and compliance come first.
6. **Google ads and small formats must reduce complexity.** Fewer layers, larger text, simpler hierarchy.
7. **Social/editorial surfaces can allow more expressive hierarchy.** More visual interest, editorial pacing, and brand expression.
8. **No untraceable cultural motifs.** Every design reference must be traceable to the source system.
9. **No decorative styling without operational meaning.** Every design choice must be actionable by a canvas renderer.

## Brand Design System

${JSON.stringify({
  name: brandDesignSystem.name,
  artDirectionDna,
  designTokens,
  typographySystem,
  colorSystem,
  layoutSystem,
  imagerySystem,
  motionSystem,
  ctaSystem,
  surfaceRules,
  qualityGates,
}, null, 2)}

## Selected Template Briefs

${selectedBriefs.length > 0
  ? JSON.stringify(selectedBriefs, null, 2)
  : 'Generate template families for all available briefs in the system.'}

## Surface Selection

${(context.selectedSurfaces || []).join(', ') || 'All surfaces'}

## Intent Selection

${(context.selectedIntents || []).join(', ') || 'All intents'}

## Format Targets

${(context.formatTargets || []).join(', ') || 'Standard formats for each surface'}

## Output Requirements

Return ONLY a JSON object matching this exact shape. All fields are required unless marked optional.

{
  "templateFamilies": [
    {
      "name": "Human-readable name",
      "key": "machine_key_snake_case",
      "surface": "surface_name",
      "intent": "intent_name",
      "formatTargets": ["format1", "format2"],
      "compositionType": "e.g., layered, grid, split, hero_text_bottom",
      "supportedContentTypes": ["headline", "body", "image", "cta", "logo"],
      "requiredElements": ["headline", "cta"],
      "optionalElements": ["subheadline", "disclaimer"],
      "forbiddenElements": ["animated_background"],
      "layoutRules": ["Rule 1", "Rule 2"],
      "typographyRules": ["Rule 1", "Rule 2"],
      "colorRules": ["Rule 1", "Rule 2"],
      "imageryRules": ["Rule 1", "Rule 2"],
      "ctaRules": ["Rule 1", "Rule 2"],
      "motionRules": ["Rule 1", "Rule 2"],
      "responsiveRules": ["Rule 1", "Rule 2"],
      "accessibilityRules": ["Rule 1", "Rule 2"],
      "qualityGates": [
        {
          "rule": "Headline must be above fold",
          "check": "layer.headline.position.y < safeZone.bottom",
          "severity": "must",
          "autoEnforceable": true
        }
      ],
      "canvasElementBlueprint": {
        "baseFormat": "instagram_square",
        "width": 1080,
        "height": 1080,
        "safeZones": [
          {
            "name": "top",
            "top": 0,
            "bottom": 60,
            "left": 0,
            "right": 0
          }
        ],
        "layers": [
          {
            "id": "headline",
            "type": "text",
            "role": "headline",
            "required": true,
            "positionRule": "top_left_grid_anchor",
            "tokenBindings": {
              "font": "typography.displayHeadline",
              "color": "color.textPrimary"
            },
            "constraints": {
              "maxCharacters": 54,
              "minContrastRatio": 4.5,
              "allowLineBreaks": true,
              "maxLines": 3
            },
            "responsiveBehavior": "reflow",
            "zIndex": 10
          }
        ]
      },
      "variants": [
        {
          "id": "story_variant",
          "name": "Instagram Story",
          "formatTarget": "instagram_story",
          "canvasBlueprint": {
            "baseFormat": "instagram_story",
            "width": 1080,
            "height": 1920,
            "layers": []
          },
          "modifications": [
            {
              "layerId": "headline",
              "change": "maxCharacters reduced to 32",
              "reason": "Story format is narrower"
            }
          ]
        }
      ],
      "provenance": {
        "generatorVersion": "0.5.0",
        "promptVersion": "0.5.0",
        "provider": "provider_name",
        "model": "model_name",
        "jobId": "job_uuid",
        "generatedAt": "ISO8601",
        "generatedByUserId": "user_uuid",
        "brandDesignSystemId": "system_uuid",
        "sourceBriefIds": ["brief_id_1"]
      },
      "confidence": 0.0,
      "requiresHumanApproval": true,
      "risks": ["Risk 1"],
      "unresolvedQuestions": ["Question 1"]
    }
  ],
  "sourceBrandSystemUsed": {
    "id": "system_uuid",
    "name": "System Name",
    "version": "1.0"
  },
  "risks": ["Overall risk 1"],
  "unresolvedQuestions": ["Overall question 1"],
  "confidence": 0.0,
  "requiresHumanApproval": true
}

## Canvas Blueprint Rules

- Every layer must have an id, type, role, required flag, and positionRule.
- Text layers must have tokenBindings for font and color.
- All layers must have constraints.
- ResponsiveBehavior must be one of: scale, reflow, hide, fixed.
- zIndex determines layer order.
- Safe zones must be defined for each edge.
- The blueprint must be detailed enough for a canvas renderer to produce actual elements.

Remember: Do not use blue or purple as default colors unless the brand explicitly requires them. Use the brand's natural palette derived from its identity and industry context. Every rule must have an operational meaning.`;
}

// ─── Core Generation ─────────────────────────────────────────────

export async function generateTemplateFamilies(
  context: GenerationContext,
  repos: GeneratorRepos,
  userId: string
): Promise<GenerationResult> {
  const provider = getProvider(context.preferredProvider);

  // 1. Load the approved brand design system
  const brandDesignSystem = await repos.brandDesignSystems.get(context.brandDesignSystemId);
  if (!brandDesignSystem) {
    return { success: false, error: 'Brand design system not found.' };
  }

  // 2. Check approval status
  const systemStatus = String(brandDesignSystem.status || '').toLowerCase();
  const reviewStatus = String(brandDesignSystem.reviewStatus || '').toLowerCase();
  if (systemStatus !== 'approved' && reviewStatus !== 'approved') {
    return {
      success: false,
      error: 'Brand design system must be approved before generating template families.',
    };
  }

  // 3. Extract selected briefs
  const payload = brandDesignSystem.payloadJson as Record<string, unknown> | undefined;
  const allBriefs = (payload?.templateBriefs || brandDesignSystem.templateBriefs || []) as Record<string, unknown>[];

  let selectedBriefs: Record<string, unknown>[];
  if (context.selectedTemplateBriefIds && context.selectedTemplateBriefIds.length > 0) {
    selectedBriefs = allBriefs.filter((b) => {
      const id = String(b.id || '');
      return context.selectedTemplateBriefIds!.includes(id);
    });
  } else {
    selectedBriefs = allBriefs;
  }

  if (selectedBriefs.length === 0) {
    return {
      success: false,
      error: 'No template briefs found in the brand design system. Generate or select briefs first.',
    };
  }

  // 4. Filter by surface if specified
  if (context.selectedSurfaces && context.selectedSurfaces.length > 0) {
    selectedBriefs = selectedBriefs.filter((b) => {
      const surface = String(b.surface || '').toLowerCase();
      return context.selectedSurfaces!.some((s) => surface.includes(s.toLowerCase()) || s.toLowerCase().includes(surface));
    });
  }

  // 5. Filter by intent if specified
  if (context.selectedIntents && context.selectedIntents.length > 0) {
    selectedBriefs = selectedBriefs.filter((b) => {
      const intent = String(b.intent || '').toLowerCase();
      return context.selectedIntents!.some((s) => intent.includes(s.toLowerCase()) || s.toLowerCase().includes(intent));
    });
  }

  if (selectedBriefs.length === 0) {
    return {
      success: false,
      error: 'No template briefs match the selected surfaces and intents.',
    };
  }

  // 6. Create AI job
  const job = await createAiJob({
    organizationId: context.organizationId,
    createdByUserId: userId,
    jobType: 'template_family_generation',
    providerKey: context.preferredProvider ?? provider.name,
    modelKey: context.preferredModel ?? provider.model,
    inputJson: {
      ...context,
      briefSnapshot: {
        totalBriefs: allBriefs.length,
        selectedBriefs: selectedBriefs.length,
        surfaces: context.selectedSurfaces,
        intents: context.selectedIntents,
        formats: context.formatTargets,
      },
    },
    sourcePackId: null,
    specimenId: null,
    assetId: null,
    brandId: context.brandId,
  });

  // 7. Run generation
  await updateAiJobStatus(job.id, 'running');

  const prompt = buildTemplateFamilyPrompt(context, brandDesignSystem, selectedBriefs);
  const systemPrompt = 'You are a senior template system architect. You generate complete, operationally precise template family drafts with canvas element blueprints. You never output decorative styling without operational meaning. You explain every layout decision. Every blueprint must be renderable by a canvas engine.';

  const response = await provider.generateStructured(
    prompt,
    systemPrompt,
    JSON.stringify(Object.keys(templateFamilyGenerationOutputSchema.shape)),
    { maxTokens: 12000, temperature: 0.5 }
  );

  // 8. Log provider audit
  await createProviderAudit({
    organizationId: context.organizationId,
    aiJobId: job.id,
    providerKey: provider.name,
    modelKey: provider.model,
    operation: 'template_family_generation',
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

  const validation = templateFamilyGenerationOutputSchema.safeParse(parsed);
  if (!validation.success) {
    const errors = validation.error?.issues?.map((i: ZodIssue) => `${i.path.join('.')}: ${i.message}`) ?? ['Validation failed'];
    await updateAiJobStatus(job.id, 'failed', null, { message: errors.join('; '), raw: parsed });
    return { success: false, error: `Schema validation failed: ${errors.join('; ')}`, jobId: job.id, validationErrors: errors };
  }

  const output = validation.data;

  // 10. Store each generated template family draft
  const draftIds: string[] = [];
  for (const family of output.templateFamilies) {
    const existing = await repos.templateFamilyDrafts.list({
      brandDesignSystemId: context.brandDesignSystemId,
      key: family.key,
    });

    const draftData = {
      organizationId: context.organizationId,
      brandId: context.brandId,
      brandDesignSystemId: context.brandDesignSystemId,
      status: 'draft',
      reviewStatus: 'draft',
      key: family.key,
      name: family.name,
      surface: family.surface,
      intent: family.intent,
      formatTargets: family.formatTargets,
      payloadJson: family,
      canvasBlueprintJson: family.canvasElementBlueprint,
      provenanceJson: {
        ...family.provenance,
        generatorVersion: GENERATOR_VERSION,
        promptVersion: PROMPT_VERSION,
        provider: provider.name,
        model: provider.model,
        jobId: job.id,
        generatedAt: new Date().toISOString(),
        generatedByUserId: userId,
        brandDesignSystemId: context.brandDesignSystemId,
        sourceBriefIds: context.selectedTemplateBriefIds || [],
      },
      confidence: family.confidence,
      aiJobId: job.id,
      generatedAt: new Date().toISOString(),
      createdByUserId: userId,
    };

    let draft;
    if (existing.data.length > 0) {
      draft = await repos.templateFamilyDrafts.update(String(existing.data[0].id), draftData);
    } else {
      draft = await repos.templateFamilyDrafts.create(draftData);
    }

    if (draft) {
      draftIds.push(String(draft.id));
    }
  }

  // 11. Update job status
  await updateAiJobStatus(job.id, 'succeeded', {
    draftCount: draftIds.length,
    draftIds,
    confidence: output.confidence,
    requiresHumanApproval: true,
  });

  // 12. Create artifact
  await createAiArtifact({
    organizationId: context.organizationId,
    aiJobId: job.id,
    artifactType: 'suggestion',
    payloadJson: output as unknown as Record<string, unknown>,
    reviewStatus: 'needs_review',
    provenanceJson: {
      provider: provider.name,
      model: provider.model,
      jobType: 'template_family_generation',
      brandDesignSystemId: context.brandDesignSystemId,
      draftIds,
    },
  });

  return {
    success: true,
    templateFamilyDraftIds: draftIds,
    jobId: job.id,
    output,
  };
}

// ─── Synchronous Helper ───────────────────────────────────────

export async function runTemplateFamilyGeneration(
  input: GenerationContext,
  repos: GeneratorRepos,
  userId: string,
  provider?: BaseProvider
): Promise<{ success: boolean; output?: TemplateFamilyGenerationOutput; error?: string; validationErrors?: string[]; templateFamilyDraftIds?: string[]; jobId?: string }> {
  return generateTemplateFamilies(input, repos, userId);
}

// ─── Helpers for route ───────────────────────────────────────

export async function getTemplateFamilyDrafts(
  organizationId: string,
  brandDesignSystemId: string | undefined,
  repo: TemplateFamilyDraftRepo,
  limit?: number,
  offset?: number
): Promise<{ data: Record<string, unknown>[]; count: number }> {
  const filters: Record<string, unknown> = { organizationId };
  if (brandDesignSystemId) filters.brandDesignSystemId = brandDesignSystemId;
  if (limit) filters.limit = limit;
  if (offset) filters.offset = offset;
  return repo.list(filters);
}

export async function getTemplateFamilyDraft(
  id: string,
  repo: TemplateFamilyDraftRepo
): Promise<Record<string, unknown> | null> {
  return repo.get(id);
}

export async function updateDraftStatus(
  id: string,
  status: string,
  repo: TemplateFamilyDraftRepo
): Promise<Record<string, unknown> | null> {
  return repo.update(id, { status, reviewStatus: status });
}