import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getWave1Repositories } from '../../repositories/index.js';
import { listFailure, singleFailure, singleSuccess } from '../../utils/api-response.js';
import { hasOrganizationAccess, isProductAdmin } from '../../services/authz.js';
import {
  activateReviewItem,
  deactivateReviewItem,
} from '../../services/artDirection/activationService.js';

const idParamSchema = z.object({ id: z.string().min(1) });
const reviewActionSchema = z.object({
  action: z.enum(['approve', 'reject', 'request_changes']),
  notes: z.string().optional(),
});
const statsQuerySchema = z.object({
  organizationId: z.string().min(1).optional(),
});

type RouteUser = { userId: string; globalRole: string | null };

type ReplyLike = { code: (n: number) => void };

function requireAuth(req: { user?: RouteUser | null }, reply: ReplyLike) {
  if (!req.user?.userId) {
    reply.code(401);
    return { ok: false as const, error: 'Authentication required.', user: null };
  }
  return { ok: true as const, userId: req.user.userId, user: req.user };
}

async function requireOrgAccess(
  user: RouteUser | null,
  organizationId: string,
  reply: ReplyLike,
) {
  if (!user) {
    reply.code(401);
    return { ok: false as const, error: 'Authentication required.' };
  }
  if (isProductAdmin(user)) return { ok: true as const };
  const allowed = await hasOrganizationAccess(user.userId, organizationId);
  if (!allowed) {
    reply.code(403);
    return { ok: false as const, error: 'Forbidden.' };
  }
  return { ok: true as const };
}

async function requireProductAdmin(user: RouteUser | null, reply: ReplyLike) {
  if (!user) {
    reply.code(401);
    return { ok: false as const, error: 'Authentication required.' };
  }
  if (!isProductAdmin(user)) {
    reply.code(403);
    return { ok: false as const, error: 'Product admin access required.' };
  }
  return { ok: true as const };
}

const knowledgeRepos = (repos: Awaited<ReturnType<typeof getWave1Repositories>>) => ({
  art_direction_constitutions: repos.artDirectionConstitutions,
  art_direction_taxonomies: repos.artDirectionTaxonomies,
  art_direction_reference_schools: repos.artDirectionRefSchools,
  art_direction_surface_systems: repos.artDirectionSurfaceSystems,
  art_direction_specimens: repos.artDirectionSpecimens,
  art_direction_schemas: repos.artDirectionSchemas,
  art_direction_examples: repos.artDirectionExamples,
});

export async function registerArtDirectionReviewActivationRoutes(app: FastifyInstance): Promise<void> {
  const repos = await getWave1Repositories();

  app.get('/v1/art-direction/knowledge/stats', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return listFailure(reply, auth.error, 401);

    const q = statsQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message, 400);

    if (q.data.organizationId) {
      const access = await requireOrgAccess(auth.user, q.data.organizationId, reply);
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

  app.post('/v1/art-direction/reviews/:id/action', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    const b = reviewActionSchema.safeParse(req.body || {});
    if (!p.success || !b.success) return singleFailure(reply, 'Invalid request.', 400);

    const item = await repos.artDirectionReviews.get(p.data.id);
    if (!item) return singleFailure(reply, 'Review item not found.', 404);

    const organizationId = String(item.organizationId || '');
    if (organizationId) {
      const access = await requireOrgAccess(auth.user, organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const nextStatus = b.data.action === 'request_changes' ? 'needs_changes' : b.data.action === 'reject' ? 'rejected' : 'approved';
    const updated = await repos.artDirectionReviews.update(p.data.id, {
      status: nextStatus,
      reviewNotes: b.data.notes ?? item.reviewNotes ?? null,
      reviewedByUserId: auth.userId,
      reviewedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return updated ? singleSuccess(reply, updated) : singleFailure(reply, 'Review item not found.', 404);
  });

  app.post('/v1/art-direction/reviews/:id/activate', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.artDirectionReviews.get(p.data.id);
    if (!item) return singleFailure(reply, 'Review item not found.', 404);

    const organizationId = String(item.organizationId || '');
    if (organizationId) {
      const access = await requireOrgAccess(auth.user, organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await activateReviewItem(p.data.id, auth.userId, {
      researchPacks: repos.researchPacks,
      artDirectionReviews: repos.artDirectionReviews,
      activationLogs: repos.activationLogs,
      knowledgeRepos: knowledgeRepos(repos),
    });

    return result.success ? singleSuccess(reply, result) : singleFailure(reply, result.error || 'Activation failed.', 400);
  });

  app.post('/v1/art-direction/reviews/:id/deactivate', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const item = await repos.artDirectionReviews.get(p.data.id);
    if (!item) return singleFailure(reply, 'Review item not found.', 404);

    const organizationId = String(item.organizationId || '');
    if (organizationId) {
      const access = await requireOrgAccess(auth.user, organizationId, reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const result = await deactivateReviewItem(p.data.id, auth.userId, {
      researchPacks: repos.researchPacks,
      artDirectionReviews: repos.artDirectionReviews,
      activationLogs: repos.activationLogs,
      knowledgeRepos: knowledgeRepos(repos),
    });

    return result.success ? singleSuccess(reply, result) : singleFailure(reply, result.error || 'Deactivation failed.', 400);
  });
}
