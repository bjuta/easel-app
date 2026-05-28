import { randomUUID } from 'node:crypto';
import { FastifyInstance } from 'fastify';
import { getWave1Repositories } from '../../repositories/index.js';
import { z } from 'zod';
import { assetCompleteSchema, assetUploadUrlSchema, basicBodySchema, brandBodySchema, idParamSchema, listQuerySchema, orgBodySchema } from '../../services/wave1-schemas.js';
import { listFailure, listSuccess, mutationSuccess, singleFailure, singleSuccess } from '../../utils/api-response.js';
import { getStorageService } from '../../storage/client.js';
import { addOwnerMembership, getMemberships, hasOrganizationAccess, isProductAdmin } from '../../services/authz.js';


const safeFilename = (name: string) => name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 128);
const PENDING_UPLOAD_TTL_MS = 60 * 60 * 1000;

export async function registerWave1Routes(app: FastifyInstance): Promise<void> {
  const repos = await getWave1Repositories();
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

  app.get('/v1/templates/families', async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = await repos.templateFamilies.list(q.data); return listSuccess(reply, data, count);
  });
  app.get('/v1/templates/families/:id', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.templateFamilies.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, 'Template family not found.');
  });
  app.get('/v1/templates/matched', async (_req, reply) => listSuccess(reply, []));

  app.get('/v1/specimens', async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = await repos.specimens.list(q.data); return listSuccess(reply, data, count);
  });
  app.get('/v1/specimens/:id', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = await repos.specimens.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, 'Specimen not found.');
  });
}
