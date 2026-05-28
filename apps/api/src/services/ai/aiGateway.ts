import { z } from 'zod';
import { appEnv } from '../../config/env.js';
import { getProvider } from './providers/index.js';
import type { BaseProvider } from './providers/baseProvider.js';
import {
  createAiJob,
  createAiArtifact,
  createProviderAudit,
  updateAiJobStatus,
  type AiJobType,
} from './aiJobService.js';
import {
  campaignPlanOutputSchema,
  sourcePackEnrichmentOutputSchema,
  specimenExtractionOutputSchema,
  brandDnaSuggestionOutputSchema,
  type CampaignPlanOutput,
  type SourcePackEnrichmentOutput,
  type SpecimenExtractionOutput,
  type BrandDnaSuggestionOutput,
} from './aiSchemas.js';

// ── Prompt Builders ────────────────────────────────────────────────

function buildCampaignPlanPrompt(brandDna: Record<string, unknown>, sourcePack: Record<string, unknown> | undefined, userRequest: string): string {
  return `You are a senior brand strategist. Given a brand's DNA and optional source content, create a structured campaign plan.

USER REQUEST:
${userRequest}

BRAND DNA:
${JSON.stringify(brandDna, null, 2)}

${sourcePack ? `SOURCE PACK:\n${JSON.stringify(sourcePack, null, 2)}\n` : ''}

Return ONLY a JSON object matching this exact shape:
{
  "audience": ["string"],
  "positioning": "string",
  "usps": ["string"],
  "proof_points": ["string"],
  "message_hierarchy": ["string"],
  "cta_options": [{"label": "string", "intent": "string", "risk": "string"}],
  "format_strategy": [{"format": "string", "rationale": "string"}],
  "source_pack_requirements": ["string"],
  "risks": ["string"],
  "confidence": 0.0-1.0
}`;
}

function buildSourcePackEnrichmentPrompt(sourcePackContent: Record<string, unknown>): string {
  return `You are a content strategist. Given a source pack of brand content, enrich it with additional strategic messaging candidates.

SOURCE PACK:
${JSON.stringify(sourcePackContent, null, 2)}

Return ONLY a JSON object matching this exact shape:
{
  "cta_candidates": [{"text": "string", "intent": "string", "confidence": 0.0-1.0}],
  "proof_points": [{"text": "string", "evidence": "string", "confidence": 0.0-1.0}],
  "suggested_messages": [{"channel": "string", "text": "string", "rationale": "string"}],
  "risks": ["string"],
  "source_confidence": 0.0-1.0
}`;
}

function buildSpecimenExtractionPrompt(specimenData: Record<string, unknown>): string {
  return `You are a design curator. Given a specimen's metadata and data, extract proposed design atoms and classify them.

SPECIMEN DATA:
${JSON.stringify(specimenData, null, 2)}

Return ONLY a JSON object matching this exact shape:
{
  "proposed_reference_school": "string",
  "proposed_atoms": {"atom_name": ["value1", "value2"]},
  "rationale": "string",
  "counterexample_risks": ["string"],
  "confidence": 0.0-1.0,
  "requires_curator_review": true
}`;
}

function buildBrandDnaSuggestionPrompt(currentDna: Record<string, unknown>, sourcePack?: Record<string, unknown>): string {
  return `You are a brand consultant. Given a brand's current DNA and optional source pack analysis, suggest patches to improve the brand identity.

CURRENT BRAND DNA:
${JSON.stringify(currentDna, null, 2)}

${sourcePack ? `SOURCE PACK INSIGHTS:\n${JSON.stringify(sourcePack, null, 2)}\n` : ''}

Return ONLY a JSON object matching this exact shape:
{
  "suggested_patch": {"key": "value"},
  "evidence": ["string"],
  "expected_effect": "string",
  "risk": "string",
  "confidence": 0.0-1.0,
  "requires_human_approval": true
}`;
}

// ── Schema Registry ────────────────────────────────────────────────

const schemaRegistry: Record<string, z.ZodSchema> = {
  campaign_plan: campaignPlanOutputSchema,
  source_pack_enrichment: sourcePackEnrichmentOutputSchema,
  specimen_extraction: specimenExtractionOutputSchema,
  brand_dna_suggestion: brandDnaSuggestionOutputSchema,
};

// ── Core Orchestrator ──────────────────────────────────────────────

export async function runAiJob(
  jobId: string,
  jobType: AiJobType,
  input: Record<string, unknown>,
  provider: BaseProvider,
  userId: string,
  organizationId: string
): Promise<{ success: boolean; output?: Record<string, unknown>; error?: string }> {
  if (!appEnv.ai.gatewayEnabled) {
    return { success: false, error: 'AI Gateway is disabled.' };
  }

  await updateAiJobStatus(jobId, 'running');

  let prompt: string;
  let systemPrompt = 'You are a helpful AI assistant for the Easel brand platform.';

  try {
    switch (jobType) {
      case 'campaign_plan':
        prompt = buildCampaignPlanPrompt(
          (input.brandDna as Record<string, unknown>) ?? {},
          input.sourcePack as Record<string, unknown> | undefined,
          String(input.userRequest ?? '')
        );
        break;
      case 'source_pack_enrichment':
        prompt = buildSourcePackEnrichmentPrompt(
          (input.sourcePackContent as Record<string, unknown>) ?? {}
        );
        break;
      case 'specimen_extraction':
        prompt = buildSpecimenExtractionPrompt(
          (input.specimenData as Record<string, unknown>) ?? {}
        );
        break;
      case 'brand_dna_suggestion':
        prompt = buildBrandDnaSuggestionPrompt(
          (input.currentDna as Record<string, unknown>) ?? {},
          input.sourcePack as Record<string, unknown> | undefined
        );
        break;
      case 'image_generation':
        return { success: false, error: 'Image generation is not configured.' };
      default:
        return { success: false, error: `Unknown job type: ${jobType}` };
    }

    const response = await provider.generateStructured(
      prompt,
      systemPrompt,
      JSON.stringify(Object.keys(schemaRegistry[jobType]?.shape ?? {})),
      { maxTokens: 4000, temperature: 0.7 }
    );

    // Log provider call
    await createProviderAudit({
      organizationId,
      aiJobId: jobId,
      providerKey: provider.name,
      modelKey: provider.model,
      operation: jobType,
      inputTokenCount: response.usage?.inputTokens ?? null,
      outputTokenCount: response.usage?.outputTokens ?? null,
      latencyMs: response.latencyMs,
      success: !response.error,
      errorCode: response.error ?? null,
    });

    if (response.error) {
      await updateAiJobStatus(jobId, 'failed', null, { message: response.error });
      return { success: false, error: response.error };
    }

    // Parse and validate
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(response.text) as Record<string, unknown>;
    } catch {
      await updateAiJobStatus(jobId, 'failed', null, { message: 'Model returned invalid JSON.' });
      return { success: false, error: 'Model returned invalid JSON.' };
    }

    const schema = schemaRegistry[jobType];
    if (schema) {
      const validation = schema.safeParse(parsed);
      if (!validation.success) {
        const errorMessage = validation.error?.message ?? 'Output failed schema validation.';
        await updateAiJobStatus(jobId, 'failed', null, { message: errorMessage, raw: parsed });
        return { success: false, error: errorMessage };
      }
    }

    // Save artifact
    await createAiArtifact({
      organizationId,
      aiJobId: jobId,
      artifactType: jobType === 'image_generation' ? 'image' : 'suggestion',
      payloadJson: parsed,
      reviewStatus: 'needs_review',
      provenanceJson: {
        provider: provider.name,
        model: provider.model,
        jobType,
        inputKeys: Object.keys(input),
      },
    });

    await updateAiJobStatus(jobId, 'succeeded', parsed);
    return { success: true, output: parsed };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await updateAiJobStatus(jobId, 'failed', null, { message });
    return { success: false, error: message };
  }
}

// ── Synchronous Helpers (for direct API calls) ─────────────────────

export async function runCampaignPlan(
  brandDna: Record<string, unknown>,
  sourcePack: Record<string, unknown> | undefined,
  userRequest: string,
  provider?: BaseProvider
): Promise<{ success: boolean; output?: CampaignPlanOutput; error?: string }> {
  const p = provider ?? getProvider();
  const prompt = buildCampaignPlanPrompt(brandDna, sourcePack, userRequest);
  const response = await p.generateStructured(prompt, 'You are a senior brand strategist.', '', { maxTokens: 4000, temperature: 0.7 });

  if (response.error) {
    return { success: false, error: response.error };
  }

  try {
    const parsed = JSON.parse(response.text) as Record<string, unknown>;
    const validated = campaignPlanOutputSchema.parse(parsed);
    return { success: true, output: validated };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Validation failed' };
  }
}

export async function runSourcePackEnrichment(
  sourcePackContent: Record<string, unknown>,
  provider?: BaseProvider
): Promise<{ success: boolean; output?: SourcePackEnrichmentOutput; error?: string }> {
  const p = provider ?? getProvider();
  const prompt = buildSourcePackEnrichmentPrompt(sourcePackContent);
  const response = await p.generateStructured(prompt, 'You are a content strategist.', '', { maxTokens: 4000, temperature: 0.7 });

  if (response.error) {
    return { success: false, error: response.error };
  }

  try {
    const parsed = JSON.parse(response.text) as Record<string, unknown>;
    const validated = sourcePackEnrichmentOutputSchema.parse(parsed);
    return { success: true, output: validated };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Validation failed' };
  }
}

export async function runSpecimenExtraction(
  specimenData: Record<string, unknown>,
  provider?: BaseProvider
): Promise<{ success: boolean; output?: SpecimenExtractionOutput; error?: string }> {
  const p = provider ?? getProvider();
  const prompt = buildSpecimenExtractionPrompt(specimenData);
  const response = await p.generateStructured(prompt, 'You are a design curator.', '', { maxTokens: 4000, temperature: 0.7 });

  if (response.error) {
    return { success: false, error: response.error };
  }

  try {
    const parsed = JSON.parse(response.text) as Record<string, unknown>;
    const validated = specimenExtractionOutputSchema.parse(parsed);
    return { success: true, output: validated };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Validation failed' };
  }
}

export async function runBrandDnaSuggestion(
  currentDna: Record<string, unknown>,
  sourcePack?: Record<string, unknown>,
  provider?: BaseProvider
): Promise<{ success: boolean; output?: BrandDnaSuggestionOutput; error?: string }> {
  const p = provider ?? getProvider();
  const prompt = buildBrandDnaSuggestionPrompt(currentDna, sourcePack);
  const response = await p.generateStructured(prompt, 'You are a brand consultant.', '', { maxTokens: 4000, temperature: 0.7 });

  if (response.error) {
    return { success: false, error: response.error };
  }

  try {
    const parsed = JSON.parse(response.text) as Record<string, unknown>;
    const validated = brandDnaSuggestionOutputSchema.parse(parsed);
    return { success: true, output: validated };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Validation failed' };
  }
}