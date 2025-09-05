import * as repo from "./repository";
import { 
  CreateTemplateRequest, 
  UpdateTemplateRequest, 
  ListTemplatesQuery,
  CreateTemplateSectionRequest,
  UpdateTemplateSectionRequest,
  ActivateTemplateRequest,
  PublishTemplateRequest
} from "./dto";
import { AppError } from "../../shared/errors";

// ===== TEMPLATES =====

/**
 * Lista templates com filtros
 */
export async function list(filters: ListTemplatesQuery = {}, userId?: string) {
  // Se não for admin, só pode ver templates públicos ou próprios
  if (userId && !filters.owner_user_id) {
    // Para usuários normais, mostrar templates públicos + próprios
    const publicTemplates = await repo.list({ ...filters, publico: true });
    const ownTemplates = await repo.list({ ...filters, owner_user_id: userId, publico: false });
    
    // Combinar e remover duplicatas
    const allTemplates = [...publicTemplates, ...ownTemplates];
    const uniqueTemplates = allTemplates.filter((template, index, self) => 
      index === self.findIndex(t => t.id === template.id)
    );
    
    return uniqueTemplates;
  }
  
  return repo.list(filters);
}

/**
 * Cria um novo template
 */
export async function create(input: CreateTemplateRequest, userId: string) {
  const payload = {
    ...input,
    owner_user_id: userId,
    publico: false, // Templates sempre nascem privados
    ativado: false  // Templates sempre nascem desativados
  };
  
  return repo.create(payload);
}

/**
 * Busca um template por ID
 */
export async function read(id: string, userId?: string) {
  const template = await repo.read(id);
  
  if (!template) {
    throw new AppError("Template não encontrado", 404);
  }
  
  // Verifica permissão de acesso
  if (!template.publico && template.owner_user_id !== userId) {
    throw new AppError("Acesso negado", 403);
  }
  
  return template;
}

/**
 * Busca um template com suas seções
 */
export async function readWithSections(id: string, userId?: string) {
  const template = await repo.readWithSections(id);
  
  if (!template) {
    throw new AppError("Template não encontrado", 404);
  }
  
  // Verifica permissão de acesso
  if (!template.publico && template.owner_user_id !== userId) {
    throw new AppError("Acesso negado", 403);
  }
  
  return template;
}

/**
 * Atualiza um template
 */
export async function update(id: string, input: UpdateTemplateRequest, userId: string) {
  const template = await repo.read(id);
  
  if (!template) {
    throw new AppError("Template não encontrado", 404);
  }
  
  // Só o dono pode editar
  if (template.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode editar o template", 403);
  }
  
  // Verifica se tem laudos associados
  const hasDocuments = await repo.hasAssociatedDocuments(id);
  if (hasDocuments) {
    throw new AppError("Não é possível alterar template com laudos associados. Considere criar uma nova versão.", 400);
  }
  
  return repo.update(id, input);
}

/**
 * Remove um template
 */
export async function remove(id: string, userId: string) {
  const template = await repo.read(id);
  
  if (!template) {
    throw new AppError("Template não encontrado", 404);
  }
  
  // Só o dono pode deletar
  if (template.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode deletar o template", 403);
  }
  
  // Verifica se tem laudos associados
  const hasDocuments = await repo.hasAssociatedDocuments(id);
  if (hasDocuments) {
    throw new AppError("Não é possível deletar template com laudos associados", 400);
  }
  
  return repo.remove(id);
}

/**
 * Ativa/desativa um template
 */
export async function activate(id: string, input: ActivateTemplateRequest, userId: string) {
  const template = await repo.read(id);
  
  if (!template) {
    throw new AppError("Template não encontrado", 404);
  }
  
  // Só o dono pode ativar/desativar
  if (template.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode ativar/desativar o template", 403);
  }
  
  // Se está tentando ativar, verifica se tem pelo menos 1 seção de nível 1
  if (input.ativado) {
    const topLevelCount = await repo.countTopLevelSections(id);
    if (topLevelCount === 0) {
      throw new AppError("Template deve ter pelo menos uma seção de nível 1 para ser ativado", 400);
    }
  }
  
  return repo.update(id, { ativado: input.ativado });
}

/**
 * Publica/despublica um template (admin only)
 */
export async function publish(id: string, input: PublishTemplateRequest, userId: string, isAdmin: boolean) {
  if (!isAdmin) {
    throw new AppError("Apenas administradores podem publicar templates", 403);
  }
  
  const template = await repo.read(id);
  
  if (!template) {
    throw new AppError("Template não encontrado", 404);
  }
  
  return repo.update(id, { publico: input.publico });
}

// ===== TEMPLATE SECTIONS =====

/**
 * Lista seções de um template
 */
export async function listSections(templateId: string, userId?: string) {
  // Verifica se o usuário tem acesso ao template
  await read(templateId, userId);
  
  return repo.listSections(templateId);
}

/**
 * Cria uma nova seção
 */
export async function createSection(templateId: string, input: CreateTemplateSectionRequest, userId: string) {
  const template = await repo.read(templateId);
  
  if (!template) {
    throw new AppError("Template não encontrado", 404);
  }
  
  // Só o dono pode adicionar seções
  if (template.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode adicionar seções ao template", 403);
  }
  
  // Verifica se tem laudos associados
  const hasDocuments = await repo.hasAssociatedDocuments(templateId);
  if (hasDocuments) {
    throw new AppError("Não é possível alterar template com laudos associados", 400);
  }
  
  // Valida nível da seção
  if (input.parent_id) {
    const parentSection = await repo.readSection(input.parent_id);
    if (!parentSection) {
      throw new AppError("Seção pai não encontrada", 404);
    }
    
    if (parentSection.template_id !== templateId) {
      throw new AppError("Seção pai não pertence ao template especificado", 400);
    }
    
    // Verifica se o nível é válido (pai + 1)
    if (input.nivel !== parentSection.nivel + 1) {
      throw new AppError(`Nível deve ser ${parentSection.nivel + 1} para esta seção pai`, 400);
    }
    
    if (input.nivel > 5) {
      throw new AppError("Nível máximo de seções é 5", 400);
    }
  } else {
    // Se não tem pai, deve ser nível 1
    if (input.nivel !== 1) {
      throw new AppError("Seções sem pai devem ser de nível 1", 400);
    }
  }
  
  const payload = {
    ...input,
    template_id: templateId
  };
  
  return repo.createSection(payload);
}

/**
 * Busca uma seção por ID
 */
export async function readSection(id: string, userId?: string) {
  const section = await repo.readSection(id);
  
  if (!section) {
    throw new AppError("Seção não encontrada", 404);
  }
  
  // Verifica se o usuário tem acesso ao template
  await read(section.template_id, userId);
  
  return section;
}

/**
 * Atualiza uma seção
 */
export async function updateSection(id: string, input: UpdateTemplateSectionRequest, userId: string) {
  const section = await repo.readSection(id);
  
  if (!section) {
    throw new AppError("Seção não encontrada", 404);
  }
  
  const template = await repo.read(section.template_id);
  
  // Só o dono pode editar seções
  if (template?.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode editar seções do template", 403);
  }
  
  // Verifica se tem laudos associados
  const hasDocuments = await repo.hasAssociatedDocuments(section.template_id);
  if (hasDocuments) {
    throw new AppError("Não é possível alterar template com laudos associados", 400);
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
  
  const template = await repo.read(section.template_id);
  
  // Só o dono pode remover seções
  if (template?.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode remover seções do template", 403);
  }
  
  // Verifica se tem laudos associados
  const hasDocuments = await repo.hasAssociatedDocuments(section.template_id);
  if (hasDocuments) {
    throw new AppError("Não é possível alterar template com laudos associados", 400);
  }
  
  return repo.removeSection(id);
}

/**
 * Reordena seções de um template
 */
export async function reorderSections(
  templateId: string, 
  sectionOrders: { id: string; ordem: number }[], 
  userId: string
) {
  const template = await repo.read(templateId);
  
  if (!template) {
    throw new AppError("Template não encontrado", 404);
  }
  
  // Só o dono pode reordenar seções
  if (template.owner_user_id !== userId) {
    throw new AppError("Apenas o proprietário pode reordenar seções do template", 403);
  }
  
  // Verifica se tem laudos associados
  const hasDocuments = await repo.hasAssociatedDocuments(templateId);
  if (hasDocuments) {
    throw new AppError("Não é possível alterar template com laudos associados", 400);
  }
  
  // Valida se todas as seções pertencem ao template
  for (const { id } of sectionOrders) {
    const section = await repo.readSection(id);
    if (!section || section.template_id !== templateId) {
      throw new AppError(`Seção ${id} não pertence ao template especificado`, 400);
    }
  }
  
  return repo.reorderSections(templateId, sectionOrders);
}
