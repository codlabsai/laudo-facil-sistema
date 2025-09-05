import { FastifyRequest } from 'fastify';

/**
 * Interface para requisições autenticadas
 */
export interface AuthenticatedRequest extends FastifyRequest {
  userId: string;
  userEmail: string;
}