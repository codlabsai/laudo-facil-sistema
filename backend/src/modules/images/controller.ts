import { FastifyReply, FastifyRequest } from "fastify";
import * as service from "./service";
import { 
  UploadImageSchema,
  LinkImageToDocumentSchema,
  UpdateImageInDocumentSchema,
  ReorderImagesSchema,
  ListImagesFiltersSchema
} from "./dto";
import { supabase } from "../../config/supabase";
import archiver from "archiver";
import { pipeline } from "stream/promises";
import { ZodError } from "zod";

interface AuthenticatedRequest extends FastifyRequest {
  user?: {
    id: string;
    email: string;
  };
}

/**
 * Upload de uma nova imagem
 */
export async function uploadImage(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const data = await req.file();
    
    if (!data) {
      return reply.status(400).send({ error: "Nenhum arquivo enviado" });
    }

    // Validar se é uma imagem
    if (!data.mimetype.startsWith('image/')) {
      return reply.status(400).send({ error: "Arquivo deve ser uma imagem" });
    }

    // Converter stream para buffer
    const buffer = await data.toBuffer();
    
    const result = await service.uploadImage(
      buffer,
      data.filename,
      data.mimetype,
      req.user!.id
    );

    reply.status(201).send(result);
  } catch (error: any) {
    if (error instanceof ZodError) {
      reply.status(400).send({ 
        error: JSON.stringify(error.errors) 
      });
    } else {
      reply.status(error.statusCode || 500).send({ 
        error: error.message || "Erro interno do servidor" 
      });
    }
  }
}

/**
 * Lista imagens do usuário
 */
export async function listUserImages(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const filters = ListImagesFiltersSchema.parse(req.query);
    const images = await service.listUserImages(req.user!.id, filters);
    
    // Adicionar URLs públicas
    const imagesWithUrls = images.map(img => ({
      ...img,
      url: supabase.storage.from("images").getPublicUrl(img.storage_path).data.publicUrl
    }));
    
    reply.send(imagesWithUrls);
  } catch (error: any) {
    if (error instanceof ZodError) {
      reply.status(400).send({ 
        error: JSON.stringify(error.errors) 
      });
    } else {
      reply.status(error.statusCode || 500).send({ 
        error: error.message || "Erro interno do servidor" 
      });
    }
  }
}

/**
 * Busca uma imagem específica
 */
export async function getImage(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const image = await service.getImageUrl(id, req.user!.id);
    reply.send(image);
  } catch (error: any) {
    if (error instanceof ZodError) {
      reply.status(400).send({ 
        error: JSON.stringify(error.errors) 
      });
    } else {
      reply.status(error.statusCode || 500).send({ 
        error: error.message || "Erro interno do servidor" 
      });
    }
  }
}

/**
 * Remove uma imagem
 */
export async function deleteImage(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    await service.deleteImage(id, req.user!.id);
    reply.status(204).send();
  } catch (error: any) {
    if (error instanceof ZodError) {
      reply.status(400).send({ 
        error: JSON.stringify(error.errors) 
      });
    } else {
      reply.status(error.statusCode || 500).send({ 
        error: error.message || "Erro interno do servidor" 
      });
    }
  }
}

/**
 * Vincula uma imagem a um documento
 */
export async function linkImageToDocument(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const { documentId } = req.params as { documentId: string };
    const payload = LinkImageToDocumentSchema.parse(req.body);
    
    const result = await service.linkImageToDocument(
      documentId,
      payload,
      req.user!.id
    );
    
    reply.status(201).send(result);
  } catch (error: any) {
    if (error instanceof ZodError) {
      reply.status(400).send({ 
        error: JSON.stringify(error.errors) 
      });
    } else {
      reply.status(error.statusCode || 500).send({ 
        error: error.message || "Erro interno do servidor" 
      });
    }
  }
}

/**
 * Lista imagens de um documento
 */
export async function listDocumentImages(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const { documentId } = req.params as { documentId: string };
    const { section_id } = req.query as { section_id?: string };
    
    const images = await service.listDocumentImages(
      documentId,
      req.user!.id,
      section_id
    );
    
    reply.send(images);
  } catch (error: any) {
    reply.status(error.statusCode || 500).send({ 
      error: error.message || "Erro interno do servidor" 
    });
  }
}

/**
 * Atualiza metadados de uma imagem no documento
 */
export async function updateImageInDocument(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const { documentId, imageId } = req.params as { documentId: string; imageId: string };
    const payload = UpdateImageInDocumentSchema.parse(req.body);
    
    const result = await service.updateImageInDocument(
      documentId,
      imageId,
      payload,
      req.user!.id
    );
    
    reply.send(result);
  } catch (error: any) {
    reply.status(error.statusCode || 500).send({ 
      error: error.message || "Erro interno do servidor" 
    });
  }
}

/**
 * Remove uma imagem de um documento
 */
export async function unlinkImageFromDocument(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const { documentId, imageId } = req.params as { documentId: string; imageId: string };
    
    await service.unlinkImageFromDocument(
      documentId,
      imageId,
      req.user!.id
    );
    
    reply.status(204).send();
  } catch (error: any) {
    reply.status(error.statusCode || 500).send({ 
      error: error.message || "Erro interno do servidor" 
    });
  }
}

/**
 * Reordena imagens no documento
 */
export async function reorderDocumentImages(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const { documentId } = req.params as { documentId: string };
    const payload = ReorderImagesSchema.parse(req.body);
    
    const result = await service.reorderDocumentImages(
      documentId,
      payload,
      req.user!.id
    );
    
    reply.send(result);
  } catch (error: any) {
    if (error instanceof ZodError) {
      reply.status(400).send({ 
        error: JSON.stringify(error.errors) 
      });
    } else {
      reply.status(error.statusCode || 500).send({ 
        error: error.message || "Erro interno do servidor" 
      });
    }
  }
}

/**
 * Download de todas as imagens do documento em ZIP
 */
export async function downloadDocumentImagesZip(req: AuthenticatedRequest, reply: FastifyReply) {
  try {
    const { documentId } = req.params as { documentId: string };
    
    const zipData = await service.downloadDocumentImagesZip(
      documentId,
      req.user!.id
    );
    
    // Configurar headers para download
    const filename = `${zipData.document_title.replace(/[^a-zA-Z0-9]/g, '_')}_imagens.zip`;
    reply.header('Content-Type', 'application/zip');
    reply.header('Content-Disposition', `attachment; filename="${filename}"`);
    
    // Criar arquivo ZIP
    const archive = archiver('zip', {
      zlib: { level: 9 } // Máxima compressão
    });
    
    // Pipe do archive para a resposta
    reply.raw.on('close', () => {
      archive.destroy();
    });
    
    archive.pipe(reply.raw);
    
    // Adicionar cada imagem ao ZIP
    for (const img of zipData.images) {
      try {
        const { data: fileData } = await supabase.storage
          .from("images")
          .download(img.storage_path);
        
        if (fileData) {
          const buffer = Buffer.from(await fileData.arrayBuffer());
          archive.append(buffer, { name: img.filename });
          
          // Adicionar legenda se existir
          if (img.legenda) {
            const legendaFilename = img.filename.replace(/\.[^.]+$/, '_legenda.txt');
            archive.append(img.legenda, { name: legendaFilename });
          }
        }
      } catch (error) {
        console.error(`Erro ao baixar imagem ${img.filename}:`, error);
      }
    }
    
    // Finalizar o ZIP
    await archive.finalize();
    
  } catch (error: any) {
    reply.status(error.statusCode || 500).send({ 
      error: error.message || "Erro interno do servidor" 
    });
  }
}

// Manter compatibilidade com padrão existente (deprecated)
export async function list(req: AuthenticatedRequest, reply: FastifyReply) {
  return listUserImages(req, reply);
}

export async function create(req: AuthenticatedRequest, reply: FastifyReply) {
  reply.status(400).send({ error: "Use /upload para enviar imagens" });
}

export async function read(req: AuthenticatedRequest, reply: FastifyReply) {
  return getImage(req, reply);
}

export async function update(req: AuthenticatedRequest, reply: FastifyReply) {
  reply.status(400).send({ error: "Use endpoints específicos para atualizar imagens" });
}

export async function remove(req: AuthenticatedRequest, reply: FastifyReply) {
  return deleteImage(req, reply);
}
