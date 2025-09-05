import { FastifyInstance } from "fastify";
import * as ctrl from "../../src/modules/parameters/controller";

/**
 * Rotas de teste para parâmetros (sem autenticação)
 */
export async function registerParametersRoutesTest(app: FastifyInstance) {
  await app.register(async function (fastify) {
    // Sem middleware de autenticação para testes
    fastify.get("/parameters", ctrl.list);
    fastify.post("/parameters", ctrl.create);
    fastify.get("/parameters/:id", ctrl.read);
    fastify.patch("/parameters/:id", ctrl.update);
    fastify.delete("/parameters/:id", ctrl.remove);
  });
}