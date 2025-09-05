import { supabase } from "../../config/supabase";
import { ListImagesFilters, LinkImageToDocumentRequest, UpdateImageInDocumentRequest } from "./dto";

const imagesTable = "images";
const documentImagesTable = "document_images";

/**
 * Cria uma nova imagem no storage
 */
export async function createImage(payload: {
  filename: string;
  original_filename: string;
  file_size: number;
  mime_type: string;
  storage_path: string;
  owner_user_id: string;
  compressed?: boolean;
}) {
  const { data, error } = await supabase
    .from(imagesTable)
    .insert(payload)
    .select("*")
    .single();
  
  if (error) throw error;
  return data;
}

/**
 * Busca uma imagem por ID
 */
export async function readImage(id: string) {
  const { data, error } = await supabase
    .from(imagesTable)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

/**
 * Remove uma imagem do storage
 */
export async function removeImage(id: string) {
  const { error } = await supabase
    .from(imagesTable)
    .delete()
    .eq("id", id);
  
  if (error) throw error;
  return true;
}

/**
 * Lista imagens do usuário
 */
export async function listUserImages(userId: string, filters?: ListImagesFilters) {
  let query = supabase
    .from(imagesTable)
    .select("*")
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false });

  if (filters?.format) {
    query = query.ilike("mime_type", `%${filters.format}%`);
  }

  if (filters?.limit) {
    query = query.limit(filters.limit);
  }

  if (filters?.offset) {
    query = query.range(filters.offset, filters.offset + (filters.limit || 20) - 1);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/**
 * Vincula uma imagem a um documento/seção
 */
export async function linkImageToDocument(
  documentId: string, 
  payload: LinkImageToDocumentRequest
) {
  // Se n_global não foi informado, calcular o próximo número
  let nGlobal = payload.n_global;
  if (!nGlobal) {
    nGlobal = await getNextGlobalNumber(documentId);
  }

  const linkData = {
    document_id: documentId,
    image_id: payload.image_id,
    section_id: payload.section_id || null,
    n_global: nGlobal,
    legenda: payload.legenda || null
  };

  const { data, error } = await supabase
    .from(documentImagesTable)
    .insert(linkData)
    .select(`
      *,
      image:images(*)
    `)
    .single();
  
  if (error) throw error;
  return data;
}

/**
 * Lista imagens de um documento
 */
export async function listDocumentImages(documentId: string, sectionId?: string) {
  let query = supabase
    .from(documentImagesTable)
    .select(`
      *,
      image:images(*)
    `)
    .eq("document_id", documentId)
    .order("n_global", { ascending: true });

  if (sectionId) {
    query = query.eq("section_id", sectionId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/**
 * Atualiza metadados de uma imagem no documento
 */
export async function updateImageInDocument(
  documentId: string,
  imageId: string,
  payload: UpdateImageInDocumentRequest
) {
  const { data, error } = await supabase
    .from(documentImagesTable)
    .update(payload)
    .eq("document_id", documentId)
    .eq("image_id", imageId)
    .select(`
      *,
      image:images(*)
    `)
    .single();
  
  if (error) throw error;
  return data;
}

/**
 * Remove uma imagem de um documento
 */
export async function unlinkImageFromDocument(documentId: string, imageId: string) {
  // Buscar o n_global da imagem que será removida
  const { data: imageToRemove } = await supabase
    .from(documentImagesTable)
    .select("n_global")
    .eq("document_id", documentId)
    .eq("image_id", imageId)
    .single();

  // Remover a vinculação
  const { error } = await supabase
    .from(documentImagesTable)
    .delete()
    .eq("document_id", documentId)
    .eq("image_id", imageId);
  
  if (error) throw error;

  // Renumerar as imagens restantes
  if (imageToRemove) {
    await renumberImagesAfterRemoval(documentId, imageToRemove.n_global);
  }

  return true;
}

/**
 * Reordena imagens no documento
 */
export async function reorderDocumentImages(
  documentId: string,
  imageOrders: { image_id: string; n_global: number }[]
) {
  // Atualizar cada imagem com seu novo n_global
  const updates = imageOrders.map(({ image_id, n_global }) =>
    supabase
      .from(documentImagesTable)
      .update({ n_global })
      .eq("document_id", documentId)
      .eq("image_id", image_id)
  );

  await Promise.all(updates);

  // Retornar a lista atualizada
  return listDocumentImages(documentId);
}

/**
 * Calcula o próximo número global para o documento
 */
export async function getNextGlobalNumber(documentId: string): Promise<number> {
  const { data, error } = await supabase
    .from(documentImagesTable)
    .select("n_global")
    .eq("document_id", documentId)
    .order("n_global", { ascending: false })
    .limit(1);

  if (error) throw error;
  
  return data && data.length > 0 ? data[0].n_global + 1 : 1;
}

/**
 * Renumera imagens após remoção
 */
async function renumberImagesAfterRemoval(documentId: string, removedNumber: number) {
  const { data: imagesToRenumber } = await supabase
    .from(documentImagesTable)
    .select("image_id, n_global")
    .eq("document_id", documentId)
    .gt("n_global", removedNumber)
    .order("n_global", { ascending: true });

  if (imagesToRenumber && imagesToRenumber.length > 0) {
    const updates = imagesToRenumber.map((img, index) =>
      supabase
        .from(documentImagesTable)
        .update({ n_global: removedNumber + index })
        .eq("document_id", documentId)
        .eq("image_id", img.image_id)
    );

    await Promise.all(updates);
  }
}

/**
 * Busca uma vinculação específica de imagem com documento
 */
export async function readDocumentImage(documentId: string, imageId: string) {
  const { data, error } = await supabase
    .from(documentImagesTable)
    .select(`
      *,
      image:images(*)
    `)
    .eq("document_id", documentId)
    .eq("image_id", imageId)
    .maybeSingle();
  
  if (error) throw error;
  return data;
}

// Manter compatibilidade com padrão existente
export async function list() {
  return listUserImages(""); // Será sobrescrito no service com userId real
}

export async function create(payload: any) {
  return createImage(payload);
}

export async function read(id: string) {
  return readImage(id);
}

export async function update(id: string, payload: any) {
  // Para imagens, update será feito via updateImageInDocument
  throw new Error("Use updateImageInDocument para atualizar metadados da imagem no documento");
}

export async function remove(id: string) {
  return removeImage(id);
}
