import { FastifyReply, FastifyRequest } from 'fastify';

const failureMessage = (message: string | undefined, fallback = 'Invalid request.') =>
  message && message.trim() ? message : fallback;

export function listSuccess<T>(reply: FastifyReply, data: T[], count = data.length) {
  return reply.send({ data, error: null, count, requestId: reply.request.requestId });
}

export function singleSuccess<T>(reply: FastifyReply, data: T) {
  return reply.send({ data, error: null, requestId: reply.request.requestId });
}

export function mutationSuccess(reply: FastifyReply) {
  return reply.send({ data: { success: true }, error: null, requestId: reply.request.requestId });
}

export function singleFailure(reply: FastifyReply, message: string | undefined, code = 404) {
  return reply.code(code).send({ data: null, error: failureMessage(message), requestId: reply.request.requestId });
}

export function listFailure(reply: FastifyReply, message: string | undefined, code = 400) {
  return reply.code(code).send({ data: [], error: failureMessage(message), count: 0, requestId: reply.request.requestId });
}

export function parseOrListFailure<T>(
  reply: FastifyReply,
  schema: { safeParse: (input: unknown) => { success: boolean; data?: T; error?: { message: string } } },
  input: unknown
): T | null {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    void listFailure(reply, parsed.error?.message ?? 'Invalid request.', 400);
    return null;
  }
  return parsed.data as T;
}

export function requestContext(request: FastifyRequest) {
  return { requestId: request.requestId };
}
