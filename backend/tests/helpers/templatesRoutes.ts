import { FastifyInstance } from "fastify";
import * as ctrl from "../../src/modules/templates/controller";

/**
 * Rotas de templates para testes (sem autenticação)
 */
export async function registerTemplatesRoutesTest(app: FastifyInstance) {
  // ===== TEMPLATES =====
  
  // Todas as rotas sem autenticação para testes
  app.get("/templates", ctrl.list);
  app.get("/templates/:id", ctrl.read);
  app.get("/templates/:id/with-sections", ctrl.readWithSections);
  app.post("/templates", ctrl.create);
  app.patch("/templates/:id", ctrl.update);
  app.delete("/templates/:id", ctrl.remove);
  app.patch("/templates/:id/activate", ctrl.activate);
  app.patch("/templates/:id/publish", ctrl.publish);
  
  // ===== TEMPLATE SECTIONS =====
  
  app.get("/templates/:templateId/sections", ctrl.listSections);
  app.post("/templates/:templateId/sections", ctrl.createSection);
  app.get("/sections/:id", ctrl.readSection);
  app.patch("/sections/:id", ctrl.updateSection);
  app.delete("/sections/:id", ctrl.removeSection);
  app.patch("/templates/:templateId/sections/reorder", ctrl.reorderSections);
}