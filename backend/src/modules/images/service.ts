import * as repo from "./repository";
import { supabase } from "../../config/supabase";
import { AppError } from "../../shared/errors";
import { 
  UploadImageRequest, 
  LinkImageToDocumentRequest, 
  UpdateImageInDocumentRequest,
  ReorderImagesRequest,
  ListImagesFilters 
} from "./dto";
import { v4 as uuidv4 } from "uuid";
import sharp from "sharp";
import path from "path";

const STORAGE_BUCKET = "images";
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg", 
  "image/png",
  "image/webp",
  "image/gif"
];

/**
 * Faz upload de uma imagem com compactação automática
 */
export async function uploadImage(
  file: Buffer,
  originalFilename: string,
  mimeType: string,
  userId: string
) {
  // Validar tipo de arquivo
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new AppError("Tipo de arquivo não suportado. Use JPEG, PNG, WebP ou GIF.", 400);
  }

  // Validar tamanho do arquivo
  if (file.length > MAX_FILE_SIZE) {
    throw new AppError("Arquivo muito grande. Tamanho máximo: 10MB.", 400);
  }

  // Gerar nome único para o arquivo
  const fileId = uuidv4();
  const fileExtension = path.extname(originalFilename).toLowerCase();
  const filename = `${fileId}${fileExtension}`;
  const storagePath = `${userId}/${filename}`;

  let processedBuffer = file;
  let compressed = false;

  // Compactar imagem se necessário (exceto GIF)
  if (mimeType !== "image/gif") {
    try {
      const image = sharp(file);
      const metadata = await image.metadata();
      
      // Redimensionar se muito grande
      if (metadata.width && metadata.width > 1920) {
        image.resize(1920, null, { withoutEnlargement: true });
        compressed = true;
      }
      
      // Aplicar compressão baseada no tipo
      if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
        image.jpeg({ quality: 85, progressive: true });
        compressed = true;
      } else if (mimeType === "image/png") {
        image.png({ compressionLevel: 8, progressive: true });
        compressed = true;
      } else if (mimeType === "image/webp") {
        image.webp({ quality: 85 });
        compressed = true;
      }
      
      processedBuffer = await image.toBuffer();
    } catch (error) {
      console.error("Erro ao processar imagem:", error);
      // Se falhar na compressão, usar arquivo original
      processedBuffer = file;
      compressed = false;
    }
  }

  // Upload para Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, processedBuffer, {
      contentType: mimeType,
      upsert: false
    });

  if (uploadError) {
    throw new AppError(`Erro no upload: ${uploadError.message}`, 500);
  }

  // Salvar metadados no banco
  const imageData = {
    filename,
    original_filename: originalFilename,
    file_size: processedBuffer.length,
    mime_type: mimeType,
    storage_path: storagePath,
    owner_user_id: userId,
    compressed
  };

  const image = await repo.createImage(imageData);
  return image;
}

/**
 * Lista imagens do usuário
 */
export async function listUserImages(userId: string, filters?: ListImagesFilters) {
  return repo.listUserImages(userId, filters);
}

/**
 * Busca uma imagem por ID
 */
export async function getImage(id: string, userId: string) {
  const image = await repo.readImage(id);
  
  if (!image) {
    throw new AppError("Imagem não encontrada", 404);
  }

  // Verificar se o usuário é o proprietário
  if (image.owner_user_id !== userId) {
    throw new AppError("Acesso negado", 403);
  }

  return image;
}

/**
 * Gera URL pública para uma imagem
 */
export async function getImageUrl(id: string, userId: string) {
  const image = await getImage(id, userId);
  
  const { data } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(image.storage_path);

  return {
    ...image,
    url: data.publicUrl
  };
}

/**
 * Remove uma imagem do storage e banco
 */
export async function deleteImage(id: string, userId: string) {
  const image = await getImage(id, userId);

  // Verificar se a imagem está vinculada a algum documento
  const { data: linkedDocuments } = await supabase
    .from("document_images")
    .select("document_id")
    .eq("image_id", id)
    .limit(1);

  if (linkedDocuments && linkedDocuments.length > 0) {
    throw new AppError("Não é possível excluir imagem vinculada a documentos", 400);
  }

  // Remover do storage
  const { error: storageError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([image.storage_path]);

  if (storageError) {
    console.error("Erro ao remover do storage:", storageError);
  }

  // Remover do banco
  await repo.removeImage(id);
  return true;
}

/**
 * Vincula uma imagem a um documento/seção
 */
export async function linkImageToDocument(
  documentId: string,
  payload: LinkImageToDocumentRequest,
  userId: string
) {
  // Verificar se a imagem existe e pertence ao usuário
  await getImage(payload.image_id, userId);

  // Verificar se o documento existe e pertence ao usuário
  const { data: document } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("owner_user_id", userId)
    .single();

  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }

  // Se section_id foi informado, verificar se existe
  if (payload.section_id) {
    const { data: section } = await supabase
      .from("document_sections")
      .select("id")
      .eq("id", payload.section_id)
      .eq("document_id", documentId)
      .single();

    if (!section) {
      throw new AppError("Seção não encontrada", 404);
    }
  }

  // Verificar se a imagem já está vinculada ao documento
  const existing = await repo.readDocumentImage(documentId, payload.image_id);
  if (existing) {
    throw new AppError("Imagem já vinculada a este documento", 400);
  }

  return repo.linkImageToDocument(documentId, payload);
}

/**
 * Lista imagens de um documento
 */
export async function listDocumentImages(
  documentId: string, 
  userId: string, 
  sectionId?: string
) {
  // Verificar se o documento pertence ao usuário
  const { data: document } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("owner_user_id", userId)
    .single();

  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }

  const images = await repo.listDocumentImages(documentId, sectionId);
  
  // Adicionar URLs públicas
  return images.map(img => ({
    ...img,
    image: {
      ...img.image,
      url: supabase.storage.from(STORAGE_BUCKET).getPublicUrl(img.image.storage_path).data.publicUrl
    }
  }));
}

/**
 * Atualiza metadados de uma imagem no documento
 */
export async function updateImageInDocument(
  documentId: string,
  imageId: string,
  payload: UpdateImageInDocumentRequest,
  userId: string
) {
  // Verificar se o documento pertence ao usuário
  const { data: document } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("owner_user_id", userId)
    .single();

  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }

  // Verificar se a vinculação existe
  const existing = await repo.readDocumentImage(documentId, imageId);
  if (!existing) {
    throw new AppError("Imagem não vinculada a este documento", 404);
  }

  return repo.updateImageInDocument(documentId, imageId, payload);
}

/**
 * Remove uma imagem de um documento
 */
export async function unlinkImageFromDocument(
  documentId: string,
  imageId: string,
  userId: string
) {
  // Verificar se o documento pertence ao usuário
  const { data: document } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("owner_user_id", userId)
    .single();

  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }

  return repo.unlinkImageFromDocument(documentId, imageId);
}

/**
 * Reordena imagens no documento
 */
export async function reorderDocumentImages(
  documentId: string,
  payload: ReorderImagesRequest,
  userId: string
) {
  // Verificar se o documento pertence ao usuário
  const { data: document } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("owner_user_id", userId)
    .single();

  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }

  // Validar se todas as imagens pertencem ao documento
  const existingImages = await repo.listDocumentImages(documentId);
  const existingIds = existingImages.map(img => img.image_id);
  
  for (const item of payload.images) {
    if (!existingIds.includes(item.image_id)) {
      throw new AppError(`Imagem ${item.image_id} não pertence ao documento`, 400);
    }
  }

  return repo.reorderDocumentImages(documentId, payload.images as { image_id: string; n_global: number }[]);
}

/**
 * Gera arquivo ZIP com todas as imagens do documento
 */
export async function downloadDocumentImagesZip(
  documentId: string,
  userId: string
) {
  // Verificar se o documento pertence ao usuário
  const { data: document } = await supabase
    .from("documents")
    .select("titulo")
    .eq("id", documentId)
    .eq("owner_user_id", userId)
    .single();

  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }

  const images = await repo.listDocumentImages(documentId);
  
  if (images.length === 0) {
    throw new AppError("Nenhuma imagem encontrada no documento", 404);
  }

  // Retornar dados para o controller processar o ZIP
  return {
    document_title: document.titulo,
    images: images.map(img => ({
      filename: `${img.n_global.toString().padStart(3, '0')}_${img.image.original_filename}`,
      storage_path: img.image.storage_path,
      legenda: img.legenda
    }))
  };
}

// Manter compatibilidade com padrão existente
export async function list() {
  throw new AppError("Use listUserImages com userId", 400);
}

export async function create(input: any) {
  throw new AppError("Use uploadImage para criar imagens", 400);
}

export async function read(id: string) {
  throw new AppError("Use getImage com userId", 400);
}

export async function update(id: string, input: any) {
  throw new AppError("Use updateImageInDocument para atualizar metadados", 400);
}

export async function remove(id: string) {
  throw new AppError("Use deleteImage com userId", 400);
}
