import { FastifyInstance } from "fastify";
import * as ctrl from "./controller";
import { ensureAuth } from "../../middleware/auth";

export function registerAIRoutes(app: FastifyInstance) {
  app.addHook("preHandler", ensureAuth);
  app.get("/ai", ctrl.list);           // placeholder
  app.post("/ai", ctrl.create);        // ex: /ai/suggest-text em iteração futura
  app.get("/ai/:id", ctrl.read);
  app.patch("/ai/:id", ctrl.update);
  app.delete("/ai/:id", ctrl.remove);
}
