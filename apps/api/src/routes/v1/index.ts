import { FastifyInstance } from 'fastify';
import { appEnv } from '../../config/env.js';
import { healthCheck } from '../../db/client.js';
import { queueStatus } from '../../jobs/queue.js';
import { storageStatus } from '../../storage/client.js';
import { registerWave1Routes } from './wave1.js';

export async function registerV1Routes(app: FastifyInstance): Promise<void> {
  app.get('/v1/health', async () => ({
    status: 'ok',
    service: appEnv.SERVICE_NAME,
    environment: appEnv.NODE_ENV,
    version: appEnv.VERSION,
    timestamp: new Date().toISOString()
  }));

  app.get('/v1/diagnostics', async (request) => {
    const database = await healthCheck();
    return {
      data: {
        service: appEnv.SERVICE_NAME,
        environment: appEnv.NODE_ENV,
        apiVersion: 'v1',
        database,
        storage: storageStatus(),
        queue: queueStatus(),
        cors: appEnv.allowedOrigins.length > 0 ? 'configured' : 'missing'
      },
      error: null,
      requestId: request.requestId
    };
  });

  await registerWave1Routes(app);
}

