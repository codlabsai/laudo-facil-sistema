import { FastifyInstance } from "fastify";
import * as ctrl from "./controller";
import { ensureAuth } from "../../middleware/auth";

export function registerAdminRoutes(app: FastifyInstance) {
  app.addHook("preHandler", ensureAuth);
  app.get("/admin", ctrl.list);         // placeholder
  app.post("/admin", ctrl.create);      // placeholder
  app.get("/admin/:id", ctrl.read);     // placeholder
  app.patch("/admin/:id", ctrl.update); // placeholder
  app.delete("/admin/:id", ctrl.remove);// placeholder
}
