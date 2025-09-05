import { supabase } from "../../config/supabase";
import { ListTemplatesQuery, TemplateSectionResponse } from "./dto";

const templatesTable = "templates";
const sectionsTable = "template_sections";

// ===== TEMPLATES =====

/**
 * Lista templates com filtros opcionais
 */
export async function list(filters: ListTemplatesQuery = {}) {
  let query = supabase.from(templatesTable).select("*");
  
  if (filters.publico !== undefined) {
    query = query.eq("publico", filters.publico);
  }
  
  if (filters.ativado !== undefined) {
    query = query.eq("ativado", filters.ativado);
  }
  
  if (filters.owner_user_id) {
    query = query.eq("owner_user_id", filters.owner_user_id);
  }
  
  if (filters.search) {
    query = query.or(`nome.ilike.%${filters.search}%,titulo.ilike.%${filters.search}%`);
  }
  
  const limit = filters.limit || 50;
  const offset = filters.offset || 0;
  
  query = query.range(offset, offset + limit - 1).order("created_at", { ascending: false });
  
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/**
 * Cria um novo template
 */
export async function create(payload: any) {
  const { data, error } = await supabase.from(templatesTable).insert(payload).select("*").single();
  if (error) throw error;
  return data;
}

/**
 * Busca um template por ID
 */
export async function read(id: string) {
  const { data, error } = await supabase.from(templatesTable).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Busca um template com suas seções (estrutura recursiva)
 */
export async function readWithSections(id: string) {
  // Busca o template
  const template = await read(id);
  if (!template) return null;
  
  // Busca todas as seções do template
  const { data: sections, error } = await supabase
    .from(sectionsTable)
    .select("*")
    .eq("template_id", id)
    .order("ordem", { ascending: true });
    
  if (error) throw error;
  
  // Organiza as seções em estrutura hierárquica
  const sectionsTree = buildSectionsTree(sections || []);
  
  return {
    ...template,
    sections: sectionsTree
  };
}

/**
 * Atualiza um template
 */
export async function update(id: string, payload: any) {
  const { data, error } = await supabase.from(templatesTable).update(payload).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

/**
 * Remove um template e suas seções
 */
export async function remove(id: string) {
  // Primeiro remove todas as seções
  const { error: sectionsError } = await supabase.from(sectionsTable).delete().eq("template_id", id);
  if (sectionsError) throw sectionsError;
  
  // Depois remove o template
  const { error } = await supabase.from(templatesTable).delete().eq("id", id);
  if (error) throw error;
  return true;
}

/**
 * Verifica se um template tem laudos associados
 */
export async function hasAssociatedDocuments(id: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("documents")
    .select("id")
    .eq("template_id_origem", id)
    .limit(1);
    
  if (error) throw error;
  return (data?.length || 0) > 0;
}

// ===== TEMPLATE SECTIONS =====

/**
 * Lista seções de um template
 */
export async function listSections(templateId: string) {
  const { data, error } = await supabase
    .from(sectionsTable)
    .select("*")
    .eq("template_id", templateId)
    .order("ordem", { ascending: true });
    
  if (error) throw error;
  return buildSectionsTree(data || []);
}

/**
 * Cria uma nova seção de template
 */
export async function createSection(payload: any) {
  const { data, error } = await supabase.from(sectionsTable).insert(payload).select("*").single();
  if (error) throw error;
  return data;
}

/**
 * Busca uma seção por ID
 */
export async function readSection(id: string) {
  const { data, error } = await supabase.from(sectionsTable).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Atualiza uma seção
 */
export async function updateSection(id: string, payload: any) {
  const { data, error } = await supabase.from(sectionsTable).update(payload).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

/**
 * Remove uma seção e suas subseções recursivamente
 */
export async function removeSection(id: string) {
  // Busca todas as subseções recursivamente
  const childSections = await getChildSectionsRecursive(id);
  
  // Remove todas as subseções primeiro
  if (childSections.length > 0) {
    const childIds = childSections.map(s => s.id);
    const { error: childError } = await supabase.from(sectionsTable).delete().in("id", childIds);
    if (childError) throw childError;
  }
  
  // Remove a seção principal
  const { error } = await supabase.from(sectionsTable).delete().eq("id", id);
  if (error) throw error;
  return true;
}

/**
 * Reordena seções de um template
 */
export async function reorderSections(templateId: string, sectionOrders: { id: string; ordem: number }[]) {
  const updates = sectionOrders.map(({ id, ordem }) => 
    supabase.from(sectionsTable).update({ ordem }).eq("id", id)
  );
  
  const results = await Promise.all(updates);
  
  for (const result of results) {
    if (result.error) throw result.error;
  }
  
  return true;
}

/**
 * Conta o número de seções de nível 1 de um template
 */
export async function countTopLevelSections(templateId: string): Promise<number> {
  const { count, error } = await supabase
    .from(sectionsTable)
    .select("*", { count: "exact", head: true })
    .eq("template_id", templateId)
    .eq("nivel", 1);
    
  if (error) throw error;
  return count || 0;
}

// ===== HELPER FUNCTIONS =====

/**
 * Constrói árvore hierárquica de seções
 */
function buildSectionsTree(sections: any[]): TemplateSectionResponse[] {
  const sectionMap = new Map<string, TemplateSectionResponse>();
  const rootSections: TemplateSectionResponse[] = [];
  
  // Primeiro, cria o mapa de todas as seções
  sections.forEach(section => {
    sectionMap.set(section.id, { ...section, children: [] });
  });
  
  // Depois, organiza a hierarquia
  sections.forEach(section => {
    const sectionWithChildren = sectionMap.get(section.id)!;
    
    if (section.parent_id) {
      const parent = sectionMap.get(section.parent_id);
      if (parent) {
        parent.children = parent.children || [];
        parent.children.push(sectionWithChildren);
      }
    } else {
      rootSections.push(sectionWithChildren);
    }
  });
  
  return rootSections;
}

/**
 * Busca todas as subseções de uma seção recursivamente
 */
async function getChildSectionsRecursive(parentId: string): Promise<any[]> {
  const { data: directChildren, error } = await supabase
    .from(sectionsTable)
    .select("*")
    .eq("parent_id", parentId);
    
  if (error) throw error;
  
  let allChildren = directChildren || [];
  
  // Para cada filho direto, busca seus filhos recursivamente
  for (const child of directChildren || []) {
    const grandChildren = await getChildSectionsRecursive(child.id);
    allChildren = allChildren.concat(grandChildren);
  }
  
  return allChildren;
}
