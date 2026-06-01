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
} from "../../services/authz.js";
import {
  createCanvasInstance,
  getCanvasInstance,
  listCanvasInstances,
  updateCanvasInstance,
  runCanvasInstanceQa,
  duplicateCanvasInstance,
  archiveCanvasInstance,
  listCanvasInstanceVersions,
  getCanvasInstanceVersion,
  restoreCanvasInstanceVersion,
  compareCanvasInstanceVersions,
} from "../../services/ai/canvasInstanceService.js";

// ─── Schemas ───────────────────────────────────────────────────

const idParamSchema = z.object({ id: z.string().min(1) });

const createInstanceSchema = z.object({
  organizationId: z.string().min(1),
  brandId: z.string().min(1),
  brandDesignSystemId: z.string().min(1),
  formatTarget: z.string().min(1),
  sampleContent: z.record(z.unknown()).optional(),
  renderMode: z.enum(["wireframe", "styled_preview"]).optional(),
  requireQaPass: z.boolean().optional(),
  instanceName: z.string().optional(),
});

const listQuerySchema = z.object({
  organizationId: z.string().min(1).optional(),
  status: z.string().optional(),
  brandId: z.string().optional(),
  templateFamilyId: z.string().optional(),
  limit: z.coerce.number().int().positive().optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

const updateInstanceSchema = z.object({
  name: z.string().min(1).optional(),
  status: z.enum(["draft", "in_review", "approved", "archived"]).optional(),
  editableDocumentJson: z.record(z.unknown()).optional(),
  canvasDocumentJson: z.record(z.unknown()).optional(),
  qaSnapshotJson: z.record(z.unknown()).optional(),
  provenanceJson: z.record(z.unknown()).optional(),
  saveVersion: z.boolean().optional(),
  versionLabel: z.string().optional(),
  changeSummary: z.string().optional(),
}).catchall(z.unknown());

type RouteUser = {
  userId: string | null;
  email?: string | null;
  globalRole: string | null;
  organizationId?: string | null;
};

type AuthenticatedRouteUser = RouteUser & { userId: string };

type AuthResult =
  | { ok: true; userId: string; user: AuthenticatedRouteUser }
  | { ok: false; error: string; user: null };

type GuardResult =
  | { ok: true }
  | { ok: false; error: string };

// ─── Helpers ───────────────────────────────────────────────────

function requireAuth(
  req: { user?: RouteUser | null },
  reply: { code: (n: number) => void }
): AuthResult {
  if (!req.user?.userId) {
    reply.code(401);
    return { ok: false, error: "Authentication required.", user: null };
  }
  return { ok: true, userId: req.user.userId, user: { ...req.user, globalRole: req.user.globalRole ?? null } as AuthenticatedRouteUser };
}

async function requireOrgAccess(
  user: AuthenticatedRouteUser | null,
  organizationId: string,
  reply: { code: (n: number) => void }
): Promise<GuardResult> {
  if (!user) {
    reply.code(401);
    return { ok: false, error: "Authentication required." };
  }
  const allowed = await hasOrganizationAccess(user.userId, organizationId);
  if (!allowed) {
    reply.code(403);
    return { ok: false, error: "Forbidden." };
  }
  return { ok: true };
}

// ─── Routes ────────────────────────────────────────────────────

export async function registerCanvasInstanceRoutes(
  app: FastifyInstance
): Promise<void> {
  const repos = await getWave1Repositories();

  // ── Create Instance from Template Family ──
  app.post("/v1/art-direction/template-families/:id/create-instance", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const b = createInstanceSchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, "Invalid request.", 400);

    const access = await requireOrgAccess(auth.user!, b.data.organizationId, reply);
    if (!access.ok) return singleFailure(reply, access.error, 403);

    const result = await createCanvasInstance(
      {
        templateFamilyId: p.data.id,
        organizationId: b.data.organizationId,
        brandId: b.data.brandId,
        brandDesignSystemId: b.data.brandDesignSystemId,
        formatTarget: b.data.formatTarget,
        sampleContent: b.data.sampleContent,
        renderMode: b.data.renderMode,
        requireQaPass: b.data.requireQaPass,
        instanceName: b.data.instanceName,
        userId: auth.userId!,
      },
      {
        canvasTemplateInstances: {
          create: async (data) => {
            const record = await repos.canvasTemplateInstances.create(data);
            return record as Record<string, unknown>;
          },
          get: async (id) => {
            const record = await repos.canvasTemplateInstances.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id, patch) => {
            const record = await repos.canvasTemplateInstances.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
          list: async (filters) => {
            const result = await repos.canvasTemplateInstances.list(filters);
            return {
              data: result.data as Record<string, unknown>[],
              count: result.count,
            };
          },
        },
        promotedTemplateFamilies: {
          get: async (id) => {
            const record = await repos.promotedTemplateFamilies.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        brandDesignSystems: {
          get: async (id) => {
            const record = await repos.brandDesignSystems.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        templateFamilyDrafts: {
          get: async (id) => {
            const record = await repos.templateFamilyDrafts.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
        },
        canvasQaRuns: {
          create: async (data) => {
            const record = await repos.canvasQaRuns.create(data);
            return record as Record<string, unknown>;
          },
        },
      }
    );

    if (!result.success) {
      return singleFailure(reply, result.error || "Instance creation failed.", 400);
    }

    return singleSuccess(reply, {
      instanceId: result.instanceId,
      canvasDocument: result.canvasDocument,
      qaResults: result.qaResults,
      warnings: result.warnings,
    });
  });

  // ── List Canvas Instances ──
  app.get("/v1/art-direction/canvas-instances", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const orgId = q.data.organizationId;
    if (orgId) {
      const access = await requireOrgAccess(auth.user!, orgId, reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const { data, count } = await listCanvasInstances(
      orgId || "",
      {
        canvasTemplateInstances: {
          create: async (data) => {
            const record = await repos.canvasTemplateInstances.create(data);
            return record as Record<string, unknown>;
          },
          get: async (id) => {
            const record = await repos.canvasTemplateInstances.get(id);
            return record ? (record as Record<string, unknown>) : null;
          },
          update: async (id, patch) => {
            const record = await repos.canvasTemplateInstances.update(id, patch);
            return record ? (record as Record<string, unknown>) : null;
          },
          list: async (filters) => {
            const result = await repos.canvasTemplateInstances.list(filters);
            return {
              data: result.data as Record<string, unknown>[],
              count: result.count,
            };
          },
        },
        promotedTemplateFamilies: { get: async (id) => {
          const record = await repos.promotedTemplateFamilies.get(id);
          return record ? (record as Record<string, unknown>) : null;
        }},
        brandDesignSystems: { get: async (id) => {
          const record = await repos.brandDesignSystems.get(id);
          return record ? (record as Record<string, unknown>) : null;
        }},
        templateFamilyDrafts: { get: async (id) => {
          const record = await repos.templateFamilyDrafts.get(id);
          return record ? (record as Record<string, unknown>) : null;
        }},
        canvasQaRuns: { create: async (data) => {
          const record = await repos.canvasQaRuns.create(data);
          return record as Record<string, unknown>;
        }},
      },
      {
        status: q.data.status,
        brandId: q.data.brandId,
        templateFamilyId: q.data.templateFamilyId,
        limit: q.data.limit,
        offset: q.data.offset,
      }
    );
    return listSuccess(reply, data, count);
  });

  // ── Get Canvas Instance ──
  app.get("/v1/art-direction/canvas-instances/:id", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const result = await getCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!result.success || !result.instance) {
      return singleFailure(reply, result.error || "Instance not found.", 404);
    }

    if (result.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(result.instance.organization_id), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    return singleSuccess(reply, result.instance);
  });

  // ── Patch Canvas Instance ──
  app.patch("/v1/art-direction/canvas-instances/:id", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const b = updateInstanceSchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, "Invalid request.", 400);

    const getResult = await getCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!getResult.success || !getResult.instance) {
      return singleFailure(reply, getResult.error || "Instance not found.", 404);
    }

    if (getResult.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(getResult.instance.organization_id), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await updateCanvasInstance(p.data.id, b.data, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    }, {
      saveVersion: b.data.saveVersion,
      versionLabel: b.data.versionLabel,
      changeSummary: b.data.changeSummary,
      createdByUserId: auth.userId,
    });

    if (!result.success) {
      return singleFailure(reply, result.error || "Update failed.", 400);
    }

    return singleSuccess(reply, { instance: result.instance, versionId: result.versionId });
  });

  // ── Run QA on Canvas Instance ──
  app.post("/v1/art-direction/canvas-instances/:id/run-qa", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const getResult = await getCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!getResult.success || !getResult.instance) {
      return singleFailure(reply, getResult.error || "Instance not found.", 404);
    }

    if (getResult.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(getResult.instance.organization_id), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await runCanvasInstanceQa(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    }, auth.userId!);

    if (!result.success) {
      return singleFailure(reply, result.error || "QA check failed.", 400);
    }

    return singleSuccess(reply, result.qaResults);
  });

  // ── Duplicate Canvas Instance ──
  app.post("/v1/art-direction/canvas-instances/:id/duplicate", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const getResult = await getCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!getResult.success || !getResult.instance) {
      return singleFailure(reply, getResult.error || "Instance not found.", 404);
    }

    if (getResult.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(getResult.instance.organization_id), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await duplicateCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    }, auth.userId!);

    if (!result.success) {
      return singleFailure(reply, result.error || "Duplicate failed.", 400);
    }

    return singleSuccess(reply, { instanceId: result.instanceId });
  });

  // ── Archive Canvas Instance ──
  app.post("/v1/art-direction/canvas-instances/:id/archive", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const getResult = await getCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!getResult.success || !getResult.instance) {
      return singleFailure(reply, getResult.error || "Instance not found.", 404);
    }

    if (getResult.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(getResult.instance.organization_id), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await archiveCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!result.success) {
      return singleFailure(reply, result.error || "Archive failed.", 400);
    }

    return mutationSuccess(reply);
  });

  // ── List Versions ──
  app.get("/v1/art-direction/canvas-instances/:id/versions", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return listFailure(reply, p.error.message);

    const getResult = await getCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!getResult.success || !getResult.instance) {
      return listFailure(reply, getResult.error || "Instance not found.", 404);
    }

    if (getResult.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(getResult.instance.organization_id), reply);
      if (!access.ok) return listFailure(reply, access.error);
    }

    const result = await listCanvasInstanceVersions(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!result.success) {
      return listFailure(reply, result.error || "Failed to list versions.");
    }

    return listSuccess(reply, result.versions || [], result.versions?.length || 0);
  });

  // ── Get Version ──
  app.get("/v1/art-direction/canvas-instances/:id/versions/:versionId", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const params = z.object({ id: z.string().min(1), versionId: z.string().min(1) }).safeParse(req.params);
    if (!params.success) return singleFailure(reply, params.error.message, 400);

    const getResult = await getCanvasInstance(params.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!getResult.success || !getResult.instance) {
      return singleFailure(reply, getResult.error || "Instance not found.", 404);
    }

    if (getResult.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(getResult.instance.organization_id), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await getCanvasInstanceVersion(params.data.id, params.data.versionId, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!result.success) {
      return singleFailure(reply, result.error || "Version not found.", 404);
    }

    return singleSuccess(reply, result.version);
  });

  // ── Restore Version ──
  const restoreSchema = z.object({}).catchall(z.unknown());
  app.post("/v1/art-direction/canvas-instances/:id/versions/:versionId/restore", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const params = z.object({ id: z.string().min(1), versionId: z.string().min(1) }).safeParse(req.params);
    if (!params.success) return singleFailure(reply, params.error.message, 400);

    const getResult = await getCanvasInstance(params.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!getResult.success || !getResult.instance) {
      return singleFailure(reply, getResult.error || "Instance not found.", 404);
    }

    if (getResult.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(getResult.instance.organization_id), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await restoreCanvasInstanceVersion(params.data.id, params.data.versionId, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    }, auth.userId);

    if (!result.success) {
      return singleFailure(reply, result.error || "Restore failed.", 400);
    }

    return singleSuccess(reply, { instance: result.instance, versionId: result.versionId });
  });

  // ── Compare Versions ──
  const compareSchema = z.object({
    fromVersionId: z.string().min(1),
    toVersionId: z.string().min(1),
  });
  app.post("/v1/art-direction/canvas-instances/:id/versions/compare", async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const b = compareSchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, "Invalid request.", 400);

    const getResult = await getCanvasInstance(p.data.id, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!getResult.success || !getResult.instance) {
      return singleFailure(reply, getResult.error || "Instance not found.", 404);
    }

    if (getResult.instance.organization_id) {
      const access = await requireOrgAccess(auth.user!, String(getResult.instance.organization_id), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await compareCanvasInstanceVersions(p.data.id, b.data.fromVersionId, b.data.toVersionId, {
      canvasTemplateInstances: {
        create: async (data) => {
          const record = await repos.canvasTemplateInstances.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasTemplateInstances.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasTemplateInstances.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasTemplateInstances.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      canvasInstanceVersions: {
        create: async (data) => {
          const record = await repos.canvasInstanceVersions.create(data);
          return record as Record<string, unknown>;
        },
        get: async (id) => {
          const record = await repos.canvasInstanceVersions.get(id);
          return record ? (record as Record<string, unknown>) : null;
        },
        update: async (id, patch) => {
          const record = await repos.canvasInstanceVersions.update(id, patch);
          return record ? (record as Record<string, unknown>) : null;
        },
        list: async (filters) => {
          const result = await repos.canvasInstanceVersions.list(filters);
          return {
            data: result.data as Record<string, unknown>[],
            count: result.count,
          };
        },
      },
      promotedTemplateFamilies: { get: async (id) => {
        const record = await repos.promotedTemplateFamilies.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      brandDesignSystems: { get: async (id) => {
        const record = await repos.brandDesignSystems.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      templateFamilyDrafts: { get: async (id) => {
        const record = await repos.templateFamilyDrafts.get(id);
        return record ? (record as Record<string, unknown>) : null;
      }},
      canvasQaRuns: { create: async (data) => {
        const record = await repos.canvasQaRuns.create(data);
        return record as Record<string, unknown>;
      }},
    });

    if (!result.success) {
      return singleFailure(reply, result.error || "Compare failed.", 400);
    }

    return singleSuccess(reply, result.comparison);
  });
}