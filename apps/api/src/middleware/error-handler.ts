import { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    const statusCode = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;
    request.log.error({ requestId: request.requestId, message: error.message }, 'request_failed');
    reply.code(statusCode).send({
      data: null,
      error: statusCode === 500 ? 'Internal server error.' : error.message,
      requestId: request.requestId
    });
  });
}
