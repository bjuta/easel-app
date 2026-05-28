import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { hasOrganizationAccess, isProductAdmin } from '../../services/authz.js';
import { getProvider } from '../../services/ai/providers/index.js';
import {
  createAiJob,
  getAiJob,
  listAiJobsByOrganization,
  listArtifactsByJob,
  updateArtifactReviewStatus,
} from '../../services/ai/aiJobService.js';
import {
  runAiJob,
  runCampaignPlan,
  runSourcePackEnrichment,
  runSpecimenExtraction,
  runBrandDnaSuggestion,
} from '../../services/ai/aiGateway.js';
import {
  createJobBodySchema,
  campaignPlanInputSchema,
  sourcePackEnrichmentInputSchema,
  specimenExtractionInputSchema,
  brandDnaSuggestionInputSchema,
} from '../../services/ai/aiSchemas.js';
import { singleSuccess, singleFailure, listSuccess, mutationSuccess } from '../../utils/api-response.js';

const idParamSchema = z.object({ id: z.string().uuid() });

export async function registerAiRoutes(app: FastifyInstance): Promise<void> {
  // ── Jobs ───────────────────────────────────────────────────────────

  app.post('/v1/ai/jobs', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const parsed = createJobBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return singleFailure(reply, parsed.error.message, 400);
    }

    const { organizationId, jobType, input, preferredProvider, preferredModel } = parsed.data;

    if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, organizationId))) {
      return singleFailure(reply, 'Forbidden.', 403);
    }

    const provider = getProvider(preferredProvider);
    const job = await createAiJob({
      organizationId,
      createdByUserId: req.user.userId,
      jobType,
      providerKey: preferredProvider ?? provider.name,
      modelKey: preferredModel ?? provider.model,
      inputJson: input,
      sourcePackId: (input.sourcePackId as string) ?? null,
      specimenId: (input.specimenId as string) ?? null,
      assetId: null,
      brandId: (input.brandId as string) ?? null,
    });

    // Fire-and-forget the actual AI work so the client gets the job ID immediately
    void runAiJob(job.id, jobType, input, provider, req.user.userId, organizationId);

    return singleSuccess(reply, { jobId: job.id, status: job.status });
  });

  app.get('/v1/ai/jobs/:id', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) {
      return singleFailure(reply, p.error.message, 400);
    }

    const job = await getAiJob(p.data.id);
    if (!job) {
      return singleFailure(reply, 'Job not found.');
    }

    if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, job.organizationId))) {
      return singleFailure(reply, 'Forbidden.', 403);
    }

    return singleSuccess(reply, job);
  });

  app.get('/v1/ai/jobs', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const q = z.object({ organizationId: z.string().uuid().optional(), limit: z.coerce.number().int().min(1).max(100).optional() }).safeParse(req.query);
    if (!q.success) {
      return singleFailure(reply, q.error.message, 400);
    }

    const orgId = q.data.organizationId;
    if (orgId && !isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, orgId))) {
      return singleFailure(reply, 'Forbidden.', 403);
    }

    if (!orgId) {
      return singleFailure(reply, 'organizationId is required.', 400);
    }

    const jobs = await listAiJobsByOrganization(orgId, q.data.limit ?? 50);
    return listSuccess(reply, jobs);
  });

  // ── Campaign Plan ────────────────────────────────────────────────

  app.post('/v1/ai/campaigns/plan', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const parsed = campaignPlanInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return singleFailure(reply, parsed.error.message, 400);
    }

    const { organizationId, brandDna, sourcePack, userRequest, preferredProvider, preferredModel } = parsed.data;

    if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, organizationId))) {
      return singleFailure(reply, 'Forbidden.', 403);
    }

    const provider = getProvider(preferredProvider);
    const result = await runCampaignPlan(brandDna, sourcePack, userRequest, provider);

    if (!result.success) {
      return singleFailure(reply, result.error ?? 'Campaign plan failed.', 500);
    }

    return singleSuccess(reply, result.output);
  });

  // ── Source Pack Enrichment ───────────────────────────────────────

  app.post('/v1/ai/source-packs/enrich', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const parsed = sourcePackEnrichmentInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return singleFailure(reply, parsed.error.message, 400);
    }

    const { organizationId, sourcePackId, sourcePackContent, preferredProvider, preferredModel } = parsed.data;

    if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, organizationId))) {
      return singleFailure(reply, 'Forbidden.', 403);
    }

    const provider = getProvider(preferredProvider);
    const result = await runSourcePackEnrichment(sourcePackContent, provider);

    if (!result.success) {
      return singleFailure(reply, result.error ?? 'Source pack enrichment failed.', 500);
    }

    return singleSuccess(reply, result.output);
  });

  // ── Specimen Extraction ──────────────────────────────────────────

  app.post('/v1/ai/specimens/extract', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const parsed = specimenExtractionInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return singleFailure(reply, parsed.error.message, 400);
    }

    const { organizationId, specimenId, specimenData, preferredProvider, preferredModel } = parsed.data;

    if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, organizationId))) {
      return singleFailure(reply, 'Forbidden.', 403);
    }

    const provider = getProvider(preferredProvider);
    const result = await runSpecimenExtraction(specimenData, provider);

    if (!result.success) {
      return singleFailure(reply, result.error ?? 'Specimen extraction failed.', 500);
    }

    // Create a job artifact for review
    const job = await createAiJob({
      organizationId,
      createdByUserId: req.user.userId,
      jobType: 'specimen_extraction',
      providerKey: provider.name,
      modelKey: provider.model,
      inputJson: { specimenId, specimenData },
      sourcePackId: null,
      specimenId,
      assetId: null,
      brandId: null,
    });

    return singleSuccess(reply, {
      jobId: job.id,
      ...result.output,
      reviewStatus: 'needs_review',
    });
  });

  // ── Brand DNA Suggestion ─────────────────────────────────────────

  app.post('/v1/ai/brand-dna/suggest', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const parsed = brandDnaSuggestionInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return singleFailure(reply, parsed.error.message, 400);
    }

    const { organizationId, brandId, currentDna, sourcePackId, preferredProvider, preferredModel } = parsed.data;

    if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, organizationId))) {
      return singleFailure(reply, 'Forbidden.', 403);
    }

    const provider = getProvider(preferredProvider);
    const result = await runBrandDnaSuggestion(currentDna, undefined, provider);

    if (!result.success) {
      return singleFailure(reply, result.error ?? 'Brand DNA suggestion failed.', 500);
    }

    // Create a job artifact for review
    const job = await createAiJob({
      organizationId,
      createdByUserId: req.user.userId,
      jobType: 'brand_dna_suggestion',
      providerKey: provider.name,
      modelKey: provider.model,
      inputJson: { brandId, currentDna, sourcePackId },
      sourcePackId: sourcePackId ?? null,
      specimenId: null,
      assetId: null,
      brandId,
    });

    return singleSuccess(reply, {
      jobId: job.id,
      ...result.output,
      reviewStatus: 'needs_review',
    });
  });

  // ── Image Generation (Stub) ─────────────────────────────────────

  app.post('/v1/ai/images/generate', async (req, reply) => {
    return singleFailure(reply, 'Image generation is not configured.', 503);
  });

  // ── Artifacts ────────────────────────────────────────────────────

  app.get('/v1/ai/jobs/:id/artifacts', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) {
      return singleFailure(reply, p.error.message, 400);
    }

    const job = await getAiJob(p.data.id);
    if (!job) {
      return singleFailure(reply, 'Job not found.');
    }

    if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, job.organizationId))) {
      return singleFailure(reply, 'Forbidden.', 403);
    }

    const artifacts = await listArtifactsByJob(p.data.id);
    return listSuccess(reply, artifacts);
  });

  app.patch('/v1/ai/artifacts/:id/review', async (req, reply) => {
    if (!req.user?.userId) {
      return singleFailure(reply, 'Authentication required.', 401);
    }

    const p = idParamSchema.safeParse(req.params);
    const b = z.object({ reviewStatus: z.enum(['needs_review', 'approved', 'rejected']) }).safeParse(req.body);
    if (!p.success || !b.success) {
      return singleFailure(reply, 'Invalid request.', 400);
    }

    const updated = await updateArtifactReviewStatus(p.data.id, b.data.reviewStatus);
    if (!updated) {
      return singleFailure(reply, 'Artifact not found.');
    }

    return singleSuccess(reply, updated);
  });
}