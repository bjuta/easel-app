import { FastifyInstance } from 'fastify';
import { appEnv } from '../config/env.js';

export async function registerHealthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => ({
    status: 'ok',
    service: appEnv.SERVICE_NAME,
    environment: appEnv.NODE_ENV,
    version: appEnv.VERSION,
    timestamp: new Date().toISOString()
  }));
}
