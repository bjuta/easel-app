import { FastifyReply, FastifyRequest } from 'fastify';
import { appEnv } from '../config/env.js';

export async function authMiddleware(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const isPublicRoute = request.url === '/health' || request.url === '/v1/health';
  if (isPublicRoute) return;

  if (request.url.startsWith('/v1')) {
    if (!appEnv.AUTH_REQUIRED && appEnv.NODE_ENV === 'development') {
      request.user = { userId: null, organizationId: null };
      return;
    }

    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      reply.code(401).send({ data: null, error: 'Authorization token is required.', requestId: request.requestId });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      reply.code(401).send({ data: null, error: 'Authorization token is invalid.', requestId: request.requestId });
      return;
    }

    // TODO: Replace placeholder verification with real Supabase JWT verification using SUPABASE_JWT_SECRET.
    request.user = { userId: 'placeholder-user', organizationId: (request.headers['x-organization-id'] as string) ?? null };
  }
}
