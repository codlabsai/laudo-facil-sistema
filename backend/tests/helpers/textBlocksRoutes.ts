import { FastifyInstance } from "fastify";
import * as ctrl from "../../src/modules/text_blocks/controller";

/**
 * Rotas de teste para blocos de texto (sem autenticação)
 */
export async function registerTextBlocksRoutesTest(app: FastifyInstance) {
  await app.register(async function (fastify) {
    // Sem middleware de autenticação para testes
    
    // GET /text-blocks - Lista blocos de texto
    fastify.get("/text-blocks", {
      schema: {
        querystring: {
          type: "object",
          properties: {
            escopo: { type: "string", enum: ["global", "usuario"] },
            search: { type: "string" },
            limit: { type: "number", minimum: 1, maximum: 100, default: 20 },
            offset: { type: "number", minimum: 0, default: 0 }
          }
        }
      }
    }, ctrl.list);

    // POST /text-blocks - Cria novo bloco de texto
    fastify.post("/text-blocks", {
      schema: {
        body: {
          type: "object",
          required: ["titulo", "conteudo"],
          properties: {
            titulo: { type: "string", minLength: 1, maxLength: 255 },
            conteudo: { type: "string", minLength: 1 },
            escopo: { type: "string", enum: ["global", "usuario"], default: "usuario" }
          }
        }
      }
    }, ctrl.create);

    // GET /text-blocks/:id - Busca bloco de texto por ID
    fastify.get("/text-blocks/:id", {
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" }
          }
        }
      }
    }, ctrl.read);

    // PATCH /text-blocks/:id - Atualiza bloco de texto
    fastify.patch("/text-blocks/:id", {
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" }
          }
        },
        body: {
          type: "object",
          properties: {
            titulo: { type: "string", minLength: 1, maxLength: 255 },
            conteudo: { type: "string", minLength: 1 }
          }
        }
      }
    }, ctrl.update);

    // DELETE /text-blocks/:id - Remove bloco de texto
    fastify.delete("/text-blocks/:id", {
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" }
          }
        }
      }
    }, ctrl.remove);
  });
}