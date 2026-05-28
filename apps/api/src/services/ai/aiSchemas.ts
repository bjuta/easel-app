import { z } from 'zod';

// ── Campaign Plan Output ─────────────────────────────────────────────

export const campaignPlanOutputSchema = z.object({
  audience: z.array(z.string()),
  positioning: z.string(),
  usps: z.array(z.string()),
  proof_points: z.array(z.string()),
  message_hierarchy: z.array(z.string()),
  cta_options: z.array(
    z.object({
      label: z.string(),
      intent: z.string(),
      risk: z.string().optional(),
    })
  ),
  format_strategy: z.array(
    z.object({
      format: z.string(),
      rationale: z.string(),
    })
  ),
  source_pack_requirements: z.array(z.string()),
  risks: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});

export type CampaignPlanOutput = z.infer<typeof campaignPlanOutputSchema>;

// ── Source Pack Enrichment Output ────────────────────────────────────

export const sourcePackEnrichmentOutputSchema = z.object({
  cta_candidates: z.array(
    z.object({
      text: z.string(),
      intent: z.string(),
      confidence: z.number().min(0).max(1),
    })
  ),
  proof_points: z.array(
    z.object({
      text: z.string(),
      evidence: z.string(),
      confidence: z.number().min(0).max(1),
    })
  ),
  suggested_messages: z.array(
    z.object({
      channel: z.string(),
      text: z.string(),
      rationale: z.string(),
    })
  ),
  risks: z.array(z.string()),
  source_confidence: z.number().min(0).max(1),
});

export type SourcePackEnrichmentOutput = z.infer<typeof sourcePackEnrichmentOutputSchema>;

// ── Specimen Extraction Output ───────────────────────────────────────

export const specimenExtractionOutputSchema = z.object({
  proposed_reference_school: z.string(),
  proposed_atoms: z.record(z.array(z.string())),
  rationale: z.string(),
  counterexample_risks: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  requires_curator_review: z.literal(true),
});

export type SpecimenExtractionOutput = z.infer<typeof specimenExtractionOutputSchema>;

// ── Brand DNA Suggestion Output ──────────────────────────────────────

export const brandDnaSuggestionOutputSchema = z.object({
  suggested_patch: z.record(z.unknown()),
  evidence: z.array(z.string()),
  expected_effect: z.string(),
  risk: z.string(),
  confidence: z.number().min(0).max(1),
  requires_human_approval: z.literal(true),
});

export type BrandDnaSuggestionOutput = z.infer<typeof brandDnaSuggestionOutputSchema>;

// ── Job Input Schemas ────────────────────────────────────────────────

export const createJobBodySchema = z.object({
  organizationId: z.string().uuid(),
  jobType: z.enum([
    'campaign_plan',
    'source_pack_enrichment',
    'specimen_extraction',
    'brand_dna_suggestion',
    'image_generation',
  ]),
  input: z.record(z.unknown()),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});

export type CreateJobBody = z.infer<typeof createJobBodySchema>;

export const campaignPlanInputSchema = z.object({
  organizationId: z.string().uuid(),
  brandDna: z.record(z.unknown()),
  sourcePack: z.record(z.unknown()).optional(),
  userRequest: z.string().min(1),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});

export const sourcePackEnrichmentInputSchema = z.object({
  organizationId: z.string().uuid(),
  sourcePackId: z.string().uuid(),
  sourcePackContent: z.record(z.unknown()),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});

export const specimenExtractionInputSchema = z.object({
  organizationId: z.string().uuid(),
  specimenId: z.string().uuid(),
  specimenData: z.record(z.unknown()),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});

export const brandDnaSuggestionInputSchema = z.object({
  organizationId: z.string().uuid(),
  brandId: z.string().uuid(),
  currentDna: z.record(z.unknown()),
  sourcePackId: z.string().uuid().optional(),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});

// ── Unified output wrapper for any AI task ───────────────────────────

export const aiOutputSchema = z.union([
  campaignPlanOutputSchema,
  sourcePackEnrichmentOutputSchema,
  specimenExtractionOutputSchema,
  brandDnaSuggestionOutputSchema,
]);

export type AiOutput = z.infer<typeof aiOutputSchema>;