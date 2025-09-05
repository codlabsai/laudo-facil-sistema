import * as repo from "./repository";
import { CreateTextBlockRequest, UpdateTextBlockRequest, ListTextBlocksQuery, TextBlockResponse } from "./dto";

/**
 * Lista blocos de texto com filtros e controle de acesso
 */
export async function list(query: ListTextBlocksQuery = {}, userId?: string): Promise<TextBlockResponse[]> {
  // Se não há usuário logado, só retorna blocos globais
  if (!userId) {
    query.escopo = 'global';
  }
  
  return repo.list(query, userId);
}

/**
 * Cria um novo bloco de texto
 */
export async function create(input: CreateTextBlockRequest, userId?: string): Promise<TextBlockResponse> {
  // Verifica se já existe um bloco com o mesmo título no mesmo escopo
  const existing = await repo.findByTitle(input.titulo, input.escopo, userId);
  if (existing) {
    throw new Error('Text block with this title already exists in this scope');
  }

  // Define o owner baseado no escopo
  const ownerUserId = input.escopo === 'usuario' ? userId : null;
  
  const textBlockData = {
    ...input,
    owner_user_id: ownerUserId
  };

  return repo.create(textBlockData);
}

/**
 * Busca um bloco de texto por ID com controle de acesso
 */
export async function read(id: string, userId?: string): Promise<TextBlockResponse | null> {
  const textBlock = await repo.read(id);
  
  if (!textBlock) {
    return null;
  }

  // Verifica permissão de acesso
  if (textBlock.escopo === 'usuario' && textBlock.owner_user_id !== userId) {
    return null;
  }

  return textBlock;
}

/**
 * Atualiza um bloco de texto com validações de permissão
 */
export async function update(id: string, input: UpdateTextBlockRequest, userId?: string): Promise<TextBlockResponse | null> {
  const textBlock = await repo.read(id);
  
  if (!textBlock) {
    return null;
  }

  // Verifica permissões
  if (textBlock.escopo === 'usuario' && textBlock.owner_user_id !== userId) {
    throw new Error('Permission denied: cannot modify text block from another user');
  }

  // Se está alterando o título, verifica se não há conflito
  if (input.titulo && input.titulo !== textBlock.titulo) {
    const existing = await repo.findByTitle(input.titulo, textBlock.escopo, userId);
    if (existing && existing.id !== id) {
      throw new Error('Text block with this title already exists in this scope');
    }
  }

  return repo.update(id, input);
}

/**
 * Remove um bloco de texto com validações de permissão
 */
export async function remove(id: string, userId?: string): Promise<boolean> {
  const textBlock = await repo.read(id);
  
  if (!textBlock) {
    return false;
  }

  // Verifica permissões
  if (textBlock.escopo === 'usuario' && textBlock.owner_user_id !== userId) {
    throw new Error('Permission denied: cannot delete text block from another user');
  }

  return repo.remove(id);
}

/**
 * Busca blocos de texto por título (para uso em templates)
 */
export async function getByTitle(title: string, userId?: string): Promise<TextBlockResponse | null> {
  // Primeiro tenta buscar um bloco do usuário, depois global
  if (userId) {
    const userBlock = await repo.findByTitle(title, 'usuario', userId);
    if (userBlock) {
      return userBlock;
    }
  }
  
  // Se não encontrou do usuário ou não há usuário, busca global
  return repo.findByTitle(title, 'global');
}