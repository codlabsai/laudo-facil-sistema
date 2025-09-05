import { supabase } from "../../config/supabase";
import * as documentRepo from "./repository";
import * as templateRepo from "../templates/repository";
import { AppError } from "../../shared/errors";
import { SaveAsTemplateRequest, SaveAsTemplateResponse } from "./save-template.dto";

/**
 * Converte um documento em template preservando a estrutura recursiva
 */
export async function saveDocumentAsTemplate(
  documentId: string,
  input: SaveAsTemplateRequest,
  userId: string
): Promise<SaveAsTemplateResponse> {
  // Verifica se o documento existe e se o usuário tem acesso
  const document = await documentRepo.read(documentId);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode converter o documento em template", 403);
  }
  
  // Verifica se o documento está em um status válido para conversão
  if (document.status === "rascunho") {
    throw new AppError("Não é possível converter documento em rascunho para template", 400);
  }
  
  // Busca as seções do documento
  const documentSections = await documentRepo.listSections(documentId);
  
  if (!documentSections || documentSections.length === 0) {
    throw new AppError("Documento deve ter pelo menos uma seção para ser convertido em template", 400);
  }
  
  // Cria o template
  const template = await templateRepo.create({
    nome: input.nome,
    titulo: input.titulo,
    publico: false, // Templates sempre nascem privados
    ativado: false, // Templates sempre nascem desativados
    owner_user_id: userId
  });
  
  // Converte seções do documento para seções de template
  const sectionsConverted = await convertDocumentSectionsToTemplate(
    template.id,
    documentSections,
    input.copy_descriptions
  );
  
  return {
    template_id: template.id,
    nome: template.nome,
    titulo: template.titulo,
    sections_copied: sectionsConverted,
    message: `Documento convertido em template com sucesso. ${sectionsConverted} seções copiadas.`
  };
}

/**
 * Converte seções de documento para seções de template recursivamente
 */
async function convertDocumentSectionsToTemplate(
  templateId: string,
  documentSections: any[],
  copyDescriptions: boolean
): Promise<number> {
  if (!documentSections || documentSections.length === 0) {
    return 0;
  }
  
  // Mapeia IDs antigos para novos
  const idMapping: Record<string, string> = {};
  let sectionsCount = 0;
  
  // Função recursiva para processar seções
  async function processSections(sections: any[], parentId: string | null = null): Promise<void> {
    for (const section of sections) {
      // Cria a seção do template
      const templateSection = await templateRepo.createSection({
        template_id: templateId,
        nivel: section.nivel,
        titulo: section.titulo,
        descricao_base: copyDescriptions ? (section.descricao || "") : "",
        ordem: section.ordem,
        parent_id: parentId
      });
      
      // Mapeia o ID antigo para o novo
      idMapping[section.id] = templateSection.id;
      sectionsCount++;
      
      // Processa seções filhas recursivamente
      if (section.children && section.children.length > 0) {
        await processSections(section.children, templateSection.id);
      }
    }
  }
  
  // Processa todas as seções
  await processSections(documentSections);
  
  return sectionsCount;
}

/**
 * Lista templates criados a partir de documentos do usuário
 */
export async function listTemplatesFromDocuments(userId: string) {
  const { data, error } = await supabase
    .from("templates")
    .select(`
      id,
      nome,
      titulo,
      publico,
      ativado,
      created_at,
      updated_at
    `)
    .eq("owner_user_id", userId)
    .order("created_at", { ascending: false });
    
  if (error) throw error;
  return data;
}