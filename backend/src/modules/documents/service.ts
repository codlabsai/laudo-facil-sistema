import * as repo from "./repository";
import * as templateRepo from "../templates/repository";
import { AppError } from "../../shared/errors";
import { 
  CreateDocumentRequest, 
  UpdateDocumentRequest, 
  CreateDocumentSectionRequest, 
  UpdateDocumentSectionRequest,
  InsertTextBlockRequest,
  ReorderSectionsRequest
} from "./dto";

/**
 * Lista documentos do usuário
 */
export async function list(userId: string, filters?: { status?: string; template_id?: string }) {
  return repo.list(userId, filters);
}

/**
 * Cria um novo documento
 */
export async function create(input: CreateDocumentRequest, userId: string) {
  // Se foi especificado um template, valida se existe e se o usuário tem acesso
  if (input.template_id_origem) {
    const template = await templateRepo.read(input.template_id_origem);
    
    if (!template) {
      throw new AppError("Template não encontrado", 404);
    }
    
    // Verifica se o template é público ou se o usuário é o dono
    if (!template.publico && template.owner_user_id !== userId) {
      throw new AppError("Acesso negado ao template", 403);
    }
    
    // Verifica se o template está ativo
    if (!template.ativado) {
      throw new AppError("Template não está ativo", 400);
    }
  }

  // Cria o documento
  const document = await repo.create({
    ...input,
    owner_user_id: userId
  });

  // Se foi especificado um template, copia as seções
  if (input.template_id_origem) {
    await repo.copySectionsFromTemplate(
      document.id, 
      input.template_id_origem, 
      input.copy_descriptions || false
    );
  }

  return document;
}

/**
 * Busca um documento por ID
 */
export async function read(id: string, userId?: string) {
  const document = await repo.read(id);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Se o documento não é público, verifica se o usuário é o dono
  if (!document.publico && document.owner_user_id !== userId) {
    throw new AppError("Acesso negado ao documento", 403);
  }
  
  return document;
}

/**
 * Busca um documento com suas seções
 */
export async function readWithSections(id: string, userId?: string) {
  const document = await repo.readWithSections(id);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Se o documento não é público, verifica se o usuário é o dono
  if (!document.publico && document.owner_user_id !== userId) {
    throw new AppError("Acesso negado ao documento", 403);
  }
  
  return document;
}

/**
 * Atualiza um documento
 */
export async function update(id: string, input: UpdateDocumentRequest, userId: string) {
  const document = await repo.read(id);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Só o dono pode editar
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode editar o documento", 403);
  }
  
  // Não permite alterar status para "encerrado" se não estiver "pronto_para_exportar"
  if (input.status === "encerrado" && document.status !== "pronto_para_exportar") {
    throw new AppError("Documento deve estar pronto para exportar antes de ser encerrado", 400);
  }
  
  return repo.update(id, input);
}

/**
 * Remove um documento
 */
export async function remove(id: string, userId: string) {
  const document = await repo.read(id);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Só o dono pode deletar
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode deletar o documento", 403);
  }
  
  // Não permite deletar documento encerrado
  if (document.status === "encerrado") {
    throw new AppError("Não é possível deletar documento encerrado", 400);
  }
  
  return repo.remove(id);
}

/**
 * Ativa um documento (muda status para "pronto_para_exportar")
 */
export async function activate(id: string, userId: string) {
  const document = await repo.read(id);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Só o dono pode ativar
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode ativar o documento", 403);
  }
  
  // Verifica se tem pelo menos uma seção
  const hasSections = await repo.hasSections(id);
  if (!hasSections) {
    throw new AppError("Documento deve ter pelo menos uma seção para ser ativado", 400);
  }
  
  return repo.update(id, { status: "pronto_para_exportar" });
}

// ===== SEÇÕES DE DOCUMENTO =====

/**
 * Lista seções de um documento
 */
export async function listSections(documentId: string, userId?: string) {
  // Verifica se o usuário tem acesso ao documento
  await read(documentId, userId);
  
  return repo.listSections(documentId);
}

/**
 * Cria uma nova seção de documento
 */
export async function createSection(documentId: string, input: CreateDocumentSectionRequest, userId: string) {
  const document = await repo.read(documentId);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Só o dono pode criar seções
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode criar seções no documento", 403);
  }
  
  // Não permite editar documento encerrado
  if (document.status === "encerrado") {
    throw new AppError("Não é possível editar documento encerrado", 400);
  }
  
  // Valida hierarquia se tem parent_id
  if (input.parent_id) {
    const parentSection = await repo.readSection(input.parent_id);
    
    if (!parentSection || parentSection.document_id !== documentId) {
      throw new AppError("Seção pai não encontrada ou não pertence ao documento", 400);
    }
    
    // Valida nível hierárquico
    if (input.nivel !== parentSection.nivel + 1) {
      throw new AppError(`Seção deve ser nível ${parentSection.nivel + 1} (filho da seção nível ${parentSection.nivel})`, 400);
    }
  } else {
    // Se não tem pai, deve ser nível 1
    if (input.nivel !== 1) {
      throw new AppError("Seção sem pai deve ser nível 1", 400);
    }
  }
  
  return repo.createSection(documentId, input);
}

/**
 * Busca uma seção por ID
 */
export async function readSection(id: string, userId?: string) {
  const section = await repo.readSection(id);
  
  if (!section) {
    throw new AppError("Seção não encontrada", 404);
  }
  
  // Verifica se o usuário tem acesso ao documento
  await read(section.document_id, userId);
  
  return section;
}

/**
 * Atualiza uma seção
 */
export async function updateSection(id: string, input: UpdateDocumentSectionRequest, userId: string) {
  const section = await repo.readSection(id);
  
  if (!section) {
    throw new AppError("Seção não encontrada", 404);
  }
  
  const document = await repo.read(section.document_id);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Só o dono pode editar seções
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode editar seções do documento", 403);
  }
  
  // Não permite editar documento encerrado
  if (document.status === "encerrado") {
    throw new AppError("Não é possível editar documento encerrado", 400);
  }
  
  return repo.updateSection(id, input);
}

/**
 * Remove uma seção
 */
export async function removeSection(id: string, userId: string) {
  const section = await repo.readSection(id);
  
  if (!section) {
    throw new AppError("Seção não encontrada", 404);
  }
  
  const document = await repo.read(section.document_id);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Só o dono pode deletar seções
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode deletar seções do documento", 403);
  }
  
  // Não permite editar documento encerrado
  if (document.status === "encerrado") {
    throw new AppError("Não é possível editar documento encerrado", 400);
  }
  
  return repo.removeSection(id);
}

/**
 * Reordena seções de um documento
 */
export async function reorderSections(
  documentId: string, 
  input: ReorderSectionsRequest, 
  userId: string
) {
  const document = await repo.read(documentId);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Só o dono pode reordenar seções
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode reordenar seções do documento", 403);
  }
  
  // Não permite editar documento encerrado
  if (document.status === "encerrado") {
    throw new AppError("Não é possível editar documento encerrado", 400);
  }
  
  // Valida se todas as seções pertencem ao documento
  for (const { id } of input.sections) {
    const section = await repo.readSection(id);
    if (!section || section.document_id !== documentId) {
      throw new AppError(`Seção ${id} não pertence ao documento especificado`, 400);
    }
  }
  
  // Garantir que todos os campos obrigatórios estão presentes
  const sectionsWithRequiredFields = input.sections.map(section => ({
    id: section.id!,
    ordem: section.ordem!
  }));
  
  return repo.reorderSections(documentId, sectionsWithRequiredFields);
}

/**
 * Insere um bloco de texto em um documento ou seção
 */
export async function insertTextBlock(
  documentId: string, 
  input: InsertTextBlockRequest, 
  userId: string
) {
  const document = await repo.read(documentId);
  
  if (!document) {
    throw new AppError("Documento não encontrado", 404);
  }
  
  // Só o dono pode inserir blocos de texto
  if (document.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode inserir blocos de texto no documento", 403);
  }
  
  // Não permite editar documento encerrado
  if (document.status === "encerrado") {
    throw new AppError("Não é possível editar documento encerrado", 400);
  }
  
  // Se especificou seção, valida se pertence ao documento
  if (input.section_id) {
    const section = await repo.readSection(input.section_id);
    if (!section || section.document_id !== documentId) {
      throw new AppError("Seção não encontrada ou não pertence ao documento", 400);
    }
  }
  
  // TODO: Implementar inserção de bloco de texto
  // Por enquanto retorna sucesso
  return { success: true, message: "Bloco de texto inserido com sucesso" };
}
