import { FastifyInstance } from 'fastify';
import { getWave1Repositories } from '../../repositories/index.js';
import { z } from 'zod';
import { basicBodySchema, brandBodySchema, idParamSchema, listQuerySchema, orgBodySchema } from '../../services/wave1-schemas.js';
import { listFailure, listSuccess, mutationSuccess, singleFailure, singleSuccess } from '../../utils/api-response.js';

export async function registerWave1Routes(app: FastifyInstance): Promise<void> {
  const repos = await getWave1Repositories();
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
  ) => {
    const patchBodySchema = bodySchema.partial();
    app.get(base, async (req, reply) => { const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message); const { data, count } = await repo.list(q.data); return listSuccess(reply, data, count); });
    app.get(`${base}/:id`, async (req, reply) => { const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400); const item = await repo.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, `${base} record not found.`); });
    app.post(base, async (req, reply) => { const b = bodySchema.safeParse(req.body); if (!b.success) return singleFailure(reply, b.error.message, 400); return singleSuccess(reply, await repo.create(b.data)); });
    app.patch(`${base}/:id`, async (req, reply) => { const p = idParamSchema.safeParse(req.params); const b = patchBodySchema.safeParse(req.body); if (!p.success || !b.success) return singleFailure(reply, 'Invalid request.', 400); const item = await repo.update(p.data.id, b.data); return item ? singleSuccess(reply, item) : singleFailure(reply, `${base} record not found.`); });
    app.delete(`${base}/:id`, async (req, reply) => { const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400); const deleted = await repo.delete(p.data.id); return deleted ? mutationSuccess(reply) : singleFailure(reply, `${base} record not found.`); });
  };

  registerCrud('/v1/organizations', repos.organizations, orgBodySchema);
  registerCrud('/v1/brands', repos.brands, brandBodySchema);
  registerCrud('/v1/assets', repos.assets, basicBodySchema);
  registerCrud('/v1/design-schools', repos.designSchools, basicBodySchema);

  app.post('/v1/assets/upload-url', async (_req, reply) => singleFailure(reply, 'Asset upload signing is not configured.', 501));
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
