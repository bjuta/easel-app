import { randomUUID } from 'node:crypto';
import { FastifyReply, FastifyRequest } from 'fastify';

declare module 'fastify' {
  interface FastifyRequest {
    requestId: string;
    user?: { userId: string | null; email: string | null; globalRole: string | null; organizationId: string | null };
  }
}

export async function requestIdMiddleware(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const inboundId = request.headers['x-request-id'];
  const requestId = typeof inboundId === 'string' && inboundId.trim().length > 0 ? inboundId : `req_${randomUUID()}`;
  request.requestId = requestId;
  reply.header('X-Request-ID', requestId);
}
