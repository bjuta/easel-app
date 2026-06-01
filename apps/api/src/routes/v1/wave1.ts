import { randomUUID } from "node:crypto";
import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getWave1Repositories } from "../../repositories/index.js";
import { z } from "zod";
import {
  assetCompleteSchema,
  assetUploadUrlSchema,
  basicBodySchema,
  brandBodySchema,
  idParamSchema,
  listQuerySchema,
  orgBodySchema,
} from "../../services/wave1-schemas.js";
import type { BasicEntity } from "../../repositories/wave1-types.js";
import {
  listFailure,
  listSuccess,
  mutationSuccess,
  singleFailure,
  singleSuccess,
} from "../../utils/api-response.js";
import { getStorageService } from "../../storage/client.js";
import {
  addOwnerMembership,
  getMemberships,
  hasOrganizationAccess,
  isProductAdmin,
} from "../../services/authz.js";


function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

const safeFilename = (name: string) =>
  name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 128);
const PENDING_UPLOAD_TTL_MS = 60 * 60 * 1000;

export async function registerWave1Routes(app: FastifyInstance): Promise<void> {
  const repos = await getWave1Repositories();

  const templateFamilyValue = (
    family: BasicEntity,
    key: string,
    fallback?: unknown,
  ) => {
    const metadata = family.metadata;
    if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
      const value = (metadata as Record<string, unknown>)[key];
      if (value !== undefined && value !== null) return value;
    }
    return fallback;
  };

  const activeTemplateFamilies = async (
    filters: z.infer<typeof listQuerySchema>,
  ) => {
    const { data } = await repos.templateFamilies.list({
      ...filters,
      organizationId: undefined,
    });
    const organizationId = filters.organizationId;
    return data
      .filter(
        (family) => family.status === undefined || family.status === "active",
      )
      .filter(
        (family) =>
          !organizationId ||
          !family.organizationId ||
          family.organizationId === organizationId,
      )
      .sort(
        (a, b) =>
          Number(templateFamilyValue(a, "sort_order", a.sortOrder ?? 0)) -
          Number(templateFamilyValue(b, "sort_order", b.sortOrder ?? 0)),
      );
  };

  const toMatchedTemplate = (family: BasicEntity) => {
    const composition = String(
      templateFamilyValue(
        family,
        "composition_type",
        family.compositionType ?? "default",
      ),
    );
    const entityType = String(
      templateFamilyValue(
        family,
        "entity_type",
        family.entityType ?? "universal",
      ),
    );
    return {
      id: `tmpl-${family.id}`,
      familyId: family.id,
      name: String(
        templateFamilyValue(
          family,
          "display_name",
          family.displayName ??
            family.name ??
            family.key ??
            "Untitled Template",
        ),
      ),
      description: String(
        templateFamilyValue(family, "description", family.description ?? ""),
      ),
      composition,
      format: String(
        templateFamilyValue(family, "format", family.format ?? "feed"),
      ),
      entityType,
      colorMode: String(
        templateFamilyValue(
          family,
          "color_mode",
          family.colorMode ?? "Clean Editorial White",
        ),
      ),
      typographyMode: String(
        templateFamilyValue(
          family,
          "typography_mode",
          family.typographyMode ?? "Mixed",
        ),
      ),
      compositionRules: templateFamilyValue(
        family,
        "composition_rules",
        family.compositionRules ?? {},
      ),
      typographyRules: templateFamilyValue(
        family,
        "typography_rules",
        family.typographyRules ?? {},
      ),
      sortOrder: Number(
        templateFamilyValue(family, "sort_order", family.sortOrder ?? 0),
      ),
      dnaMatchScore: 0,
      matchTier: "none",
      matchReasons: [],
      provenanceSpecimens: [],
      provenanceAtoms: [],
      supportedContentTypes: [entityType],
      supportedIntents: [composition],
      industryTags: [],
      styleTags: [],
    };
  };

  const cleanupPendingUploads = async () => {
    const expiryThreshold = new Date(
      Date.now() - PENDING_UPLOAD_TTL_MS,
    ).toISOString();
    await repos.assets.deleteWhere((asset) => {
      if (asset.status !== "pending_upload") return false;
      if (typeof asset.createdAt !== "string") return false;
      return asset.createdAt < expiryThreshold;
    });
  };
  type CrudRepository<
    TRecord extends { id: string },
    TCreateInput extends Record<string, unknown>,
  > = {
    list(
      filters?: z.infer<typeof listQuerySchema>,
    ): Promise<{ data: TRecord[]; count: number }>;
    get(id: string): Promise<TRecord | null>;
    create(input: TCreateInput): Promise<TRecord>;
    update(id: string, patch: Partial<TCreateInput>): Promise<TRecord | null>;
    delete(id: string): Promise<boolean>;
  };

  const registerCrud = <
    TRecord extends { id: string },
    TSchema extends z.ZodObject<z.ZodRawShape>,
  >(
    base: string,
    repo: CrudRepository<TRecord, z.infer<TSchema>>,
    bodySchema: TSchema,
    handlers?: {
      delete?: (
        id: string,
        reply: Parameters<typeof singleFailure>[0],
      ) => Promise<unknown>;
    },
  ) => {
    const patchBodySchema = bodySchema.partial();
    app.get(base, async (req, reply) => {
      const q = listQuerySchema.safeParse(req.query);
      if (!q.success) return listFailure(reply, q.error.message);
      const { data, count } = await repo.list(q.data);
      return listSuccess(reply, data, count);
    });
    app.get(`${base}/:id`, async (req, reply) => {
      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);
      const item = await repo.get(p.data.id);
      return item
        ? singleSuccess(reply, item)
        : singleFailure(reply, `${base} record not found.`);
    });
    app.post(base, async (req, reply) => {
      const b = bodySchema.safeParse(req.body);
      if (!b.success) return singleFailure(reply, b.error.message, 400);
      return singleSuccess(reply, await repo.create(b.data));
    });
    app.patch(`${base}/:id`, async (req, reply) => {
      const p = idParamSchema.safeParse(req.params);
      const b = patchBodySchema.safeParse(req.body);
      if (!p.success || !b.success)
        return singleFailure(reply, "Invalid request.", 400);
      const item = await repo.update(p.data.id, b.data);
      return item
        ? singleSuccess(reply, item)
        : singleFailure(reply, `${base} record not found.`);
    });
    app.delete(`${base}/:id`, async (req, reply) => {
      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);
      if (handlers?.delete) return handlers.delete(p.data.id, reply);
      const deleted = await repo.delete(p.data.id);
      return deleted
        ? mutationSuccess(reply)
        : singleFailure(reply, `${base} record not found.`);
    });
  };

  const readCmsField = (record: BasicEntity, snakeKey: string): unknown => {
    const camelKey = snakeKey.replace(/_([a-z])/g, (_, c: string) =>
      c.toUpperCase(),
    );
    const metadata = record.metadata;
    if (record[snakeKey] !== undefined) return record[snakeKey];
    if (record[camelKey] !== undefined) return record[camelKey];
    if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
      const m = metadata as Record<string, unknown>;
      if (m[snakeKey] !== undefined) return m[snakeKey];
      if (m[camelKey] !== undefined) return m[camelKey];
    }
    return undefined;
  };

  const cmsValueMatches = (
    record: BasicEntity,
    snakeKey: string,
    expected?: string,
  ) => {
    if (!expected) return true;
    const value = readCmsField(record, snakeKey);
    return String(value ?? "") === expected;
  };

  const isCmsPublished = (record: BasicEntity, expected?: boolean) => {
    if (expected === undefined) return true;
    const rawPublished = readCmsField(record, "is_published");
    const rawStatus = readCmsField(record, "status");
    const published =
      rawPublished === undefined
        ? rawStatus === "published"
        : Boolean(rawPublished);
    return published === expected;
  };

  const registerCmsCrud = (
    base: string,
    repo: CrudRepository<BasicEntity, z.infer<typeof basicBodySchema>>,
  ) => {
    app.get(base, async (req, reply) => {
      const q = listQuerySchema.safeParse(req.query);
      if (!q.success) return listFailure(reply, q.error.message);
      const { limit, offset, ...repoFilters } = q.data;
      const { data } = await repo.list({
        ...repoFilters,
        limit: undefined,
        offset: undefined,
      });
      const requestedKeys = new Set(
        [q.data.key, ...(q.data.keys ? q.data.keys.split(",") : [])]
          .filter(Boolean)
          .map((key) => String(key)),
      );
      let filtered = data
        .filter(
          (record) =>
            !requestedKeys.size ||
            requestedKeys.has(String(readCmsField(record, "key") ?? "")),
        )
        .filter((record) => cmsValueMatches(record, "slug", q.data.slug))
        .filter((record) =>
          cmsValueMatches(
            record,
            "article_type",
            q.data.article_type || q.data.articleType,
          ),
        )
        .filter((record) =>
          cmsValueMatches(
            record,
            "category_id",
            q.data.category_id || q.data.categoryId,
          ),
        )
        .filter((record) =>
          isCmsPublished(record, q.data.is_published ?? q.data.isPublished),
        )
        .filter((record) =>
          q.data.status
            ? String(readCmsField(record, "status") ?? "") === q.data.status
            : true,
        );
      if (q.data.categorySlug) {
        const categories = await repos.cmsArticleCategories.list({});
        filtered = filtered.filter((record) => {
          const categoryId = String(readCmsField(record, "category_id") ?? "");
          return categories.data.some(
            (category) =>
              String(readCmsField(category, "slug") ?? "") ===
                q.data.categorySlug &&
              String(readCmsField(category, "id") ?? category.id) ===
                categoryId,
          );
        });
      }
      const count = filtered.length;
      const start = typeof offset === "number" ? offset : 0;
      const end = typeof limit === "number" ? start + limit : undefined;
      return listSuccess(reply, filtered.slice(start, end), count);
    });
    app.get(`${base}/:id`, async (req, reply) => {
      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);
      const item = await repo.get(p.data.id);
      return item
        ? singleSuccess(reply, item)
        : singleFailure(reply, `${base} record not found.`);
    });
    app.post(base, async (req, reply) => {
      const b = basicBodySchema.safeParse(req.body);
      if (!b.success) return singleFailure(reply, b.error.message, 400);
      return singleSuccess(reply, await repo.create(b.data));
    });
    app.patch(`${base}/:id`, async (req, reply) => {
      const p = idParamSchema.safeParse(req.params);
      const b = basicBodySchema.partial().safeParse(req.body);
      if (!p.success || !b.success)
        return singleFailure(reply, "Invalid request.", 400);
      const item = await repo.update(p.data.id, b.data);
      return item
        ? singleSuccess(reply, item)
        : singleFailure(reply, `${base} record not found.`);
    });
    app.delete(`${base}/:id`, async (req, reply) => {
      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);
      const ok = await repo.delete(p.data.id);
      return ok
        ? mutationSuccess(reply)
        : singleFailure(reply, `${base} record not found.`);
    });
  };

  // ── Organizations ──
  app.get("/v1/organizations", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);
    if (!req.user?.userId)
      return singleFailure(reply, "Authentication required.", 401);
    if (isProductAdmin(req.user)) {
      const { data, count } = await repos.organizations.list(q.data);
      return listSuccess(reply, data, count);
    }
    const memberships = await getMemberships(req.user.userId);
    const allowed = new Set(memberships.map((m) => m.organizationId));
    const { data } = await repos.organizations.list(q.data);
    const filtered = data.filter((o) => allowed.has(o.id));
    return listSuccess(reply, filtered, filtered.length);
  });
  app.post("/v1/organizations", async (req, reply) => {
    const b = orgBodySchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);
    if (!req.user?.userId)
      return singleFailure(reply, "Authentication required.", 401);
    const created = await repos.organizations.create(b.data);
    await addOwnerMembership(req.user.userId, created.id);
    return singleSuccess(reply, created);
  });
  app.get("/v1/organizations/:id", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.organizations.get(p.data.id);
    if (!item)
      return singleFailure(reply, "/v1/organizations record not found.");
    if (!req.user?.userId)
      return singleFailure(reply, "Authentication required.", 401);
    if (
      !isProductAdmin(req.user) &&
      !(await hasOrganizationAccess(req.user.userId, p.data.id))
    )
      return singleFailure(reply, "Forbidden.", 403);
    return singleSuccess(reply, item);
  });
  app.patch("/v1/organizations/:id", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    const b = orgBodySchema.partial().safeParse(req.body);
    if (!p.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);
    if (!req.user?.userId)
      return singleFailure(reply, "Authentication required.", 401);
    if (
      !isProductAdmin(req.user) &&
      !(await hasOrganizationAccess(req.user.userId, p.data.id))
    )
      return singleFailure(reply, "Forbidden.", 403);
    const item = await repos.organizations.update(p.data.id, b.data);
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Organization not found.");
  });

  // ── Organization Members ──
  app.get("/v1/organizations/:id/members", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return listFailure(reply, p.error.message);
    if (!req.user?.userId)
      return singleFailure(reply, "Authentication required.", 401);
    if (
      !isProductAdmin(req.user) &&
      !(await hasOrganizationAccess(req.user.userId, p.data.id))
    )
      return singleFailure(reply, "Forbidden.", 403);

    const pool = (await import("../../db/client.js")).getDbClient();
    if (pool) {
      try {
        const rows = await pool.query(
          `select id, user_id as "userId", user_email as "userEmail", organization_id as "organizationId", role, status, metadata, created_at as "createdAt", updated_at as "updatedAt" from organization_memberships where organization_id = $1`,
          [p.data.id],
        );
        return listSuccess(reply, rows.rows, rows.rowCount ?? 0);
      } catch (err) {
        return listFailure(reply, (err as Error).message);
      }
    }
    return listSuccess(reply, [], 0);
  });

  // ── Organization Invites ──
  app.get("/v1/organizations/:id/invites", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return listFailure(reply, p.error.message);
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = await repos.orgInvites.list({
      ...q.data,
      organizationId: p.data.id,
    });
    return listSuccess(reply, data, count);
  });
  app.post("/v1/organizations/:id/invites", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    const b = basicBodySchema.safeParse(req.body);
    if (!p.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);
    const created = await repos.orgInvites.create({
      ...b.data,
      organizationId: p.data.id,
    });
    return singleSuccess(reply, created);
  });

  // ── Onboarding Checklists ──
  registerCrud(
    "/v1/onboarding-checklists",
    repos.onboardingChecklists,
    basicBodySchema,
  );

  // ── Brands ──
  registerCrud("/v1/brands", repos.brands, brandBodySchema);
  app.get("/v1/brands/rulebook", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return singleFailure(reply, q.error.message, 400);
    const { data } = await repos.brandRulebooks.list(q.data);
    return singleSuccess(reply, data[0] ?? null);
  });
  app.post("/v1/brands/rulebook", async (req, reply) => {
    const b = basicBodySchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);
    const created = await repos.brandRulebooks.create(b.data);
    return singleSuccess(reply, created);
  });
  app.patch("/v1/brands/rulebook", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    const b = basicBodySchema.partial().safeParse(req.body);
    if (!q.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);
    const { data } = await repos.brandRulebooks.list(q.data);
    const existing = data[0];
    if (existing) {
      const updated = await repos.brandRulebooks.update(existing.id, b.data);
      return updated
        ? singleSuccess(reply, updated)
        : singleFailure(reply, "Rulebook not found.");
    }
    const created = await repos.brandRulebooks.create(b.data);
    return singleSuccess(reply, created);
  });
  app.get("/v1/brands/config", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return singleFailure(reply, q.error.message, 400);
    const { data } = await repos.brandConfigs.list(q.data);
    return singleSuccess(reply, data[0] ?? null);
  });
  app.patch("/v1/brands/config", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    const b = basicBodySchema.partial().safeParse(req.body);
    if (!q.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);
    const { data } = await repos.brandConfigs.list(q.data);
    const existing = data[0];
    if (existing) {
      const updated = await repos.brandConfigs.update(existing.id, b.data);
      return updated
        ? singleSuccess(reply, updated)
        : singleFailure(reply, "Brand config not found.");
    }
    const created = await repos.brandConfigs.create(b.data);
    return singleSuccess(reply, created);
  });
  app.get("/v1/brands/performance-insights", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = await repos.performanceMetrics.list(q.data);
    return listSuccess(reply, data, count);
  });

  // ── Assets ──
  registerCrud("/v1/assets", repos.assets, basicBodySchema, {
    delete: async (id, reply) => {
      const asset = await repos.assets.get(id);
      if (!asset) return singleFailure(reply, "Asset not found.");
      if (asset.storageKey) {
        const storage = getStorageService();
        if (storage)
          await storage
            .deleteObject(String(asset.storageKey))
            .catch(() => undefined);
      }
      const updated = await repos.assets.update(id, {
        status: "deleted",
        deletedAt: new Date().toISOString(),
      });
      return updated
        ? mutationSuccess(reply)
        : singleFailure(reply, "Asset not found.");
    },
  });

  app.patch("/v1/assets/:id/status", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    const b = basicBodySchema.partial().safeParse(req.body);
    if (!p.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);
    const item = await repos.assets.update(p.data.id, {
      ...b.data,
      updatedAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Asset not found.");
  });

  app.post("/v1/assets/:id/version", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);
    const asset = await repos.assets.get(p.data.id);
    if (!asset) return singleFailure(reply, "Asset not found.");
    const current = Number(asset.version_number ?? asset.versionNumber ?? 1);
    const item = await repos.assets.update(p.data.id, {
      version_number: current + 1,
      versionNumber: current + 1,
      updatedAt: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Asset not found.");
  });

  app.post("/v1/assets/upload-url", async (req, reply) => {
    await cleanupPendingUploads();
    const b = assetUploadUrlSchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);
    if (!req.user?.userId)
      return singleFailure(reply, "Authentication required.", 401);
    if (
      !isProductAdmin(req.user) &&
      !(await hasOrganizationAccess(req.user.userId, b.data.organizationId))
    )
      return singleFailure(reply, "Forbidden.", 403);
    const storage = getStorageService();
    if (!storage)
      return singleFailure(
        reply,
        "Asset upload signing is not configured.",
        501,
      );
    const assetId = randomUUID();
    const storageKey = `organizations/${b.data.organizationId}/assets/${assetId}/${safeFilename(b.data.filename)}`;
    const signed = await storage.createPresignedUploadUrl({
      key: storageKey,
      contentType: b.data.contentType,
      sizeBytes: b.data.sizeBytes,
      expiresInSeconds: 600,
    });
    await repos.assets.create({
      id: assetId,
      organizationId: b.data.organizationId,
      brandId: b.data.brandId ?? null,
      folderId: b.data.folderId ?? null,
      name: b.data.filename,
      type: "image",
      mimeType: b.data.contentType,
      sizeBytes: b.data.sizeBytes,
      status: "pending_upload",
      storageKey,
      metadata: {
        uploadExpiresAt: signed.expiresAt,
        smokeTargetOrigin: "https://app.easelmode.com",
      },
    });
    return singleSuccess(reply, {
      assetId,
      uploadUrl: signed.url,
      method: signed.method,
      headers: signed.headers,
      storageKey,
      expiresAt: signed.expiresAt,
    });
  });

  app.post("/v1/assets/:id/complete", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    const b = assetCompleteSchema.safeParse(req.body);
    if (!p.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);
    const asset = await repos.assets.update(p.data.id, {
      width: b.data.width ?? null,
      height: b.data.height ?? null,
      status: "uploaded",
      metadata: b.data.metadata ?? {},
    });
    return asset
      ? singleSuccess(reply, asset)
      : singleFailure(reply, "Asset not found.");
  });

  // ── Asset Folders ──
  registerCrud("/v1/assets/folders", repos.assetFolders, basicBodySchema);

  // ── Asset Versions ──
  registerCrud("/v1/assets/versions", repos.assetVersions, basicBodySchema);

  // ── Media Assets ──
  registerCrud("/v1/media-assets", repos.mediaAssets, basicBodySchema);

  // ── Asset Packs ──
  registerCrud("/v1/asset-packs", repos.assetPacks, basicBodySchema);

  // ── Design Schools ──
  registerCrud("/v1/design-schools", repos.designSchools, basicBodySchema);

  // ── Template Families ──
  const listTemplateFamilies = async (
    req: FastifyRequest,
    reply: FastifyReply,
  ) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);
    const filtered = await activeTemplateFamilies(q.data);
    return listSuccess(reply, filtered, filtered.length);
  };

  app.get("/v1/templates/families", listTemplateFamilies);
  app.get("/v1/template-families", listTemplateFamilies);
  app.post("/v1/templates/families", async (req, reply) => {
    const b = basicBodySchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);
    return singleSuccess(reply, await repos.templateFamilies.create(b.data));
  });
  app.get("/v1/templates/families/:id", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.templateFamilies.get(p.data.id);
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Template family not found.");
  });
  app.get("/v1/templates/matched", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);
    const filtered = await activeTemplateFamilies(q.data);
    const matched = filtered.map(toMatchedTemplate);
    return listSuccess(reply, matched, matched.length);
  });

  // ── Templates ──
  registerCrud("/v1/templates", repos.templates, basicBodySchema);

  // ── Specimens ──
  app.get("/v1/specimens", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = await repos.specimens.list(q.data);
    return listSuccess(reply, data, count);
  });
  app.get("/v1/specimens/:id", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.specimens.get(p.data.id);
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Specimen not found.");
  });

  // ── Campaigns ──
  registerCrud("/v1/campaigns", repos.campaigns, basicBodySchema);
  app.patch("/v1/campaigns/:id/brief", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    const b = basicBodySchema.partial().safeParse(req.body);
    if (!p.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);
    const item = await repos.campaigns.update(p.data.id, b.data);
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Campaign not found.");
  });
  app.get("/v1/campaigns/:id/brief", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.campaigns.get(p.data.id);
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Campaign not found.");
  });

  // ── Campaign Belief Paths ──
  registerCrud(
    "/v1/campaigns/:campaignId/belief-paths",
    repos.campaignBeliefPaths,
    basicBodySchema,
  );

  // ── Campaign CTAs ──
  registerCrud(
    "/v1/campaigns/:campaignId/ctas",
    repos.campaignCTAs,
    basicBodySchema,
  );

  // ── Campaign Strategy Nodes ──
  registerCrud(
    "/v1/campaigns/:campaignId/strategy-nodes",
    repos.campaignStrategyNodes,
    basicBodySchema,
  );

  // ── Campaign Strategy Edges ──
  registerCrud(
    "/v1/campaigns/:campaignId/strategy-edges",
    repos.campaignStrategyEdges,
    basicBodySchema,
  );

  // ── Campaign Message Pillars ──
  registerCrud(
    "/v1/campaigns/:campaignId/message-pillars",
    repos.campaignMessagePillars,
    basicBodySchema,
  );

  // ── Campaign Message Rules ──
  registerCrud(
    "/v1/campaigns/:campaignId/message-rules",
    repos.campaignMessageRules,
    basicBodySchema,
  );

  // ── Brand Sources / Connectors ──
  registerCrud(
    "/v1/brand-sources/connectors",
    repos.studioConnectors,
    basicBodySchema,
  );
  registerCrud(
    "/v1/brand-sources/source-packs",
    repos.studioSourcePacks,
    basicBodySchema,
  );
  app.post(
    "/v1/brand-sources/source-packs/:id/duplicate",
    async (req, reply) => {
      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);
      const source = await repos.studioSourcePacks.get(p.data.id);
      if (!source) return singleFailure(reply, "Source pack not found.");
      const { id: _ignored, ...rest } = source;
      const created = await repos.studioSourcePacks.create({
        ...(rest as Record<string, unknown>),
      });
      return singleSuccess(reply, created);
    },
  );
  app.get("/v1/brand-sources/source-packs/:id/assets", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return listFailure(reply, p.error.message, 400);
    const { data } = await repos.sourceAssets.list({});
    return listSuccess(
      reply,
      data.filter((a) => a.sourcePackId === p.data.id),
    );
  });
  app.get("/v1/brand-sources/dna-suggestions", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = await repos.dnaSuggestions.list(q.data);
    return listSuccess(reply, data, count);
  });
  app.get("/v1/brand-sources/connectors/:id/sync-runs", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return listFailure(reply, p.error.message, 400);
    const { data, count } = await repos.syncRuns.list({});
    return listSuccess(
      reply,
      data.filter((r) => r.connectorId === p.data.id),
      count,
    );
  });
  app.get("/v1/brand-sources/readiness-dimensions", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = await repos.readinessDimensions.list(q.data);
    return listSuccess(reply, data, count);
  });

  // ── Source Assets, Entities, Claims ──
  registerCrud("/v1/source-assets", repos.sourceAssets, basicBodySchema);
  registerCrud("/v1/source-entities", repos.sourceEntities, basicBodySchema);
  registerCrud("/v1/source-claims", repos.sourceClaims, basicBodySchema);

  // ── Notifications ──
  registerCrud("/v1/notifications", repos.notifications, basicBodySchema);
  registerCrud(
    "/v1/notification-settings",
    repos.notificationSettings,
    basicBodySchema,
  );
  registerCrud(
    "/v1/email-digest-queue",
    repos.emailDigestQueue,
    basicBodySchema,
  );

  // ── Workflow ──
  registerCrud("/v1/workflow-rules", repos.workflowRules, basicBodySchema);
  registerCrud(
    "/v1/workflow-executions",
    repos.workflowExecutions,
    basicBodySchema,
  );
  registerCrud("/v1/scheduled-jobs", repos.scheduledJobs, basicBodySchema);

  // ── Content ──
  registerCrud(
    "/v1/content-calendar-events",
    repos.contentCalendarEvents,
    basicBodySchema,
  );
  registerCrud("/v1/brief-requests", repos.briefRequests, basicBodySchema);
  registerCrud("/v1/format-variants", repos.formatVariants, basicBodySchema);
  registerCrud("/v1/plugins", repos.plugins, basicBodySchema);
  registerCrud("/v1/org-policies", repos.orgPolicies, basicBodySchema);
  registerCrud("/v1/audit-log", repos.auditLog, basicBodySchema);

  // ── Approvals ──
  registerCrud(
    "/v1/approval-requests",
    repos.approvalRequests,
    basicBodySchema,
  );
  registerCrud(
    "/v1/approval-comments",
    repos.approvalComments,
    basicBodySchema,
  );
  registerCrud("/v1/canvas-comments", repos.canvasComments, basicBodySchema);

  // ── Analytics ──
  registerCrud(
    "/v1/performance-metrics",
    repos.performanceMetrics,
    basicBodySchema,
  );
  registerCrud(
    "/v1/publish-connectors",
    repos.publishConnectors,
    basicBodySchema,
  );
  registerCrud("/v1/publish-logs", repos.publishLogs, basicBodySchema);
  registerCrud("/v1/analytics-events", repos.analyticsEvents, basicBodySchema);

  // ── Admin ──
  registerCrud("/v1/admin/settings", repos.adminSettings, basicBodySchema);
  registerCrud(
    "/v1/admin/settings-audit",
    repos.adminSettingsAudit,
    basicBodySchema,
  );
  registerCrud(
    "/v1/admin/notifications",
    repos.adminNotifications,
    basicBodySchema,
  );
  registerCrud(
    "/v1/admin/learning-loop",
    repos.adminLearningLoop,
    basicBodySchema,
  );
  registerCrud(
    "/v1/admin/rollout-phases",
    repos.adminRolloutPhases,
    basicBodySchema,
  );
  registerCrud(
    "/v1/admin/library-versions",
    repos.adminLibraryVersions,
    basicBodySchema,
  );
  registerCrud("/v1/admin/specimens", repos.adminSpecimens, basicBodySchema);
  registerCrud(
    "/v1/admin/test-harness",
    repos.adminTestHarness,
    basicBodySchema,
  );
  registerCrud(
    "/v1/admin/test-reviews",
    repos.adminTestReviews,
    basicBodySchema,
  );
  registerCrud(
    "/v1/admin/test-shadow-diffs",
    repos.adminTestShadowDiffs,
    basicBodySchema,
  );
  registerCrud(
    "/v1/admin/disciplines",
    repos.adminDisciplines,
    basicBodySchema,
  );
  registerCrud("/v1/admin/matrix-rows", repos.adminMatrixRows, basicBodySchema);
  registerCrud(
    "/v1/admin/library-atoms",
    repos.adminLibraryAtoms,
    basicBodySchema,
  );
  registerCrud(
    "/v1/admin/golden-set-runs",
    repos.adminGoldenSetRuns,
    basicBodySchema,
  );

  // ── Admin dashboard stats ──
  app.get("/v1/admin/dashboard-stats", async (req, reply) => {
    if (!req.user || !isProductAdmin(req.user)) {
      reply.code(403);
      return { data: null, error: "Forbidden.", requestId: req.requestId };
    }
    const [
      { data: orgs },
      { data: assets },
      { data: campaigns },
      { data: specs },
    ] = await Promise.all([
      repos.organizations.list({}),
      repos.assets.list({}),
      repos.campaigns.list({}),
      repos.adminSpecimens.list({}),
    ]);
    return {
      data: {
        total_orgs: orgs.length,
        total_assets: assets.length,
        total_campaigns: campaigns.length,
        approved_specimens: specs.filter((s) => s.status === "approved").length,
        pending_specimens: specs.filter((s) => s.status === "needs_review")
          .length,
      },
      error: null,
      requestId: req.requestId,
    };
  });

  // ── CMS Site Settings (organization-scoped config, not key/value) ──
  const siteSettingsKeyMap: Record<string, string> = {
    brand_name: "siteName",
    site_name: "siteName",
    logo_url: "logoUrl",
    logo_dark_url: "metadata.logo_dark_url",
    primary_color: "primaryColor",
    site_description: "siteDescription",
    favicon_url: "faviconUrl",
    custom_css: "customCss",
  };

  const defaultSiteSettings: Record<string, unknown> = {
    siteName: "Easel Studio",
    siteDescription: "",
    primaryColor: "#1a1a1a",
    logoUrl: "",
    faviconUrl: "",
    customCss: "",
    metadata: {},
  };

  const getSiteSettingsRawValue = (row: BasicEntity, key: string): unknown => {
    const mapped = siteSettingsKeyMap[key];
    if (!mapped) {
      const metadata = row.metadata;
      if (
        metadata &&
        typeof metadata === "object" &&
        !Array.isArray(metadata)
      ) {
        return (metadata as Record<string, unknown>)[key] ?? "";
      }
      return row[key] ?? "";
    }
    if (mapped.startsWith("metadata.")) {
      const metaKey = mapped.slice(9);
      const metadata = row.metadata;
      if (
        metadata &&
        typeof metadata === "object" &&
        !Array.isArray(metadata)
      ) {
        return (metadata as Record<string, unknown>)[metaKey] ?? "";
      }
      return "";
    }
    return row[mapped] ?? "";
  };

  app.get("/v1/cms/site-settings", async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const { data: rows } = await repos.cmsSiteSettings.list({
      organizationId: q.data.organizationId,
      limit: 1,
    });

    const row = rows[0] || { ...defaultSiteSettings };

    const requestedKeys = [
      q.data.key,
      ...(q.data.keys ? q.data.keys.split(",") : []),
    ].filter(Boolean);

    const allKeys = [
      "site_name",
      "site_description",
      "primary_color",
      "logo_url",
      "favicon_url",
      "custom_css",
      "brand_name",
      "logo_dark_url",
    ];

    const metadata =
      row.metadata &&
      typeof row.metadata === "object" &&
      !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {};

    Object.keys(metadata).forEach((k) => {
      if (!allKeys.includes(k)) allKeys.push(k);
    });

    Object.keys(row).forEach((k) => {
      if (
        !allKeys.includes(k) &&
        !["id", "createdAt", "updatedAt", "organizationId", "metadata"].includes(
          k,
        )
      ) {
        allKeys.push(k);
      }
    });

    const keysToReturn: string[] = (requestedKeys.length ? requestedKeys : allKeys).filter((k): k is string => typeof k === 'string');

    const data = keysToReturn.map((k) => {
      const rawValue = getSiteSettingsRawValue(row, k);
      const mapped = siteSettingsKeyMap[k as keyof typeof siteSettingsKeyMap];
      if (!mapped) {
        return { id: row.id, key: k, value: rawValue };
      }
      return { id: row.id, key: k, value: { text: String(rawValue ?? "") } };
    });

    return listSuccess(reply, data, data.length);
  });

  app.get("/v1/cms/site-settings/:id", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.cmsSiteSettings.get(p.data.id);
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Site settings not found.");
  });

  app.post("/v1/cms/site-settings", async (req, reply) => {
    const b = basicBodySchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);

    const body = b.data;
    const orgId = asOptionalString(body.organizationId) || asOptionalString(body.organization_id);

    // Legacy key/value upsert path
    if (body.key !== undefined && body.value !== undefined) {
      const key = String(body.key);
      const mapped = siteSettingsKeyMap[key];
      const value =
        (body.value as Record<string, unknown>)?.text ||
        (body.value as Record<string, unknown>)?.url ||
        "";

      const { data: rows } = await repos.cmsSiteSettings.list({
        organizationId: asOptionalString(orgId),
        limit: 1,
      });

      const existing = rows[0];

      if (!mapped) {
        // Store unknown key in metadata (preserve complex objects)
        const rawValue = body.value;
        if (existing) {
          const metadata = { ...(existing.metadata || {}), [key]: rawValue };
          const updated = await repos.cmsSiteSettings.update(existing.id, {
            metadata,
          });
          return singleSuccess(reply, updated);
        }
        const created = await repos.cmsSiteSettings.create({
          organizationId: asOptionalString(orgId),
          organization_id: asOptionalString(orgId),
          siteName: "",
          metadata: { [key]: rawValue },
        });
        return singleSuccess(reply, created);
      }

      if (mapped.startsWith("metadata.")) {
        const metaKey = mapped.slice(9);
        if (existing) {
          const metadata = {
            ...(existing.metadata || {}),
            [metaKey]: value,
          };
          const updated = await repos.cmsSiteSettings.update(existing.id, {
            metadata,
          });
          return singleSuccess(reply, updated);
        }
        const created = await repos.cmsSiteSettings.create({
          organizationId: asOptionalString(orgId),
          organization_id: asOptionalString(orgId),
          siteName: "",
          metadata: { [metaKey]: value },
        });
        return singleSuccess(reply, created);
      }

      // Direct column
      if (existing) {
        const updated = await repos.cmsSiteSettings.update(existing.id, {
          [mapped]: value,
        });
        return singleSuccess(reply, updated);
      }

      const createData: Record<string, unknown> = {
        organizationId: asOptionalString(orgId),
        organization_id: asOptionalString(orgId),
        siteName: "",
        siteDescription: "",
        primaryColor: "",
        logoUrl: "",
        faviconUrl: "",
        customCss: "",
        metadata: {},
      };
      createData[mapped] = value;
      if (mapped === "siteName") createData.site_name = value;

      const created = await repos.cmsSiteSettings.create(createData);
      return singleSuccess(reply, created);
    }

    // Direct column upsert path
    const { data: rows } = await repos.cmsSiteSettings.list({
      organizationId: asOptionalString(orgId),
      limit: 1,
    });

    const existing = rows[0];

    if (existing) {
      const updated = await repos.cmsSiteSettings.update(existing.id, body);
      return singleSuccess(reply, updated);
    }

    const created = await repos.cmsSiteSettings.create({
      ...body,
      siteName: body.siteName || body.site_name || "",
    });
    return singleSuccess(reply, created);
  });

  app.patch("/v1/cms/site-settings/:id", async (req, reply) => {
    const p = idParamSchema.safeParse(req.params);
    const b = basicBodySchema.partial().safeParse(req.body);
    if (!p.success || !b.success)
      return singleFailure(reply, "Invalid request.", 400);

    const body = b.data;

    // Legacy key/value patch
    if (body.key !== undefined && body.value !== undefined) {
      const key = String(body.key);
      const mapped = siteSettingsKeyMap[key];
      const value =
        (body.value as Record<string, unknown>)?.text ||
        (body.value as Record<string, unknown>)?.url ||
        "";

      if (!mapped) {
        const item = await repos.cmsSiteSettings.get(p.data.id);
        if (!item)
          return singleFailure(reply, "Site settings not found.");
        const rawValue = body.value;
        const metadata = { ...(item.metadata || {}), [key]: rawValue };
        const updated = await repos.cmsSiteSettings.update(p.data.id, {
          metadata,
        });
        return singleSuccess(reply, updated);
      }

      if (mapped.startsWith("metadata.")) {
        const metaKey = mapped.slice(9);
        const item = await repos.cmsSiteSettings.get(p.data.id);
        if (!item)
          return singleFailure(reply, "Site settings not found.");
        const metadata = {
          ...(item.metadata || {}),
          [metaKey]: value,
        };
        const updated = await repos.cmsSiteSettings.update(p.data.id, {
          metadata,
        });
        return singleSuccess(reply, updated);
      }

      const updated = await repos.cmsSiteSettings.update(p.data.id, {
        [mapped]: value,
      });
      return singleSuccess(reply, updated);
    }

    const item = await repos.cmsSiteSettings.update(p.data.id, body);
    return item
      ? singleSuccess(reply, item)
      : singleFailure(reply, "Site settings not found.");
  });

  // ── CMS Pages, Articles, Categories (key/value or content tables) ──
  registerCmsCrud("/v1/cms/pages", repos.cmsPages);
  registerCmsCrud("/v1/cms/articles", repos.cmsArticles);
  registerCmsCrud("/v1/cms/article-categories", repos.cmsArticleCategories);

  // ── Support ──
  registerCrud("/v1/support/tickets", repos.supportTickets, basicBodySchema);
  registerCrud(
    "/v1/support/avoided-tickets",
    repos.supportAvoidedTickets,
    basicBodySchema,
  );

  // ── Payments ──
  registerCrud(
    "/v1/payment-providers",
    repos.paymentProviders,
    basicBodySchema,
  );

  // ── Profiles ──
  registerCrud("/v1/profiles", repos.profiles, basicBodySchema);

  // ── Jobs ──
  app.post("/v1/jobs/source-sync", async (req, reply) => {
    const b = basicBodySchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);
    return singleSuccess(reply, {
      id: randomUUID(),
      type: "source_sync",
      status: "queued",
      progress: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });
  app.post("/v1/jobs/dna-suggestions", async (req, reply) => {
    const b = basicBodySchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);
    return singleSuccess(reply, {
      id: randomUUID(),
      type: "template",
      status: "queued",
      progress: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });
}
