import { supabase } from "../../config/supabase";
import { CreateDocumentRequest, UpdateDocumentRequest, CreateDocumentSectionRequest, UpdateDocumentSectionRequest } from "./dto";

const documentsTable = "documents";
const sectionsTable = "document_sections";

/**
 * Lista documentos do usuário
 */
export async function list(userId: string, filters?: { status?: string; template_id?: string }) {
  let query = supabase
    .from(documentsTable)
    .select(`
      *,
      template:templates(id, nome, titulo)
    `)
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (filters?.status) {
    query = query.eq("status", filters.status);
  }
  
  if (filters?.template_id) {
    query = query.eq("template_id_origem", filters.template_id);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/**
 * Cria um novo documento
 */
export async function create(payload: CreateDocumentRequest & { owner_user_id: string }) {
  const { data, error } = await supabase
    .from(documentsTable)
    .insert({
      titulo: payload.titulo,
      publico: payload.publico,
      status: payload.status,
      template_id_origem: payload.template_id_origem,
      flag_usa_cabecalho: payload.usar_cabecalho_padrao,
      flag_usa_rodape: payload.usar_rodape_padrao,
      owner_user_id: payload.owner_user_id
    })
    .select("*")
    .single();
    
  if (error) throw error;
  return data;
}

/**
 * Busca um documento por ID
 */
export async function read(id: string) {
  const { data, error } = await supabase
    .from(documentsTable)
    .select(`
      *,
      template:templates(id, nome, titulo)
    `)
    .eq("id", id)
    .maybeSingle();
    
  if (error) throw error;
  return data;
}

/**
 * Busca um documento com suas seções
 */
export async function readWithSections(id: string) {
  const { data, error } = await supabase
    .from(documentsTable)
    .select(`
      *,
      template:templates(id, nome, titulo),
      sections:document_sections(
        id,
        nivel,
        titulo,
        descricao,
        ordem,
        parent_id,
        created_at,
        updated_at
      )
    `)
    .eq("id", id)
    .maybeSingle();
    
  if (error) throw error;
  return data;
}

/**
 * Atualiza um documento
 */
export async function update(id: string, payload: UpdateDocumentRequest) {
  // Mapear campos do DTO para o banco de dados
  const updateData: any = { ...payload };
  
  if (payload.usar_cabecalho_padrao !== undefined) {
    updateData.flag_usa_cabecalho = payload.usar_cabecalho_padrao;
    delete updateData.usar_cabecalho_padrao;
  }
  
  if (payload.usar_rodape_padrao !== undefined) {
    updateData.flag_usa_rodape = payload.usar_rodape_padrao;
    delete updateData.usar_rodape_padrao;
  }
  
  const { data, error } = await supabase
    .from(documentsTable)
    .update(updateData)
    .eq("id", id)
    .select("*")
    .single();
    
  if (error) throw error;
  return data;
}

/**
 * Remove um documento
 */
export async function remove(id: string) {
  const { error } = await supabase
    .from(documentsTable)
    .delete()
    .eq("id", id);
    
  if (error) throw error;
  return true;
}

// ===== SEÇÕES DE DOCUMENTO =====

/**
 * Lista seções de um documento
 */
export async function listSections(documentId: string) {
  const { data, error } = await supabase
    .from(sectionsTable)
    .select("*")
    .eq("document_id", documentId)
    .order("nivel")
    .order("ordem");
    
  if (error) throw error;
  return data;
}

/**
 * Cria uma nova seção de documento
 */
export async function createSection(documentId: string, payload: CreateDocumentSectionRequest) {
  const { data, error } = await supabase
    .from(sectionsTable)
    .insert({
      document_id: documentId,
      nivel: payload.nivel,
      titulo: payload.titulo,
      descricao: payload.descricao,
      ordem: payload.ordem,
      parent_id: payload.parent_id
    })
    .select("*")
    .single();
    
  if (error) throw error;
  return data;
}

/**
 * Busca uma seção por ID
 */
export async function readSection(id: string) {
  const { data, error } = await supabase
    .from(sectionsTable)
    .select("*")
    .eq("id", id)
    .maybeSingle();
    
  if (error) throw error;
  return data;
}

/**
 * Atualiza uma seção
 */
export async function updateSection(id: string, payload: UpdateDocumentSectionRequest) {
  const { data, error } = await supabase
    .from(sectionsTable)
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();
    
  if (error) throw error;
  return data;
}

/**
 * Remove uma seção
 */
export async function removeSection(id: string) {
  const { error } = await supabase
    .from(sectionsTable)
    .delete()
    .eq("id", id);
    
  if (error) throw error;
  return true;
}

/**
 * Copia seções de um template para um documento
 */
export async function copySectionsFromTemplate(
  documentId: string, 
  templateId: string, 
  copyDescriptions: boolean = false
) {
  // Busca seções do template
  const { data: templateSections, error: fetchError } = await supabase
    .from("template_sections")
    .select("*")
    .eq("template_id", templateId)
    .order("nivel")
    .order("ordem");
    
  if (fetchError) throw fetchError;
  
  if (!templateSections || templateSections.length === 0) {
    return [];
  }

  // Mapeia IDs antigos para novos
  const idMapping: Record<string, string> = {};
  const sectionsToInsert = [];

  // Prepara seções para inserção
  for (const section of templateSections) {
    const newSection = {
      document_id: documentId,
      nivel: section.nivel,
      titulo: section.titulo,
      descricao: copyDescriptions ? section.descricao_base : "",
      ordem: section.ordem,
      parent_id: section.parent_id ? idMapping[section.parent_id] : null
    };
    
    sectionsToInsert.push(newSection);
  }

  // Insere seções
  const { data: insertedSections, error: insertError } = await supabase
    .from(sectionsTable)
    .insert(sectionsToInsert)
    .select("*");
    
  if (insertError) throw insertError;
  
  // Atualiza mapeamento de IDs e parent_ids
  for (let i = 0; i < templateSections.length; i++) {
    idMapping[templateSections[i].id] = insertedSections![i].id;
  }

  // Atualiza parent_ids das seções inseridas
  for (let i = 0; i < templateSections.length; i++) {
    const templateSection = templateSections[i];
    const insertedSection = insertedSections![i];
    
    if (templateSection.parent_id && idMapping[templateSection.parent_id]) {
      await supabase
        .from(sectionsTable)
        .update({ parent_id: idMapping[templateSection.parent_id] })
        .eq("id", insertedSection.id);
    }
  }

  return insertedSections;
}

/**
 * Reordena seções de um documento
 */
export async function reorderSections(
  documentId: string, 
  sectionOrders: { id: string; ordem: number }[]
) {
  const updates = sectionOrders.map(({ id, ordem }) => 
    supabase
      .from(sectionsTable)
      .update({ ordem })
      .eq("id", id)
      .eq("document_id", documentId)
  );

  await Promise.all(updates);
  return true;
}

/**
 * Verifica se um documento tem seções
 */
export async function hasSections(documentId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from(sectionsTable)
    .select("id")
    .eq("document_id", documentId)
    .limit(1);
    
  if (error) throw error;
  return (data?.length || 0) > 0;
}
