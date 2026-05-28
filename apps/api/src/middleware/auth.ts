import { FastifyReply, FastifyRequest } from 'fastify';
import { appEnv } from '../config/env.js';

function parseJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const payload = Buffer.from(parts[1], 'base64url').toString('utf8');
    return JSON.parse(payload) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function authMiddleware(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const isPublicRoute = request.url === '/health' || request.url === '/v1/health';
  if (isPublicRoute) return;

  if (request.url.startsWith('/v1')) {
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

    const payload = parseJwtPayload(token);
    if (!payload || typeof payload.sub !== 'string') {
      reply.code(401).send({ data: null, error: 'Authorization token is invalid.', requestId: request.requestId });
      return;
    }

    if (!appEnv.AUTH_REQUIRED) {
      request.user = {
        userId: String(payload.sub),
        email: typeof payload.email === 'string' ? payload.email : null,
        globalRole: typeof payload.global_role === 'string' ? payload.global_role : null,
        organizationId: (request.headers['x-organization-id'] as string) ?? null,
      };
      return;
    }

    request.user = {
      userId: String(payload.sub),
      email: typeof payload.email === 'string' ? payload.email : null,
      globalRole: typeof payload.global_role === 'string' ? payload.global_role : null,
      organizationId: (request.headers['x-organization-id'] as string) ?? null,
    };
  }
}
