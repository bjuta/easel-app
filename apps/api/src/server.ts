import Fastify from 'fastify';
import { appEnv } from './config/env.js';
import { authMiddleware } from './middleware/auth.js';
import { registerCors } from './middleware/cors.js';
import { registerErrorHandler } from './middleware/error-handler.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerV1Routes } from './routes/v1/index.js';
import { registerDesignSchoolRoutes } from './routes/v1/design-schools.js';

export async function createServer() {
  const app = Fastify({ logger: { level: appEnv.NODE_ENV === 'development' ? 'debug' : 'info' } });

  app.addHook('onRequest', requestIdMiddleware);
  app.addHook('preHandler', authMiddleware);

  app.addHook('onResponse', async (request, reply) => {
    request.log.info({
      requestId: request.requestId,
      method: request.method,
      path: request.url,
      statusCode: reply.statusCode,
      durationMs: reply.elapsedTime,
      origin: request.headers.origin ?? null,
      organizationId: request.headers['x-organization-id'] ?? null,
      userId: request.user?.userId ?? null
    }, 'request_completed');
  });

  registerErrorHandler(app);

  app.log.info('registering_cors');
  await registerCors(app);

  app.log.info('registering_multipart');
  await app.register(import('@fastify/multipart'), {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB
      files: 1,
    }
  });

  app.log.info('registering_health_routes');
  await registerHealthRoutes(app);

  app.log.info('registering_v1_routes');
  await registerV1Routes(app);
  await registerDesignSchoolRoutes(app);

  app.log.info('routes_registered');

  return app;
}
