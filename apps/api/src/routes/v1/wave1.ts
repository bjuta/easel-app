import { FastifyInstance } from 'fastify';
import { assetsRepository, assetFoldersRepository } from '../../repositories/assets.repository.js';
import { brandsRepository } from '../../repositories/brands.repository.js';
import { connectorsRepository, sourcePacksRepository } from '../../repositories/brand-sources.repository.js';
import { designSchoolsRepository } from '../../repositories/design-schools.repository.js';
import { organizationsRepository } from '../../repositories/organizations.repository.js';
import { specimensRepository } from '../../repositories/specimens.repository.js';
import { templateFamiliesRepository } from '../../repositories/templates.repository.js';
import { z } from 'zod';
import { basicBodySchema, brandBodySchema, idParamSchema, listQuerySchema, orgBodySchema } from '../../services/wave1-schemas.js';
import { listFailure, listSuccess, mutationSuccess, singleFailure, singleSuccess } from '../../utils/api-response.js';

export async function registerWave1Routes(app: FastifyInstance): Promise<void> {
  type CrudRepository<TRecord extends { id: string }, TCreateInput extends Record<string, unknown>> = {
    list(filters?: z.infer<typeof listQuerySchema>): { data: TRecord[]; count: number };
    get(id: string): TRecord | null;
    create(input: TCreateInput): TRecord;
    update(id: string, patch: Partial<TCreateInput>): TRecord | null;
    delete(id: string): boolean;
  };

  const registerCrud = <TRecord extends { id: string }, TSchema extends z.ZodObject<z.ZodRawShape>>(
    base: string,
    repo: CrudRepository<TRecord, z.infer<TSchema>>,
    bodySchema: TSchema,
  ) => {
    const patchBodySchema = bodySchema.partial();
    app.get(base, async (req, reply) => { const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message); const { data, count } = repo.list(q.data); return listSuccess(reply, data, count); });
    app.get(`${base}/:id`, async (req, reply) => { const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400); const item = repo.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, `${base} record not found.`); });
    app.post(base, async (req, reply) => { const b = bodySchema.safeParse(req.body); if (!b.success) return singleFailure(reply, b.error.message, 400); return singleSuccess(reply, repo.create(b.data)); });
    app.patch(`${base}/:id`, async (req, reply) => { const p = idParamSchema.safeParse(req.params); const b = patchBodySchema.safeParse(req.body); if (!p.success || !b.success) return singleFailure(reply, 'Invalid request.', 400); const item = repo.update(p.data.id, b.data); return item ? singleSuccess(reply, item) : singleFailure(reply, `${base} record not found.`); });
    app.delete(`${base}/:id`, async (req, reply) => { const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400); const deleted = repo.delete(p.data.id); return deleted ? mutationSuccess(reply) : singleFailure(reply, `${base} record not found.`); });
  };

  registerCrud('/v1/organizations', organizationsRepository, orgBodySchema);
  registerCrud('/v1/brands', brandsRepository, brandBodySchema);
  registerCrud('/v1/assets', assetsRepository, basicBodySchema);
  registerCrud('/v1/design-schools', designSchoolsRepository, basicBodySchema);

  app.post('/v1/assets/upload-url', async (_req, reply) => singleFailure(reply, 'Asset upload signing is not configured.', 501));
  registerCrud('/v1/assets/folders', assetFoldersRepository, basicBodySchema);

  registerCrud('/v1/brand-sources/connectors', connectorsRepository, basicBodySchema);
  registerCrud('/v1/brand-sources/source-packs', sourcePacksRepository, basicBodySchema);
  app.post('/v1/brand-sources/source-packs/:id/duplicate', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400);
    const source = sourcePacksRepository.get(p.data.id); if (!source) return singleFailure(reply, 'Source pack not found.');
    const { id: _ignored, ...rest } = source; const created = sourcePacksRepository.create({ ...(rest as Record<string, unknown>) });
    return singleSuccess(reply, created);
  });
  app.get('/v1/brand-sources/source-packs/:id/assets', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return listFailure(reply, p.error.message, 400);
    const { data } = assetsRepository.list({});
    return listSuccess(reply, data.filter((a) => a.sourcePackId === p.data.id));
  });
  app.get('/v1/brand-sources/dna-suggestions', async (_req, reply) => listSuccess(reply, []));
  app.get('/v1/brand-sources/connectors/:id/sync-runs', async (_req, reply) => listSuccess(reply, []));
  app.get('/v1/brand-sources/readiness-dimensions', async (_req, reply) => listSuccess(reply, []));

  app.get('/v1/templates/families', async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = templateFamiliesRepository.list(q.data); return listSuccess(reply, data, count);
  });
  app.get('/v1/templates/families/:id', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = templateFamiliesRepository.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, 'Template family not found.');
  });
  app.get('/v1/templates/matched', async (_req, reply) => listSuccess(reply, []));

  app.get('/v1/specimens', async (req, reply) => {
    const q = listQuerySchema.safeParse(req.query); if (!q.success) return listFailure(reply, q.error.message);
    const { data, count } = specimensRepository.list(q.data); return listSuccess(reply, data, count);
  });
  app.get('/v1/specimens/:id', async (req, reply) => {
    const p = idParamSchema.safeParse(req.params); if (!p.success) return singleFailure(reply, p.error.message, 400);
    const item = specimensRepository.get(p.data.id); return item ? singleSuccess(reply, item) : singleFailure(reply, 'Specimen not found.');
  });
}
