import { FastifyInstance } from "fastify";
import { z } from "zod";
import { getWave1Repositories } from "../../repositories/index.js";
import {
  listFailure,
  listSuccess,
  mutationSuccess,
  singleFailure,
  singleSuccess,
} from "../../utils/api-response.js";
import {
  hasOrganizationAccess,
  isProductAdmin,
} from "../../services/authz.js";
import { randomUUID } from "node:crypto";
import { uploadResearchPack } from "../../services/artDirection/researchPackUploader.js";
import { mapResearchPack } from "../../services/artDirection/researchPackMapper.js";
import { activateResearchPack, deactivateResearchPack, activateReviewItem, deactivateReviewItem, runPlaygroundPrompt } from "../../services/artDirection/activationService.js";
import {
  generateBrandDesignSystem,
  getSourceKnowledgeUsed,
  type GeneratorRepos,
} from "../../services/ai/brandDesignSystemGenerator.js";
import {
  brandDesignSystemGenerationInputSchema,
} from "../../services/ai/brandDesignSystemSchemas.js";
import {
  promoteTemplateFamilyDraft,
  activatePromotedTemplateFamily,
  deactivatePromotedTemplateFamily,
  listPromotedTemplateFamilies,
  getPromotedTemplateFamily,
} from "../../services/artDirection/promotionService.js";
import {
  templateFamilyGenerationInputSchema,
} from "../../services/ai/templateFamilySchemas.js";
import {
  generateTemplateFamilies,
  getTemplateFamilyDrafts,
  getTemplateFamilyDraft,
  updateDraftStatus,
} from "../../services/ai/templateFamilyGenerator.js";
import {
  renderTemplateFamilyPreview,
  validateRenderPreviewInput,
} from "../../services/ai/canvasBlueprintRenderer.js";
import {
  checkCanvasDocument,
  validateCanvasQaInput,
} from "../../services/ai/canvasRuleChecker.js";

// ─── Schemas ───────────────────────────────────────────────────

const idParamSchema = z.object({ id: z.string().min(1) });
const listQuerySchema = z.object({
  organizationId: z.string().min(1).optional(),
  limit: z.coerce.number().int().positive().optional(),
  offset: z.coerce.number().int().min(0).optional(),
  status: z.string().optional(),
  reviewStatus: z.string().optional(),
});

const promotedFamilyListQuerySchema = z.object({
  organizationId: z.string().min(1).optional(),
  limit: z.coerce.number().int().positive().optional(),
  offset: z.coerce.number().int().min(0).optional(),
  status: z.string().optional(),
});

const createBrandDesignSystemSchema = z.object({
  organizationId: z.string().min(1),
  brandId: z.string().min(1),
  name: z.string().min(1),
  brandSummary: z.record(z.unknown()).optional(),
  artDirectionDna: z.record(z.unknown()).optional(),
  tokens: z.record(z.unknown()).optional(),
  compositionRules: z.record(z.unknown()).optional(),
  surfaceRules: z.record(z.unknown()).optional(),
  ctaSystem: z.record(z.unknown()).optional(),
  qualityGates: z.record(z.unknown()).optional(),
  templateBriefs: z.array(z.record(z.unknown())).optional(),
});

const updateBrandDesignSystemSchema = z
  .object({
    name: z.string().min(1).optional(),
    brandSummary: z.record(z.unknown()).optional(),
    artDirectionDna: z.record(z.unknown()).optional(),
    tokens: z.record(z.unknown()).optional(),
    compositionRules: z.record(z.unknown()).optional(),
    surfaceRules: z.record(z.unknown()).optional(),
    ctaSystem: z.record(z.unknown()).optional(),
    qualityGates: z.record(z.unknown()).optional(),
    templateBriefs: z.array(z.record(z.unknown())).optional(),
    reviewNotes: z.string().optional(),
  })
  .catchall(z.unknown());

const reviewActionSchema = z.object({
  action: z.enum(["approve", "reject", "request_changes"]),
  notes: z.string().optional(),
});

const createResearchPackSchema = z.object({
  organizationId: z.string().min(1),
  name: z.string().min(1),
  version: z.string().optional(),
  filePath: z.string().optional(),
});

const updateResearchPackSchema = z.object({
  status: z.enum(["uploaded", "imported", "mapped", "reviewed", "approved", "activated", "validation_failed"]).optional(),
  reviewStatus: z.enum(["pending", "in_review", "approved", "rejected"]).optional(),
  validationReport: z.record(z.unknown()).optional(),
  mappingReport: z.record(z.unknown()).optional(),
  numReferenceSchools: z.number().int().optional(),
  numSpecimens: z.number().int().optional(),
  numSurfaces: z.number().int().optional(),
});

const updateReviewSchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "needs_changes"]).optional(),
  reviewNotes: z.string().optional(),
  confidence: z.number().optional(),
  riskLevel: z.enum(["low", "medium", "high"]).optional(),
});

const mapPackSchema = z.object({
  dryRun: z.boolean().optional(),
  skipExistingKeys: z.boolean().optional(),
});

const activatePackSchema = z.object({
  replaceExisting: z.boolean().optional(),
});

const knowledgeQuerySchema = z.object({
  organizationId: z.string().min(1).optional(),
  type: z.string().optional(),
  status: z.string().optional(),
  limit: z.coerce.number().int().positive().optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

const templateFamilyGenerateSchema = z.object({
  organizationId: z.string().min(1),
  brandId: z.string().min(1),
  brandDesignSystemId: z.string().min(1),
  selectedTemplateBriefIds: z.array(z.string()).optional(),
  selectedSurfaces: z.array(z.string()).optional(),
  selectedIntents: z.array(z.string()).optional(),
  formatTargets: z.array(z.string()).optional(),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
});

const templateFamilyDraftUpdateSchema = z.object({
  status: z.enum(["draft", "needs_review", "approved", "rejected", "archived"]).optional(),
  reviewStatus: z.enum(["draft", "needs_review", "approved", "rejected", "archived"]).optional(),
  reviewNotes: z.string().optional(),
});

// ─── Helpers ───────────────────────────────────────────────────

function requireAuth(
  req: { user?: { userId: string } | null },
  reply: { code: (n: number) => void }
) {
  if (!req.user?.userId) {
    reply.code(401);
    return { ok: false, error: "Authentication required.", user: null };
  }
  return { ok: true, userId: req.user.userId, user: req.user };
}

async function requireOrgAccess(
  user: { userId: string; globalRole: string | null } | null,
  organizationId: string,
  reply: { code: (n: number) => void }
) {
  if (!user) {
    reply.code(401);
    return { ok: false, error: "Authentication required." };
  }
  if (isProductAdmin(user)) {
    return { ok: true };
  }
  const allowed = await hasOrganizationAccess(user.userId, organizationId);
  if (!allowed) {
    reply.code(403);
    return { ok: false, error: "Forbidden." };
  }
  return { ok: true };
}

async function requireProductAdmin(
  user: { userId: string; globalRole: string | null } | null,
  reply: { code: (n: number) => void }
) {
  if (!user) {
    reply.code(401);
    return { ok: false, error: "Authentication required." };
  }
  if (!isProductAdmin(user)) {
    reply.code(403);
    return { ok: false, error: "Product admin access required." };
  }
  return { ok: true };
}

// ─── Routes ────────────────────────────────────────────────────

export async function registerArtDirectionRoutes(
  app: FastifyInstance
): Promise<void> {
  const repos = await getWave1Repositories();

  // ── Brand Design Systems ──

  app.get("/v1/art-direction/brand-design-systems", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.brandDesignSystems.list({
      ...q.data,
      organizationId: orgId,
    });
    return listSuccess(reply, data, count);
  });

  app.post("/v1/art-direction/brand-design-systems", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const b = createBrandDesignSystemSchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);

    const access = await requireOrgAccess(
      auth.user!,
      b.data.organizationId,
      reply
    );
    if (!access.ok) return singleFailure(reply, access.error, 403);

    const created = await repos.brandDesignSystems.create({
      organizationId: b.data.organizationId,
      brandId: b.data.brandId,
      name: b.data.name,
      version: "1.0",
      status: "draft",
      confidence: 0.75,
      brandSummary: b.data.brandSummary ?? {},
      artDirectionDna: b.data.artDirectionDna ?? {},
      tokens: b.data.tokens ?? {},
      compositionRules: b.data.compositionRules ?? {},
      surfaceRules: b.data.surfaceRules ?? {},
      ctaSystem: b.data.ctaSystem ?? {},
      qualityGates: b.data.qualityGates ?? {},
      templateBriefs: b.data.templateBriefs ?? [],
      templateBriefsStatus: {},
      reviewNotes: null,
    });
    return singleSuccess(reply, created);
  });

  // ── Generate Brand Design System ──
  app.post("/v1/art-direction/brand-design-systems/generate", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const b = brandDesignSystemGenerationInputSchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);

    const access = await requireOrgAccess(auth.user!, b.data.organizationId, reply);
    if (!access.ok) return singleFailure(reply, access.error, 403);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const result = await generateBrandDesignSystem(
      {
        organizationId: b.data.organizationId,
        brandId: b.data.brandId,
        name: b.data.name,
        onboardingInput: b.data.onboardingInput,
        sourcePackIds: b.data.sourcePackIds,
        requiredSurfaces: b.data.requiredSurfaces,
        preferredReferenceSchools: b.data.preferredReferenceSchools,
        excludedReferenceSchools: b.data.excludedReferenceSchools,
        preferredProvider: b.data.preferredProvider,
        preferredModel: b.data.preferredModel,
      },
      {
        knowledgeRepos: {
          art_direction_constitutions: repos.artDirectionConstitutions,
          art_direction_taxonomies: repos.artDirectionTaxonomies,
          art_direction_reference_schools: repos.artDirectionRefSchools,
          art_direction_surface_systems: repos.artDirectionSurfaceSystems,
          art_direction_specimens: repos.artDirectionSpecimens,
          art_direction_schemas: repos.artDirectionSchemas,
          art_direction_examples: repos.artDirectionExamples,
        },
        brands: {
          get: async (id: string) => {
            const record = await repos.brands.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        sourcePacks: {
          get: async (id: string) => {
            const record = await repos.sourcePacks.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          list: async (filters?: Record<string, unknown>) => {
            const result = await repos.sourcePacks.list(filters);
            return {
              data: result.data as Record<string, unknown>[],
              count: result.count,
            };
          },
        },
        brandDesignSystems: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.brandDesignSystems.create(data);
            return record as Record<string, unknown>;
          },
          get: async (id: string) => {
            const record = await repos.brandDesignSystems.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.brandDesignSystems.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        artDirectionReviews: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.artDirectionReviews.create(data);
            return record as Record<string, unknown>;
          },
        },
      },
      auth.userId!
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Generation failed.", 400);
    }

    return singleSuccess(reply, {
      brandDesignSystemId: result.brandDesignSystemId,
      jobId: result.jobId,
      confidence: result.output?.confidence,
      requiresHumanApproval: true,
      missingSurfaces: result.output?.sourceKnowledgeUsed?.length ?? 0,
    });
  });

  app.get(
    "/v1/art-direction/brand-design-systems/:id",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);

      const item = await repos.brandDesignSystems.get(p.data.id);
      if (!item)
        return singleFailure(reply, "Brand design system not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      return singleSuccess(reply, item);
    }
  );

  // ── Source Knowledge Used ──
  app.get(
    "/v1/art-direction/brand-design-systems/:id/source-knowledge",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);

      const item = await repos.brandDesignSystems.get(p.data.id);
      if (!item)
        return singleFailure(reply, "Brand design system not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      const result = await getSourceKnowledgeUsed(p.data.id, {
        get: async (id: string) => {
          const record = await repos.brandDesignSystems.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        create: async (data: Record<string, unknown>) => {
          const record = await repos.brandDesignSystems.create(data);
          return record as Record<string, unknown>;
        },
        update: async (id: string, patch: Record<string, unknown>) => {
          const record = await repos.brandDesignSystems.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
      });

      if (!result.success) {
        return singleFailure(reply, result.error || "Failed to load source knowledge.", 400);
      }

      return singleSuccess(reply, result.sourceKnowledge);
    }
  );

  app.patch(
    "/v1/art-direction/brand-design-systems/:id",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      const b = updateBrandDesignSystemSchema.safeParse(req.body);
      if (!p.success || !b.success)
        return singleFailure(reply, "Invalid request.", 400);

      const item = await repos.brandDesignSystems.get(p.data.id);
      if (!item)
        return singleFailure(reply, "Brand design system not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      const updated = await repos.brandDesignSystems.update(p.data.id, b.data);
      return updated
        ? singleSuccess(reply, updated)
        : singleFailure(reply, "Brand design system not found.");
    }
  );

  app.post(
    "/v1/art-direction/brand-design-systems/:id/submit-review",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);

      const item = await repos.brandDesignSystems.get(p.data.id);
      if (!item)
        return singleFailure(reply, "Brand design system not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      if (item.status !== "draft") {
        return singleFailure(
          reply,
          "Only draft systems can be submitted for review.",
          400
        );
      }

      const updated = await repos.brandDesignSystems.update(p.data.id, {
        status: "needs_review",
      });
      return updated
        ? singleSuccess(reply, updated)
        : singleFailure(reply, "Brand design system not found.");
    }
  );

  app.post(
    "/v1/art-direction/brand-design-systems/:id/approve",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);

      const item = await repos.brandDesignSystems.get(p.data.id);
      if (!item)
        return singleFailure(reply, "Brand design system not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      if (item.status !== "needs_review") {
        return singleFailure(
          reply,
          "Only systems in review can be approved.",
          400
        );
      }

      const updated = await repos.brandDesignSystems.update(p.data.id, {
        status: "approved",
      });
      return updated
        ? singleSuccess(reply, updated)
        : singleFailure(reply, "Brand design system not found.");
    }
  );

  app.post(
    "/v1/art-direction/brand-design-systems/:id/reject",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);

      const item = await repos.brandDesignSystems.get(p.data.id);
      if (!item)
        return singleFailure(reply, "Brand design system not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      if (item.status !== "needs_review") {
        return singleFailure(
          reply,
          "Only systems in review can be rejected.",
          400
        );
      }

      const updated = await repos.brandDesignSystems.update(p.data.id, {
        status: "rejected",
      });
      return updated
        ? singleSuccess(reply, updated)
        : singleFailure(reply, "Brand design system not found.");
    }
  );

  // ── Request Changes ──
  app.post(
    "/v1/art-direction/brand-design-systems/:id/request-changes",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      const b = z.object({ notes: z.string().optional() }).safeParse(req.body || {});
      if (!p.success || !b.success)
        return singleFailure(reply, "Invalid request.", 400);

      const item = await repos.brandDesignSystems.get(p.data.id);
      if (!item)
        return singleFailure(reply, "Brand design system not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      if (item.status !== "needs_review") {
        return singleFailure(
          reply,
          "Only systems in review can have changes requested.",
          400
        );
      }

      const updated = await repos.brandDesignSystems.update(p.data.id, {
        status: "draft",
        reviewNotes: b.data.notes || item.reviewNotes,
      });
      return updated
        ? singleSuccess(reply, updated)
        : singleFailure(reply, "Brand design system not found.");
    }
  );

  // ── Template Family Generation ──
  app.post("/v1/art-direction/template-families/generate", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const b = templateFamilyGenerateSchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);

    const access = await requireOrgAccess(auth.user!, b.data.organizationId, reply);
    if (!access.ok) return singleFailure(reply, access.error, 403);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const result = await generateTemplateFamilies(
      {
        organizationId: b.data.organizationId,
        brandId: b.data.brandId,
        brandDesignSystemId: b.data.brandDesignSystemId,
        selectedTemplateBriefIds: b.data.selectedTemplateBriefIds,
        selectedSurfaces: b.data.selectedSurfaces,
        selectedIntents: b.data.selectedIntents,
        formatTargets: b.data.formatTargets,
        preferredProvider: b.data.preferredProvider,
        preferredModel: b.data.preferredModel,
      },
      {
        brandDesignSystems: {
          get: async (id: string) => {
            const record = await repos.brandDesignSystems.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        templateFamilyDrafts: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.templateFamilyDrafts.create(data);
            return record as Record<string, unknown>;
          },
          get: async (id: string) => {
            const record = await repos.templateFamilyDrafts.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.templateFamilyDrafts.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
          list: async (filters?: Record<string, unknown>) => {
            const result = await repos.templateFamilyDrafts.list(filters);
            return {
              data: result.data as Record<string, unknown>[],
              count: result.count,
            };
          },
        },
      },
      auth.userId!
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Generation failed.", 400);
    }

    return singleSuccess(reply, {
      templateFamilyDraftIds: result.templateFamilyDraftIds,
      jobId: result.jobId,
      draftCount: result.templateFamilyDraftIds?.length ?? 0,
      confidence: result.output?.confidence,
      requiresHumanApproval: true,
    });
  });

  // ── Template Family Drafts List ──
  app.get("/v1/art-direction/template-family-drafts", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await getTemplateFamilyDrafts(
      orgId || '',
      undefined,
      {
        create: async (data: Record<string, unknown>) => {
          const record = await repos.templateFamilyDrafts.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id: string) => {
          const record = await repos.templateFamilyDrafts.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id: string, patch: Record<string, unknown>) => {
          const record = await repos.templateFamilyDrafts.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters?: Record<string, unknown>) => {
          const result = await repos.templateFamilyDrafts.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      q.data.limit,
      q.data.offset
    );
    return listSuccess(reply, data, count);
  });

  // ── Template Family Draft Detail ──
  app.get("/v1/art-direction/template-family-drafts/:id", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.templateFamilyDrafts.get(p.data.id);
    if (!item) return singleFailure(reply, "Template family draft not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, item.organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    return singleSuccess(reply, item);
  });

  // ── Template Family Draft Submit Review ──
  app.post("/v1/art-direction/template-family-drafts/:id/submit-review", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.templateFamilyDrafts.get(p.data.id);
    if (!item) return singleFailure(reply, "Template family draft not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, item.organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    if (item.status !== "draft") {
      return singleFailure(reply, "Only draft drafts can be submitted for review.", 400);
    }

    const updated = await repos.templateFamilyDrafts.update(p.data.id, { status: "needs_review", reviewStatus: "needs_review" });
    return updated ? singleSuccess(reply, updated) : singleFailure(reply, "Draft not found.");
  });

  // ── Template Family Draft Approve ──
  app.post("/v1/art-direction/template-family-drafts/:id/approve", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.templateFamilyDrafts.get(p.data.id);
    if (!item) return singleFailure(reply, "Template family draft not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, item.organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    if (item.status !== "needs_review") {
      return singleFailure(reply, "Only drafts in review can be approved.", 400);
    }

    const updated = await repos.templateFamilyDrafts.update(p.data.id, { status: "approved", reviewStatus: "approved" });
    return updated ? singleSuccess(reply, updated) : singleFailure(reply, "Draft not found.");
  });

  // ── Template Family Draft Reject ──
  app.post("/v1/art-direction/template-family-drafts/:id/reject", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.templateFamilyDrafts.get(p.data.id);
    if (!item) return singleFailure(reply, "Template family draft not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, item.organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    if (item.status !== "needs_review") {
      return singleFailure(reply, "Only drafts in review can be rejected.", 400);
    }

    const updated = await repos.templateFamilyDrafts.update(p.data.id, { status: "rejected", reviewStatus: "rejected" });
    return updated ? singleSuccess(reply, updated) : singleFailure(reply, "Draft not found.");
  });

  // ── Template Family Draft Request Changes ──
  app.post("/v1/art-direction/template-family-drafts/:id/request-changes", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const b = z.object({ notes: z.string().optional() }).safeParse(req.body || {});
    if (!p.success || !b.success) return singleFailure(reply, "Invalid request.", 400);

    const item = await repos.templateFamilyDrafts.get(p.data.id);
    if (!item) return singleFailure(reply, "Template family draft not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, item.organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    if (item.status !== "needs_review") {
      return singleFailure(reply, "Only drafts in review can have changes requested.", 400);
    }

    const updated = await repos.templateFamilyDrafts.update(p.data.id, {
      status: "draft",
      reviewStatus: "draft",
      reviewNotes: b.data.notes || item.reviewNotes,
    });
    return updated ? singleSuccess(reply, updated) : singleFailure(reply, "Draft not found.");
  });

  // ── Template Family Draft Update ──
  app.patch("/v1/art-direction/template-family-drafts/:id", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const b = templateFamilyDraftUpdateSchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, "Invalid request.", 400);

    const item = await repos.templateFamilyDrafts.get(p.data.id);
    if (!item) return singleFailure(reply, "Template family draft not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, item.organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const updated = await repos.templateFamilyDrafts.update(p.data.id, b.data);
    return updated ? singleSuccess(reply, updated) : singleFailure(reply, "Draft not found.");
  });

  // ── Promote Template Family Draft ──
  app.post("/v1/art-direction/template-family-drafts/:id/promote", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    const b = z.object({ replaceExisting: z.boolean().optional() }).safeParse(req.body || {});
    if (!p.success || !b.success) return singleFailure(reply, "Invalid request.", 400);

    const item = await repos.templateFamilyDrafts.get(p.data.id);
    if (!item) return singleFailure(reply, "Template family draft not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(item.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await promoteTemplateFamilyDraft(
      {
        draftId: p.data.id,
        userId: auth.userId!,
        replaceExisting: b.data.replaceExisting,
      },
      {
        promotedTemplateFamilies: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.promotedTemplateFamilies.create(data);
            return record as Record<string, unknown>;
          },
          get: async (id: string) => {
            const record = await repos.promotedTemplateFamilies.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.promotedTemplateFamilies.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
          list: async (filters?: Record<string, unknown>) => {
            const result = await repos.promotedTemplateFamilies.list(filters);
            return {
              data: result.data as Record<string, unknown>[],
              count: result.count,
            };
          },
        },
        templateFamilyDrafts: {
          get: async (id: string) => {
            const record = await repos.templateFamilyDrafts.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.templateFamilyDrafts.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        brandDesignSystems: {
          get: async (id: string) => {
            const record = await repos.brandDesignSystems.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
      }
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Promotion failed.", 400);
    }

    return singleSuccess(reply, {
      promotedTemplateFamilyId: result.promotedTemplateFamilyId,
      skipped: result.skipped,
      conflict: result.conflict,
      conflictReport: result.conflictReport,
      activationLog: result.activationLog,
    });
  });

  // ── Activate Promoted Template Family ──
  app.post("/v1/art-direction/template-families/:id/activate", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.promotedTemplateFamilies.get(p.data.id);
    if (!item) return singleFailure(reply, "Promoted template family not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(item.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await activatePromotedTemplateFamily(
      p.data.id,
      auth.userId!,
      {
        promotedTemplateFamilies: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.promotedTemplateFamilies.create(data);
            return record as Record<string, unknown>;
          },
          get: async (id: string) => {
            const record = await repos.promotedTemplateFamilies.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.promotedTemplateFamilies.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
          list: async (filters?: Record<string, unknown>) => {
            const result = await repos.promotedTemplateFamilies.list(filters);
            return {
              data: result.data as Record<string, unknown>[],
              count: result.count,
            };
          },
        },
        templateFamilyDrafts: {
          get: async (id: string) => {
            const record = await repos.templateFamilyDrafts.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.templateFamilyDrafts.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        brandDesignSystems: {
          get: async (id: string) => {
            const record = await repos.brandDesignSystems.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
      }
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Activation failed.", 400);
    }

    return singleSuccess(reply, result);
  });

  // ── Deactivate Promoted Template Family ──
  app.post("/v1/art-direction/template-families/:id/deactivate", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.promotedTemplateFamilies.get(p.data.id);
    if (!item) return singleFailure(reply, "Promoted template family not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(item.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await deactivatePromotedTemplateFamily(
      p.data.id,
      auth.userId!,
      {
        promotedTemplateFamilies: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.promotedTemplateFamilies.create(data);
            return record as Record<string, unknown>;
          },
          get: async (id: string) => {
            const record = await repos.promotedTemplateFamilies.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.promotedTemplateFamilies.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
          list: async (filters?: Record<string, unknown>) => {
            const result = await repos.promotedTemplateFamilies.list(filters);
            return {
              data: result.data as Record<string, unknown>[],
              count: result.count,
            };
          },
        },
        templateFamilyDrafts: {
          get: async (id: string) => {
            const record = await repos.templateFamilyDrafts.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.templateFamilyDrafts.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        brandDesignSystems: {
          get: async (id: string) => {
            const record = await repos.brandDesignSystems.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
      }
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Deactivation failed.", 400);
    }

    return singleSuccess(reply, result);
  });

  // ── Render Preview ──
  app.post("/v1/art-direction/template-families/:id/render-preview", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const bodySchema = z.object({
      formatTarget: z.string().min(1),
      sampleContent: z.record(z.unknown()).optional(),
      renderMode: z.enum(['wireframe', 'styled_preview']).default('styled_preview'),
      includeQa: z.boolean().optional(),
      checkMode: z.enum(['advisory', 'strict']).optional(),
    });
    const bodyParsed = bodySchema.safeParse(req.body);
    if (!p.success || !bodyParsed.success) return singleFailure(reply, p.success ? bodyParsed.error.message : p.error.message, 400);

    const input = { formatTarget: bodyParsed.data.formatTarget, sampleContent: bodyParsed.data.sampleContent, renderMode: bodyParsed.data.renderMode };
    const includeQa = bodyParsed.data.includeQa ?? false;
    const checkMode = bodyParsed.data.checkMode || 'advisory';

    const item = await repos.promotedTemplateFamilies.get(p.data.id);
    if (!item) return singleFailure(reply, "Promoted template family not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(item.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await renderTemplateFamilyPreview(
      p.data.id,
      input,
      {
        promotedTemplateFamilies: {
          get: async (id: string) => {
            const record = await repos.promotedTemplateFamilies.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        brandDesignSystems: {
          get: async (id: string) => {
            const record = await repos.brandDesignSystems.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
      }
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Render failed.", 400);
    }

    // Optionally include QA results
    let qaOutput: Record<string, unknown> | null = null;
    if (includeQa && result.output?.canvasDocument && item.brandDesignSystemId) {
      const qaResult = await checkCanvasDocument(
        {
          organizationId: String(item.organizationId || ''),
          brandId: String(item.brandId || ''),
          brandDesignSystemId: String(item.brandDesignSystemId),
          templateFamilyId: p.data.id,
          surface: String(item.surface || ''),
          formatTarget: input.formatTarget,
          canvasDocument: result.output.canvasDocument as Record<string, unknown>,
          checkMode,
        },
        {
          brandDesignSystems: {
            get: async (id: string) => {
              const record = await repos.brandDesignSystems.get(id);
              return record ? (record as Record<string, unknown>) : null;
            },
          },
          promotedTemplateFamilies: {
            get: async (id: string) => {
              const record = await repos.promotedTemplateFamilies.get(id);
              return record ? (record as Record<string, unknown>) : null;
            },
          },
          canvasQaRuns: {
            create: async (data: Record<string, unknown>) => {
              const record = await repos.canvasQaRuns.create(data);
              return record as Record<string, unknown>;
            },
          },
        },
        auth.userId!
      );
      if (qaResult.success) qaOutput = qaResult.output as unknown as Record<string, unknown>;
    }

    return singleSuccess(reply, { ...result.output, qaResults: qaOutput });
  });

  // ── Canvas Document QA Check ──
  app.post("/v1/art-direction/canvas-documents/check", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const input = validateCanvasQaInput(req.body);
    if (!input.valid) return singleFailure(reply, input.error, 400);

    const access = await requireOrgAccess(auth.user!, input.data.organizationId, reply);
    if (!access.ok) return singleFailure(reply, access.error, 403);

    const result = await checkCanvasDocument(
      input.data,
      {
        brandDesignSystems: {
          get: async (id: string) => {
            const record = await repos.brandDesignSystems.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        promotedTemplateFamilies: {
          get: async (id: string) => {
            const record = await repos.promotedTemplateFamilies.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        canvasQaRuns: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.canvasQaRuns.create(data);
            return record as Record<string, unknown>;
          },
        },
      },
      auth.userId!
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "QA check failed.", 400);
    }

    return singleSuccess(reply, result.output);
  });

  // ── Promoted Template Families List ──
  app.get("/v1/art-direction/promoted-template-families", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = promotedFamilyListQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await listPromotedTemplateFamilies(
      orgId || '',
      {
        promotedTemplateFamilies: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.promotedTemplateFamilies.create(data);
            return record as Record<string, unknown>;
          },
          get: async (id: string) => {
            const record = await repos.promotedTemplateFamilies.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.promotedTemplateFamilies.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
          list: async (filters?: Record<string, unknown>) => {
            const result = await repos.promotedTemplateFamilies.list(filters);
            return {
              data: result.data as Record<string, unknown>[],
              count: result.count,
            };
          },
        },
      },
      q.data.limit,
      q.data.offset,
      q.data.status
    );
    return listSuccess(reply, data, count);
  });

  // ── Promoted Template Family Detail ──
  app.get("/v1/art-direction/promoted-template-families/:id", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.promotedTemplateFamilies.get(p.data.id);
    if (!item) return singleFailure(reply, "Promoted template family not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(item.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    return singleSuccess(reply, item);
  });

  // ── Research Packs ──

  app.get("/v1/art-direction/research-packs", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.researchPacks.list({
      ...q.data,
      organizationId: orgId,
    });
    return listSuccess(reply, data, count);
  });

  // ── Multipart ZIP Upload ──
  app.post("/v1/art-direction/research-packs/upload", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const parts = req.parts();
    let organizationId: string | null = null;
    let fileBuffer: Buffer | null = null;
    let originalFilename = "pack.zip";
    let contentType = "application/zip";

    for await (const part of parts) {
      if (part.type === "file") {
        const chunks: Buffer[] = [];
        for await (const chunk of part.file) {
          chunks.push(chunk as Buffer);
        }
        fileBuffer = Buffer.concat(chunks);
        originalFilename = part.filename || "pack.zip";
        contentType = part.mimetype || "application/zip";
      } else if (part.type === "field" && part.fieldname === "organizationId") {
        organizationId = (await part.value) as string;
      }
    }

    if (!organizationId) {
      return singleFailure(reply, "organizationId is required.", 400);
    }
    if (!fileBuffer || fileBuffer.length === 0) {
      return singleFailure(reply, "No file uploaded.", 400);
    }

    // Validate file extension
    if (!originalFilename.toLowerCase().endsWith(".zip")) {
      return singleFailure(reply, "Only .zip files are allowed.", 400);
    }

    const access = await requireOrgAccess(auth.user!, organizationId, reply);
    if (!access.ok) return singleFailure(reply, access.error, 403);

    const result = await uploadResearchPack(
      {
        organizationId,
        userId: auth.userId!,
        buffer: fileBuffer,
        originalFilename,
        contentType,
      },
      {
        researchPacks: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.researchPacks.create(data);
            return record as Record<string, unknown>;
          },
        },
        artDirectionReviews: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.artDirectionReviews.create(data);
            return record as Record<string, unknown>;
          },
        },
      }
    );

    return singleSuccess(reply, result);
  });

  app.post("/v1/art-direction/research-packs", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const b = createResearchPackSchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);

    const access = await requireOrgAccess(
      auth.user!,
      b.data.organizationId,
      reply
    );
    if (!access.ok) return singleFailure(reply, access.error, 403);

    const created = await repos.researchPacks.create({
      organizationId: b.data.organizationId,
      name: b.data.name,
      version: b.data.version || "1.0",
      status: "uploaded",
      reviewStatus: "pending",
      numReferenceSchools: 0,
      numSpecimens: 0,
      numSurfaces: 0,
      validationReport: {},
      filePath: b.data.filePath || null,
    });
    return singleSuccess(reply, created);
  });

  // ── Research Pack Map ──
  app.post(
    "/v1/art-direction/research-packs/:id/map",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const admin = await requireProductAdmin(auth.user!, reply);
      if (!admin.ok) return singleFailure(reply, admin.error, 403);

      const p = idParamSchema.safeParse(req.params);
      const b = mapPackSchema.safeParse(req.body || {});
      if (!p.success || !b.success)
        return singleFailure(reply, "Invalid request.", 400);

      const item = await repos.researchPacks.get(p.data.id);
      if (!item) return singleFailure(reply, "Research pack not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          String(item.organizationId),
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      const result = await mapResearchPack(
        p.data.id,
        auth.userId!,
        {
          researchPacks: {
            get: async (id: string) => {
              const record = await repos.researchPacks.get(id);
              return record ? (record as Record<string, unknown>) : null;
            },
            update: async (id: string, patch: Record<string, unknown>) => {
              const record = await repos.researchPacks.update(id, patch);
              return record ? (record as Record<string, unknown>) : null;
            },
          },
          artDirectionReviews: {
            create: async (data: Record<string, unknown>) => {
              const record = await repos.artDirectionReviews.create(data);
              return record as Record<string, unknown>;
            },
            list: async (filters?: Record<string, unknown>) => {
              const result = await repos.artDirectionReviews.list(filters);
              return {
                data: result.data as Record<string, unknown>[],
                count: result.count,
              };
            },
          },
        },
        {
          dryRun: b.data.dryRun,
          skipExistingKeys: b.data.skipExistingKeys,
        }
      );

      if (!result.success) {
        return singleFailure(reply, result.error || "Mapping failed.", 400);
      }

      return singleSuccess(reply, result);
    }
  );

  app.get(
    "/v1/art-direction/research-packs/:id/validation-report",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);

      const item = await repos.researchPacks.get(p.data.id);
      if (!item) return singleFailure(reply, "Research pack not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      const report = (item.validationReport as Record<string, unknown>) || {};
      return singleSuccess(reply, report);
    }
  );

  // ── Mapping Report ──
  app.get(
    "/v1/art-direction/research-packs/:id/mapping-report",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);

      const item = await repos.researchPacks.get(p.data.id);
      if (!item) return singleFailure(reply, "Research pack not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      const report = (item.mappingReport as Record<string, unknown>) || {};
      return singleSuccess(reply, report);
    }
  );

  app.patch(
    "/v1/art-direction/research-packs/:id",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      const b = updateResearchPackSchema.safeParse(req.body);
      if (!p.success || !b.success)
        return singleFailure(reply, "Invalid request.", 400);

      const item = await repos.researchPacks.get(p.data.id);
      if (!item) return singleFailure(reply, "Research pack not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      // ── Research Pack State Machine ──
      // uploaded → imported/mapped → reviewed → approved → activated
      // validation_failed → cannot advance
      // mapped → reviewed → approved → activated
      // Activation requires human approval.
      const requestedStatus = b.data.status;
      const currentStatus = item.status as string;
      if (requestedStatus) {
        const validTransitions: Record<string, string[]> = {
          uploaded: ["imported", "mapped", "validation_failed"],
          imported: ["mapped", "reviewed"],
          mapped: ["reviewed"],
          reviewed: ["approved", "rejected"],
          approved: ["activated"],
          activated: [],
          validation_failed: [],
        };
        const allowed = validTransitions[currentStatus] || [];
        if (!allowed.includes(requestedStatus)) {
          return singleFailure(
            reply,
            `Invalid status transition: ${currentStatus} → ${requestedStatus}.`,
            400
          );
        }

        // Enforce: activation requires no blocking errors and review items approved
        if (requestedStatus === "activated") {
          const report = (item.validationReport as Record<string, unknown>) || {};
          const blockingErrors = (report.blockingErrors as unknown[]) || [];
          if (blockingErrors.length > 0) {
            return singleFailure(
              reply,
              "Cannot activate: pack has unresolved blocking errors.",
              400
            );
          }
          if (item.reviewStatus !== "approved") {
            return singleFailure(
              reply,
              "Cannot activate: pack review status must be approved.",
              400
            );
          }
        }
      }

      const updated = await repos.researchPacks.update(p.data.id, b.data);
      return updated
        ? singleSuccess(reply, updated)
        : singleFailure(reply, "Research pack not found.");
    }
  );

  // ── Activate Research Pack ──
  app.post(
    "/v1/art-direction/research-packs/:id/activate",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const admin = await requireProductAdmin(auth.user!, reply);
      if (!admin.ok) return singleFailure(reply, admin.error, 403);

      const p = idParamSchema.safeParse(req.params);
      const b = activatePackSchema.safeParse(req.body || {});
      if (!p.success || !b.success)
        return singleFailure(reply, "Invalid request.", 400);

      const item = await repos.researchPacks.get(p.data.id);
      if (!item) return singleFailure(reply, "Research pack not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          String(item.organizationId),
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      const result = await activateResearchPack(
        p.data.id,
        auth.userId!,
        {
          researchPacks: {
            get: async (id: string) => {
              const record = await repos.researchPacks.get(id);
              return record ? (record as Record<string, unknown>) : null;
            },
            update: async (id: string, patch: Record<string, unknown>) => {
              const record = await repos.researchPacks.update(id, patch);
              return record ? (record as Record<string, unknown>) : null;
            },
          },
          artDirectionReviews: {
            list: async (filters?: Record<string, unknown>) => {
              const result = await repos.artDirectionReviews.list(filters);
              return {
                data: result.data as Record<string, unknown>[],
                count: result.count,
              };
            },
            get: async (id: string) => {
              const record = await repos.artDirectionReviews.get(id);
              return record ? (record as Record<string, unknown>) : null;
            },
          },
          activationLogs: {
            create: async (data: Record<string, unknown>) => {
              const record = await repos.activationLogs.create(data);
              return record as Record<string, unknown>;
            },
          },
          knowledgeRepos: {
            art_direction_constitutions: repos.artDirectionConstitutions,
            art_direction_taxonomies: repos.artDirectionTaxonomies,
            art_direction_reference_schools: repos.artDirectionRefSchools,
            art_direction_surface_systems: repos.artDirectionSurfaceSystems,
            art_direction_specimens: repos.artDirectionSpecimens,
            art_direction_schemas: repos.artDirectionSchemas,
            art_direction_examples: repos.artDirectionExamples,
          },
        },
        {
          replaceExisting: b.data.replaceExisting,
        }
      );

      if (!result.success) {
        return singleFailure(reply, result.error || "Activation failed.", 400);
      }

      return singleSuccess(reply, result);
    }
  );

  // ── Deactivate Research Pack ──
  app.post(
    "/v1/art-direction/research-packs/:id/deactivate",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const admin = await requireProductAdmin(auth.user!, reply);
      if (!admin.ok) return singleFailure(reply, admin.error, 403);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, "Invalid request.", 400);

      const item = await repos.researchPacks.get(p.data.id);
      if (!item) return singleFailure(reply, "Research pack not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          String(item.organizationId),
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      const result = await deactivateResearchPack(
        p.data.id,
        auth.userId!,
        {
          researchPacks: {
            get: async (id: string) => {
              const record = await repos.researchPacks.get(id);
              return record ? (record as Record<string, unknown>) : null;
            },
            update: async (id: string, patch: Record<string, unknown>) => {
              const record = await repos.researchPacks.update(id, patch);
              return record ? (record as Record<string, unknown>) : null;
            },
          },
          artDirectionReviews: {
            list: async (filters?: Record<string, unknown>) => {
              const result = await repos.artDirectionReviews.list(filters);
              return {
                data: result.data as Record<string, unknown>[],
                count: result.count,
              };
            },
            get: async (id: string) => {
              const record = await repos.artDirectionReviews.get(id);
              return record ? (record as Record<string, unknown>) : null;
            },
          },
          activationLogs: {
            create: async (data: Record<string, unknown>) => {
              const record = await repos.activationLogs.create(data);
              return record as Record<string, unknown>;
            },
          },
          knowledgeRepos: {
            art_direction_constitutions: repos.artDirectionConstitutions,
            art_direction_taxonomies: repos.artDirectionTaxonomies,
            art_direction_reference_schools: repos.artDirectionRefSchools,
            art_direction_surface_systems: repos.artDirectionSurfaceSystems,
            art_direction_specimens: repos.artDirectionSpecimens,
            art_direction_schemas: repos.artDirectionSchemas,
            art_direction_examples: repos.artDirectionExamples,
          },
        }
      );

      if (!result.success) {
        return singleFailure(reply, result.error || "Deactivation failed.", 400);
      }

      return singleSuccess(reply, result);
    }
  );

  // ── Activation Report ──
  app.get(
    "/v1/art-direction/research-packs/:id/activation-report",
    async (req, reply) => {
      const auth = requireAuth(req, reply);
      if (!auth.ok) return singleFailure(reply, auth.error, 401);

      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);

      const item = await repos.researchPacks.get(p.data.id);
      if (!item) return singleFailure(reply, "Research pack not found.");

      if (item.organizationId) {
        const access = await requireOrgAccess(
          auth.user!,
          item.organizationId,
          reply
        );
        if (!access.ok) return singleFailure(reply, access.error, 403);
      }

      const report = (item.activationReport as Record<string, unknown>) || {};
      return singleSuccess(reply, report);
    }
  );

  // ── Active Knowledge: Reference Schools ──
  app.get("/v1/art-direction/reference-schools", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = knowledgeQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.artDirectionRefSchools.list({
      organizationId: orgId,
      status: q.data.status,
      limit: q.data.limit,
      offset: q.data.offset,
    });
    return listSuccess(reply, data, count);
  });

  // ── Active Knowledge: Surface Systems ──
  app.get("/v1/art-direction/surface-systems", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = knowledgeQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.artDirectionSurfaceSystems.list({
      organizationId: orgId,
      status: q.data.status,
      limit: q.data.limit,
      offset: q.data.offset,
    });
    return listSuccess(reply, data, count);
  });

  // ── Active Knowledge: Taxonomies ──
  app.get("/v1/art-direction/taxonomies", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = knowledgeQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.artDirectionTaxonomies.list({
      organizationId: orgId,
      status: q.data.status,
      limit: q.data.limit,
      offset: q.data.offset,
    });
    return listSuccess(reply, data, count);
  });

  // ── Active Knowledge: Specimens ──
  app.get("/v1/art-direction/specimens", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = knowledgeQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.artDirectionSpecimens.list({
      organizationId: orgId,
      status: q.data.status,
      limit: q.data.limit,
      offset: q.data.offset,
    });
    return listSuccess(reply, data, count);
  });

  // ── Active Knowledge: Constitutions ──
  app.get("/v1/art-direction/constitutions", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = knowledgeQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.artDirectionConstitutions.list({
      organizationId: orgId,
      status: q.data.status,
      limit: q.data.limit,
      offset: q.data.offset,
    });
    return listSuccess(reply, data, count);
  });

  // ── Active Knowledge: Schemas ──
  app.get("/v1/art-direction/schemas", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = knowledgeQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.artDirectionSchemas.list({
      organizationId: orgId,
      status: q.data.status,
      limit: q.data.limit,
      offset: q.data.offset,
    });
    return listSuccess(reply, data, count);
  });

  // ── Active Knowledge: Examples ──
  app.get("/v1/art-direction/examples", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = knowledgeQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.artDirectionExamples.list({
      organizationId: orgId,
      status: q.data.status,
      limit: q.data.limit,
      offset: q.data.offset,
    });
    return listSuccess(reply, data, count);
  });

  // ── Knowledge Stats ──
  app.get("/v1/art-direction/knowledge/stats", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = knowledgeQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message, 400);

    if (q.data.organizationId) {
      const access = await requireOrgAccess(auth.user!, q.data.organizationId, reply);
      if (!access.ok) return listFailure(reply, access.error, 403);
    }

    const filters = q.data.organizationId
      ? { organizationId: q.data.organizationId, status: 'active', limit: 10000 }
      : { status: 'active', limit: 10000 };

    const [constitutions, taxonomies, referenceSchools, surfaceSystems, specimens, schemas, examples] = await Promise.all([
      repos.artDirectionConstitutions.list(filters),
      repos.artDirectionTaxonomies.list(filters),
      repos.artDirectionRefSchools.list(filters),
      repos.artDirectionSurfaceSystems.list(filters),
      repos.artDirectionSpecimens.list(filters),
      repos.artDirectionSchemas.list(filters),
      repos.artDirectionExamples.list(filters),
    ]);

    return singleSuccess(reply, {
      constitutions: constitutions.count ?? constitutions.data.length,
      taxonomies: taxonomies.count ?? taxonomies.data.length,
      reference_schools: referenceSchools.count ?? referenceSchools.data.length,
      surface_systems: surfaceSystems.count ?? surfaceSystems.data.length,
      specimens: specimens.count ?? specimens.data.length,
      schemas: schemas.count ?? schemas.data.length,
      examples: examples.count ?? examples.data.length,
    });
  });

  // ── Art Direction Reviews ──

  app.get("/v1/art-direction/reviews", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await repos.artDirectionReviews.list({
      ...q.data,
      organizationId: orgId,
    });
    return listSuccess(reply, data, count);
  });

  app.patch("/v1/art-direction/reviews/:id", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const b = updateReviewSchema.safeParse(req.body);
    if (!p.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);

    const item = await repos.artDirectionReviews.get(p.data.id);
    if (!item) return singleFailure(reply, "Review item not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(
        auth.user!,
        item.organizationId,
        reply
      );
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const updated = await repos.artDirectionReviews.update(p.data.id, b.data);
    return updated
      ? singleSuccess(reply, updated)
      : singleFailure(reply, "Review item not found.");
  });

  // ── Individual review item activate ──

  app.post("/v1/art-direction/reviews/:id/activate", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const result = await activateReviewItem(
      p.data.id,
      auth.userId!,
      {
        researchPacks: {
          get: async (id: string) => {
            const record = await repos.researchPacks.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.researchPacks.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        artDirectionReviews: {
          list: async (filters?: Record<string, unknown>) => {
            const r = await repos.artDirectionReviews.list(filters);
            return { data: r.data as Record<string, unknown>[], count: r.count };
          },
          get: async (id: string) => {
            const record = await repos.artDirectionReviews.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.artDirectionReviews.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        activationLogs: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.activationLogs.create(data);
            return record as Record<string, unknown>;
          },
        },
        knowledgeRepos: {
          art_direction_constitutions: repos.artDirectionConstitutions,
          art_direction_taxonomies: repos.artDirectionTaxonomies,
          art_direction_reference_schools: repos.artDirectionRefSchools,
          art_direction_surface_systems: repos.artDirectionSurfaceSystems,
          art_direction_specimens: repos.artDirectionSpecimens,
          art_direction_schemas: repos.artDirectionSchemas,
          art_direction_examples: repos.artDirectionExamples,
        },
      }
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Activation failed.", 400);
    }

    return singleSuccess(reply, result);
  });

  // ── Individual review item deactivate ──

  app.post("/v1/art-direction/reviews/:id/deactivate", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const result = await deactivateReviewItem(
      p.data.id,
      auth.userId!,
      {
        researchPacks: {
          get: async (id: string) => {
            const record = await repos.researchPacks.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.researchPacks.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        artDirectionReviews: {
          list: async (filters?: Record<string, unknown>) => {
            const r = await repos.artDirectionReviews.list(filters);
            return { data: r.data as Record<string, unknown>[], count: r.count };
          },
          get: async (id: string) => {
            const record = await repos.artDirectionReviews.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.artDirectionReviews.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        activationLogs: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.activationLogs.create(data);
            return record as Record<string, unknown>;
          },
        },
        knowledgeRepos: {
          art_direction_constitutions: repos.artDirectionConstitutions,
          art_direction_taxonomies: repos.artDirectionTaxonomies,
          art_direction_reference_schools: repos.artDirectionRefSchools,
          art_direction_surface_systems: repos.artDirectionSurfaceSystems,
          art_direction_specimens: repos.artDirectionSpecimens,
          art_direction_schemas: repos.artDirectionSchemas,
          art_direction_examples: repos.artDirectionExamples,
        },
      }
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Deactivation failed.", 400);
    }

    return singleSuccess(reply, result);
  });

  // ── Playground: Run prompt with influence trace ──

  app.post("/v1/art-direction/playground", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const bodySchema = z.object({
      organizationId: z.coerce.string().min(1),
      prompt: z.string().min(1),
      surface: z.string().optional(),
      formatTarget: z.string().optional(),
      brandId: z.string().optional(),
    });
    const b = bodySchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);

    const access = await requireOrgAccess(auth.user!, b.data.organizationId, reply);
    if (!access.ok) return singleFailure(reply, access.error, 403);

    const result = await runPlaygroundPrompt(
      b.data,
      {
        researchPacks: {
          get: async (id: string) => {
            const record = await repos.researchPacks.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.researchPacks.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        artDirectionReviews: {
          list: async (filters?: Record<string, unknown>) => {
            const r = await repos.artDirectionReviews.list(filters);
            return { data: r.data as Record<string, unknown>[], count: r.count };
          },
          get: async (id: string) => {
            const record = await repos.artDirectionReviews.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id: string, patch: Record<string, unknown>) => {
            const record = await repos.artDirectionReviews.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        activationLogs: {
          create: async (data: Record<string, unknown>) => {
            const record = await repos.activationLogs.create(data);
            return record as Record<string, unknown>;
          },
        },
        knowledgeRepos: {
          art_direction_constitutions: repos.artDirectionConstitutions,
          art_direction_taxonomies: repos.artDirectionTaxonomies,
          art_direction_reference_schools: repos.artDirectionRefSchools,
          art_direction_surface_systems: repos.artDirectionSurfaceSystems,
          art_direction_specimens: repos.artDirectionSpecimens,
          art_direction_schemas: repos.artDirectionSchemas,
          art_direction_examples: repos.artDirectionExamples,
        },
      }
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Playground run failed.", 400);
    }

    return singleSuccess(reply, result.result);
  });

  // ── Bulk review action (used by review queue UI) ──

  app.post("/v1/art-direction/reviews/:id/action", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const b = reviewActionSchema.safeParse(req.body);
    if (!p.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);

    const item = await repos.artDirectionReviews.get(p.data.id);
    if (!item) return singleFailure(reply, "Review item not found.");

    if (item.organizationId) {
      const access = await requireOrgAccess(
        auth.user!,
        item.organizationId,
        reply
      );
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const statusMap = {
      approve: "approved",
      reject: "rejected",
      request_changes: "needs_changes",
    } as const;

    const updated = await repos.artDirectionReviews.update(p.data.id, {
      status: statusMap[b.data.action],
      reviewNotes: b.data.notes || item.reviewNotes,
      reviewedByUserId: auth.userId,
      reviewedAt: new Date().toISOString(),
    });
    return updated
      ? singleSuccess(reply, updated)
      : singleFailure(reply, "Review item not found.");
  });
}