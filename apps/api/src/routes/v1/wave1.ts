import { randomUUID } from 'node:crypto';
import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { getWave1Repositories } from '../../repositories/index.js';
import { z } from 'zod';
import { assetCompleteSchema, assetUploadUrlSchema, basicBodySchema, brandBodySchema, idParamSchema, listQuerySchema, orgBodySchema } from '../../services/wave1-schemas.js';
import type { BasicEntity } from '../../repositories/wave1-types.js';
import { listFailure, listSuccess, mutationSuccess, singleFailure, singleSuccess } from '../../utils/api-response.js';
import { getStorageService } from '../../storage/client.js';
import { addOwnerMembership, getMemberships, hasOrganizationAccess, isProductAdmin } from '../../services/authz.js';


const safeFilename = (name: string) => name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 128);
const PENDING_UPLOAD_TTL_MS = 60 * 60 * 1000;

export async function registerWave1Routes(app: FastifyInstance): Promise<void> {
  const repos = await getWave1Repositories();

  const templateFamilyValue = (family: BasicEntity, key: string, fallback?: unknown) => {
    const metadata = family.metadata;
    if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
      const value = (metadata as Record<string, unknown>)[key];
      if (value !== undefined && value !== null) return value;
    }
    return fallback;
  };

  const activeTemplateFamilies = async (filters: z.infer<typeof listQuerySchema>) => {
    const { data } = await repos.templateFamilies.list({ ...filters, organizationId: undefined });
    const organizationId = filters.organizationId;
    return data
      .filter((family) => family.status === undefined || family.status === 'active')
      .filter((family) => !organizationId || !family.organizationId || family.organizationId === organizationId)
      .sort((a, b) => Number(templateFamilyValue(a, 'sort_order', a.sortOrder ?? 0)) - Number(templateFamilyValue(b, 'sort_order', b.sortOrder ?? 0)));
  };

  const listTemplateFamilies = async (req: FastifyRequest, reply: FastifyReply) => {
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message);

    const filtered = await activeTemplateFamilies(q.data);
    return listSuccess(reply, filtered, filtered.length);
  };

  const toMatchedTemplate = (family: BasicEntity) => {
    const composition = String(templateFamilyValue(family, 'composition_type', family.compositionType ?? 'default'));
    const entityType = String(templateFamilyValue(family, 'entity_type', family.entityType ?? 'universal'));
    return {
      id: `tmpl-${family.id}`,
      familyId: family.id,
      name: String(templateFamilyValue(family, 'display_name', family.displayName ?? family.name ?? family.key ?? 'Untitled Template')),
      description: String(templateFamilyValue(family, 'description', family.description ?? '')),
      composition,
      format: String(templateFamilyValue(family, 'format', family.format ?? 'feed')),
      entityType,
      colorMode: String(templateFamilyValue(family, 'color_mode', family.colorMode ?? 'Clean Editorial White')),
      typographyMode: String(templateFamilyValue(family, 'typography_mode', family.typographyMode ?? 'Mixed')),
      compositionRules: templateFamilyValue(family, 'composition_rules', family.compositionRules ?? {}),
      typographyRules: templateFamilyValue(family, 'typography_rules', family.typographyRules ?? {}),
      sortOrder: Number(templateFamilyValue(family, 'sort_order', family.sortOrder ?? 0)),
      dnaMatchScore: 0,
      matchTier: 'none',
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
    const expiryThreshold = new Date(Date.now() - PENDING_UPLOAD_TTL_MS).toISOString();
    await repos.assets.deleteWhere((asset) => {
      if (asset.status !== 'pending_upload') return false;
      if (typeof asset.createdAt !== 'string') return false;
      return asset.createdAt < expiryThreshold;
    });
  };
  type CrudRepository<TRecord extends { id: string }, TCreateInput extends Record<string, unknown>> = {
    list(filters?: z.infer<typeof listQuerySchema>): Promise<{ data: TRecord[]; count: number }>;
    get(id: string): Promise<TRecord | null>;
    create(input: TCreateInput): Promise<TRecord>;
    update(id: string, patch: Partial<TCreateInput>): Promise<TRecord | null>;
    delete(id: string): Promise<boolean>;
  };

  const registerCrud = <TRecord extends { id: string }, TSchema extends z.ZodObject<z.ZodRawShape>>(
    base: string,
    repo: CrudRepository<TRecord, z.infer<TSchema>>,
    bodySchema: TSchema,
    handlers?: {
      delete?: (id: string, reply: Parameters<typeof singleFailure>[0]) => Promise<unknown>;
    },
  ) => {
    const patchBodySchema = bodySchema.partial();
    app.get(base, async (req, reply) => { const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message); const { data, count } = await repo.list(q.data); return listSuccess(reply, data, count); });
    app.get(`${base}/:id`, async (req, reply) => { const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400); const item = await repo.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, `${base} record not found.`); });
    app.post(base, async (req, reply) => { const b = bodySchema.safeParse(req.body); if (!b.success) return singleFailure(reply, b.error.message, 400); return singleSuccess(reply, await repo.create(b.data)); });
    app.patch(`${base}/:id`, async (req, reply) => { const p = idParamSchema.safeParse(req.params); const b = patchBodySchema.safeParse(req.body); if (!p.success || !b.success) return singleFailure(reply, 'Invalid request.', 400); const item = await repo.update(p.data.id, b.data); return item ? singleSuccess(reply, item) : singleFailure(reply, `${base} record not found.`); });
    app.delete(`${base}/:id`, async (req, reply) => {
      const p = idParamSchema.safeParse(req.params);
      if (!p.success) return singleFailure(reply, p.error.message, 400);
      if (handlers?.delete) return handlers.delete(p.data.id, reply);
      const deleted = await repo.delete(p.data.id);
      return deleted ? mutationSuccess(reply) : singleFailure(reply, `${base} record not found.`);
    });
  };

  app.get('/v1/organizations', async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message);
    if (!req.user?.userId) return singleFailure(reply, 'Authentication required.', 401);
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
  app.post('/v1/organizations', async (req, reply) => {
    const b = orgBodySchema.safeParse(req.body); if (!b.success) return singleFailure(reply, b.error.message, 400);
    if (!req.user?.userId) return singleFailure(reply, 'Authentication required.', 401);
    const created = await repos.organizations.create(b.data);
    await addOwnerMembership(req.user.userId, created.id);
    return singleSuccess(reply, created);
  });
  app.get('/v1/organizations/:id', async (req, reply) => { const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400); const item = await repos.organizations.get(p.data.id); if (!item) return singleFailure(reply, '/v1/organizations record not found.'); if (!req.user?.userId) return singleFailure(reply, 'Authentication required.', 401); if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, p.data.id))) return singleFailure(reply, 'Forbidden.', 403); return singleSuccess(reply, item); });
  registerCrud('/v1/brands', repos.brands, brandBodySchema);
  registerCrud('/v1/assets', repos.assets, basicBodySchema, {
    delete: async (id, reply) => {
      const asset = await repos.assets.get(id);
      if (!asset) return singleFailure(reply, 'Asset not found.');

      if (asset.storageKey) {
        const storage = getStorageService();
        if (storage) await storage.deleteObject(String(asset.storageKey)).catch(() => undefined);
      }

      const updated = await repos.assets.update(id, { status: 'deleted', deletedAt: new Date().toISOString() });
      return updated ? mutationSuccess(reply) : singleFailure(reply, 'Asset not found.');
    },
  });
  registerCrud('/v1/design-schools', repos.designSchools, basicBodySchema);

  app.post('/v1/assets/upload-url', async (req, reply) => {
    await cleanupPendingUploads();
    const b = assetUploadUrlSchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);
    if (!req.user?.userId) return singleFailure(reply, 'Authentication required.', 401);
    if (!isProductAdmin(req.user) && !(await hasOrganizationAccess(req.user.userId, b.data.organizationId))) return singleFailure(reply, 'Forbidden.', 403);
    const storage = getStorageService();
    if (!storage) return singleFailure(reply, 'Asset upload signing is not configured.', 501);
    const assetId = randomUUID();
    const storageKey = `organizations/${b.data.organizationId}/assets/${assetId}/${safeFilename(b.data.filename)}`;
    const signed = await storage.createPresignedUploadUrl({ key: storageKey, contentType: b.data.contentType, sizeBytes: b.data.sizeBytes, expiresInSeconds: 600 });
    await repos.assets.create({
      id: assetId,
      organizationId: b.data.organizationId,
      brandId: b.data.brandId ?? null,
      folderId: b.data.folderId ?? null,
      name: b.data.filename,
      type: 'image',
      mimeType: b.data.contentType,
      sizeBytes: b.data.sizeBytes,
      status: 'pending_upload',
      storageKey,
      metadata: { uploadExpiresAt: signed.expiresAt, smokeTargetOrigin: 'https://app.easelmode.com' }
    });
    return singleSuccess(reply, { assetId, uploadUrl: signed.url, method: signed.method, headers: signed.headers, storageKey, expiresAt: signed.expiresAt });
  });

  app.post('/v1/assets/:id/complete', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); const b = assetCompleteSchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, 'Invalid request.', 400);
    const asset = await repos.assets.update(p.data.id, { width: b.data.width ?? null, height: b.data.height ?? null, status: 'uploaded', metadata: b.data.metadata ?? {} });
    return asset ? singleSuccess(reply, asset) : singleFailure(reply, 'Asset not found.');
  });
  registerCrud('/v1/assets/folders', repos.assetFolders, basicBodySchema);

  registerCrud('/v1/brand-sources/connectors', repos.connectors, basicBodySchema);
  registerCrud('/v1/brand-sources/source-packs', repos.sourcePacks, basicBodySchema);
  app.post('/v1/brand-sources/source-packs/:id/duplicate', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400);
    const source = await repos.sourcePacks.get(p.data.id); if (!source) return singleFailure(reply, 'Source pack not found.');
    const { id: _ignored, ...rest } = source; const created = await repos.sourcePacks.create({ ...(rest as Record<string, unknown>) });
    return singleSuccess(reply, created);
  });
  app.get('/v1/brand-sources/source-packs/:id/assets', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return listFailure(reply, p.error.message, 400);
    const { data } = await repos.assets.list({});
    return listSuccess(reply, data.filter((a) => a.sourcePackId === p.data.id));
  });
  app.get('/v1/brand-sources/dna-suggestions', async (_req, reply) => listSuccess(reply, []));
  app.get('/v1/brand-sources/connectors/:id/sync-runs', async (_req, reply) => listSuccess(reply, []));
  app.get('/v1/brand-sources/readiness-dimensions', async (_req, reply) => listSuccess(reply, []));

  app.get('/v1/templates/families', listTemplateFamilies);
  app.get('/v1/template-families', listTemplateFamilies);
  app.post('/v1/templates/families', async (req, reply) => {
    const b = basicBodySchema.safeParse(req.body); if (!b.success) return singleFailure(reply, b.error.message, 400);
    return singleSuccess(reply, await repos.templateFamilies.create(b.data));
  });
  app.get('/v1/templates/families/:id', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.templateFamilies.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, 'Template family not found.');
  });
  app.get('/v1/templates/matched', async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message);
    const filtered = await activeTemplateFamilies(q.data);
    const matched = filtered.map(toMatchedTemplate);
    return listSuccess(reply, matched, matched.length);
  });

  app.get('/v1/specimens', async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = await repos.specimens.list(q.data); return listSuccess(reply, data, count);
  });
  app.get('/v1/specimens/:id', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.specimens.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, 'Specimen not found.');
  });
}
