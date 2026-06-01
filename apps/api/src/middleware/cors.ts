import cors from '@fastify/cors';
import { FastifyInstance } from 'fastify';
import { appEnv } from '../config/env.js';

export async function registerCors(app: FastifyInstance): Promise<void> {
  await app.register(cors, {
    origin: (origin: string | undefined, cb: (err: Error | null, allow: boolean) => void) => {
      // Server-to-server requests and health checks may not send Origin.
      if (!origin) return cb(null, true);
      const isLocalWildcard = appEnv.NODE_ENV === 'development' && appEnv.allowedOrigins.includes('*');
      // Support GitHub Codespaces preview origins: https://*.app.github.dev
      const isCodespaces = /^https:\/\/[a-zA-Z0-9-]+-[0-9]+-[a-zA-Z0-9]+\.app\.github\.dev$/.test(origin) ||
        /^https:\/\/.*\.preview\.app\.github\.dev$/.test(origin);
      const isAllowed = isLocalWildcard || appEnv.allowedOrigins.includes(origin) || isCodespaces;
      return cb(isAllowed ? null : new Error('Origin not allowed by CORS'), isAllowed);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Organization-ID'],
    exposedHeaders: ['X-Request-ID']
  });
}
