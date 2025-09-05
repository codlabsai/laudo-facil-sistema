import { FastifyInstance } from "fastify";
import * as ctrl from "./controller";
import { ensureAuth } from "../../middleware/auth";

/**
 * Registra as rotas do módulo de blocos de texto
 */
export async function registerTextBlocksRoutes(app: FastifyInstance) {
  // Todas as rotas requerem autenticação
  await app.register(async function (fastify) {
    // Middleware de autenticação para todas as rotas
    fastify.addHook('preHandler', ensureAuth);

    // GET /text-blocks - Lista blocos de texto
    fastify.get('/text-blocks', {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            escopo: { type: 'string', enum: ['global', 'user'] },
            search: { type: 'string' },
            limit: { type: 'number', minimum: 1, maximum: 100, default: 20 },
            offset: { type: 'number', minimum: 0, default: 0 }
          }
        }
      }
    }, ctrl.list);

    // POST /text-blocks - Cria novo bloco de texto
    fastify.post('/text-blocks', {
      schema: {
        body: {
          type: 'object',
          required: ['titulo', 'conteudo'],
          properties: {
            titulo: { type: 'string', minLength: 1, maxLength: 255 },
            conteudo: { type: 'string', minLength: 1 },
            escopo: { type: 'string', enum: ['global', 'user'], default: 'user' }
          }
        }
      }
    }, ctrl.create);

    // GET /text-blocks/:id - Busca bloco de texto por ID
    fastify.get('/text-blocks/:id', {
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' }
          }
        }
      }
    }, ctrl.read);

    // PATCH /text-blocks/:id - Atualiza bloco de texto
    fastify.patch('/text-blocks/:id', {
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' }
          }
        },
        body: {
          type: 'object',
          properties: {
            titulo: { type: 'string', minLength: 1, maxLength: 255 },
            conteudo: { type: 'string', minLength: 1 }
          }
        }
      }
    }, ctrl.update);

    // DELETE /text-blocks/:id - Remove bloco de texto
    fastify.delete('/text-blocks/:id', {
      schema: {
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' }
          }
        }
      }
    }, ctrl.remove);
  });
}