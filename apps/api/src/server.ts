import Fastify from 'fastify';
import { appEnv } from './config/env.js';
import { authMiddleware } from './middleware/auth.js';
import { registerCors } from './middleware/cors.js';
import { registerErrorHandler } from './middleware/error-handler.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerV1Routes } from './routes/v1/index.js';

export function createServer() {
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
  void registerCors(app);
  void registerHealthRoutes(app);
  void registerV1Routes(app);

  return app;
}
