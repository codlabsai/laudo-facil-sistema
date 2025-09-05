import { FastifyInstance } from "fastify";
import * as ctrl from "./controller";
import { ensureAuth } from "../../middleware/auth";

export async function registerTemplatesRoutes(app: FastifyInstance) {
  // ===== TEMPLATES =====
  
  // Rotas públicas (sem autenticação obrigatória)
  app.get("/templates", ctrl.list); // Lista templates (públicos + próprios se autenticado)
  app.get("/templates/:id", ctrl.read); // Busca template (público ou próprio)
  app.get("/templates/:id/with-sections", ctrl.readWithSections); // Busca template com seções
  
  // Rotas que requerem autenticação
  await app.register(async function (fastify) {
    fastify.addHook("preHandler", ensureAuth);
    
    // CRUD de templates
    fastify.post("/templates", ctrl.create);
    fastify.patch("/templates/:id", ctrl.update);
    fastify.delete("/templates/:id", ctrl.remove);
    
    // Ativação de templates
    fastify.patch("/templates/:id/activate", ctrl.activate);
    
    // Publicação de templates (admin only)
    fastify.patch("/templates/:id/publish", ctrl.publish);
    
    // ===== TEMPLATE SECTIONS =====
    
    // CRUD de seções
    fastify.get("/templates/:templateId/sections", ctrl.listSections);
    fastify.post("/templates/:templateId/sections", ctrl.createSection);
    fastify.get("/sections/:id", ctrl.readSection);
    fastify.patch("/sections/:id", ctrl.updateSection);
    fastify.delete("/sections/:id", ctrl.removeSection);
    
    // Reordenação de seções
    fastify.patch("/templates/:templateId/sections/reorder", ctrl.reorderSections);
  });
}
