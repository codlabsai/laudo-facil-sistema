import { FastifyInstance } from "fastify";
import { ensureAuth } from "../../middleware/auth";
import * as controller from "./controller";

/**
 * Registra todas as rotas de documentos
 */
export async function documentRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", ensureAuth);

  // ===== ROTAS DE DOCUMENTOS =====
  
  // Lista documentos do usuário (com filtros opcionais)
  fastify.get("/documents", controller.list);
  
  // Cria um novo documento (opcionalmente a partir de um template)
  fastify.post("/documents", controller.create);
  
  // Busca um documento por ID
  fastify.get("/documents/:id", controller.read);
  
  // Busca um documento com suas seções
  fastify.get("/documents/:id/with-sections", controller.readWithSections);
  
  // Atualiza um documento
  fastify.put("/documents/:id", controller.update);
  
  // Remove um documento
  fastify.delete("/documents/:id", controller.remove);
  
  // Ativa um documento (muda status para "pronto_para_exportar")
  fastify.post("/documents/:id/activate", controller.activate);
  
  // ===== ROTAS DE SEÇÕES DE DOCUMENTO =====
  
  // Lista seções de um documento
  fastify.get("/documents/:id/sections", controller.listSections);
  
  // Cria uma nova seção em um documento
  fastify.post("/documents/:id/sections", controller.createSection);
  
  // Busca uma seção específica
  fastify.get("/documents/sections/:sectionId", controller.readSection);
  
  // Atualiza uma seção
  fastify.put("/documents/sections/:sectionId", controller.updateSection);
  
  // Remove uma seção
  fastify.delete("/documents/sections/:sectionId", controller.removeSection);
  
  // Reordena seções de um documento
  fastify.post("/documents/:id/sections/reorder", controller.reorderSections);
  
  // Insere um bloco de texto em um documento ou seção
  fastify.post("/documents/:id/text-blocks", controller.insertTextBlock);
  
  // Converte um documento em template
  fastify.post("/documents/:id/save-as-template", controller.saveAsTemplate);
}
