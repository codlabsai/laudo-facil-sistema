import { FastifyInstance } from "fastify";
import * as ctrl from "./controller";
import { ensureAuth } from "../../middleware/auth";

export async function registerParametersRoutes(app: FastifyInstance) {
  await app.register(async function (fastify) {
    fastify.addHook("preHandler", ensureAuth);
    fastify.get("/parameters", ctrl.list);
    fastify.post("/parameters", ctrl.create);
    fastify.get("/parameters/:id", ctrl.read);
    fastify.patch("/parameters/:id", ctrl.update);
    fastify.delete("/parameters/:id", ctrl.remove);
  });
}
