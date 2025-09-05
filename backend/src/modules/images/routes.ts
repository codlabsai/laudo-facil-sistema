import { FastifyInstance } from "fastify";
import * as ctrl from "./controller";
import { ensureAuth } from "../../middleware/auth";

export async function registerImagesRoutes(app: FastifyInstance) {
  // Aplicar autenticação a todas as rotas (exceto em testes)
  if (process.env.NODE_ENV !== 'test') {
    app.addHook("preHandler", ensureAuth);
  }
  
  // === ROTAS DE IMAGENS GERAIS ===
  
  /**
   * POST /images/upload - Upload de uma nova imagem
   * Content-Type: multipart/form-data
   * Body: file (imagem)
   */
  app.post("/images/upload", ctrl.uploadImage);
  
  /**
   * GET /images - Lista imagens do usuário
   * Query params: format?, limit?, offset?
   */
  app.get("/images", ctrl.listUserImages);
  
  /**
   * GET /images/:id - Busca uma imagem específica com URL
   */
  app.get("/images/:id", ctrl.getImage);
  
  /**
   * DELETE /images/:id - Remove uma imagem
   */
  app.delete("/images/:id", ctrl.deleteImage);
  
  // === ROTAS DE VINCULAÇÃO COM DOCUMENTOS ===
  
  /**
   * POST /documents/:documentId/images - Vincula uma imagem ao documento
   * Body: { image_id, section_id?, n_global?, legenda? }
   */
  app.post("/documents/:documentId/images", ctrl.linkImageToDocument);
  
  /**
   * GET /documents/:documentId/images - Lista imagens do documento
   * Query params: section_id?
   */
  app.get("/documents/:documentId/images", ctrl.listDocumentImages);
  
  /**
   * PATCH /documents/:documentId/images/:imageId - Atualiza metadados da imagem no documento
   * Body: { section_id?, legenda? }
   */
  app.patch("/documents/:documentId/images/:imageId", ctrl.updateImageInDocument);
  
  /**
   * DELETE /documents/:documentId/images/:imageId - Remove imagem do documento
   */
  app.delete("/documents/:documentId/images/:imageId", ctrl.unlinkImageFromDocument);
  
  /**
   * PUT /documents/:documentId/images/reorder - Reordena imagens no documento
   * Body: { images: [{ image_id, n_global }] }
   */
  app.put("/documents/:documentId/images/reorder", ctrl.reorderDocumentImages);
  
  /**
   * GET /documents/:documentId/images/download - Download ZIP com todas as imagens
   * Response: application/zip
   */
  app.get("/documents/:documentId/images/download", ctrl.downloadDocumentImagesZip);
  
  // === ROTAS DEPRECIADAS (COMPATIBILIDADE) ===
  // Removidas para evitar conflitos - usar apenas as novas rotas
}
