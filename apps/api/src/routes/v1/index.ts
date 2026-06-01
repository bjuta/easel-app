import { FastifyInstance } from 'fastify';
import { appEnv } from '../../config/env.js';
import { getLastDbCheckAt, healthCheck } from '../../db/client.js';
import { getMigrationStatus } from '../../db/migration-status.js';
import { queueStatus } from '../../jobs/queue.js';
import { getStorageDriverStatus, getStorageStatus } from '../../storage/client.js';
import { getMemberships, isProductAdmin } from '../../services/authz.js';
import { registerWave1Routes } from './wave1.js';
import { registerAiRoutes } from './ai.js';
import { registerArtDirectionRoutes } from './art-direction.js';
import { registerArtDirectionReviewActivationRoutes } from './art-direction-review-activation.js';
import { registerCanvasInstanceRoutes } from './canvas-instances.js';

export async function registerV1Routes(app: FastifyInstance): Promise<void> {
  app.get('/v1/health', async () => ({
    status: 'ok',
    service: appEnv.SERVICE_NAME,
    environment: appEnv.NODE_ENV,
    version: appEnv.VERSION,
    timestamp: new Date().toISOString()
  }));

  app.get('/v1/me', async (request, reply) => {
    if (!request.user?.userId) {
      reply.code(401);
      return { data: null, error: 'Authentication required.', requestId: request.requestId };
    }
    const memberships = await getMemberships(request.user.userId);
    return {
      data: {
        userId: request.user.userId,
        email: request.user.email,
        globalRole: request.user.globalRole,
        isProductAdmin: isProductAdmin(request.user),
        memberships: memberships.map((membership) => ({
          ...membership,
          organizationName: null,
        })),
        activeOrganizationId: memberships[0]?.organizationId ?? null,
        planLabel: 'Starter',
      },
      error: null,
      requestId: request.requestId,
    };
  });

  app.get('/v1/diagnostics', async (request, reply) => {
    if (!request.user || !isProductAdmin(request.user)) {
      reply.code(403);
      return { data: null, error: 'Forbidden.', requestId: request.requestId };
    }
    const dbReachability = await healthCheck();
    const migrationStatus = await getMigrationStatus();
    const database = dbReachability === 'missing' ? 'missing' : dbReachability;
    return {
      data: {
        service: appEnv.SERVICE_NAME,
        environment: appEnv.NODE_ENV,
        apiVersion: 'v1',
        database,
        repositoryDriver: appEnv.REPOSITORY_DRIVER,
        migrationStatus,
        lastDbCheckAt: getLastDbCheckAt(),
        storage: await getStorageStatus(),
        storageDriver: getStorageDriverStatus(),
        storageBucket: appEnv.STORAGE_BUCKET ? 'configured' : 'missing',
        queue: queueStatus(),
        cors: appEnv.allowedOrigins.length > 0 ? 'configured' : 'missing'
      },
      error: null,
      requestId: request.requestId
    };
  });

  await registerWave1Routes(app);
  await registerAiRoutes(app);
  await registerArtDirectionRoutes(app);
  await registerArtDirectionReviewActivationRoutes(app);
  await registerCanvasInstanceRoutes(app);
}
