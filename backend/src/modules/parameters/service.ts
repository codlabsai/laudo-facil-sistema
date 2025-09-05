import * as repo from "./repository";
import { CreateParameterRequest, UpdateParameterRequest, ListParametersQuery, ParameterResponse } from "./dto";

/**
 * Lista parâmetros com filtros e controle de acesso
 */
export async function list(query: ListParametersQuery = {}, userId?: string): Promise<ParameterResponse[]> {
  // Se não há usuário logado, só retorna parâmetros globais
  if (!userId) {
    query.escopo = 'global';
  }
  
  return repo.list(query, userId);
}

/**
 * Cria um novo parâmetro
 */
export async function create(input: CreateParameterRequest, userId?: string): Promise<ParameterResponse> {
  // Verifica se a chave já existe
  const existing = await repo.findByKey(input.chave);
  if (existing) {
    throw new Error('Parameter key already exists');
  }

  // Define o owner baseado no escopo
  const ownerUserId = input.escopo === 'usuario' ? userId : null;
  
  const parameterData = {
    ...input,
    owner_user_id: ownerUserId,
    bloqueado: false, // Novos parâmetros não são bloqueados por padrão
    valor_ext: null
  };

  return repo.create(parameterData);
}

/**
 * Busca um parâmetro por ID com controle de acesso
 */
export async function read(id: string, userId?: string): Promise<ParameterResponse | null> {
  const parameter = await repo.read(id);
  
  if (!parameter) {
    return null;
  }

  // Verifica permissão de acesso
  if (parameter.escopo === 'usuario' && parameter.owner_user_id !== userId) {
    return null;
  }

  return parameter;
}

/**
 * Atualiza um parâmetro com validações de permissão
 */
export async function update(id: string, input: UpdateParameterRequest, userId?: string): Promise<ParameterResponse | null> {
  const parameter = await repo.read(id);
  
  if (!parameter) {
    return null;
  }

  // Verifica permissões
  if (parameter.bloqueado) {
    throw new Error('Parameter is locked and cannot be modified');
  }

  if (parameter.escopo === 'usuario' && parameter.owner_user_id !== userId) {
    throw new Error('Permission denied: cannot modify parameter from another user');
  }

  return repo.update(id, input);
}

/**
 * Remove um parâmetro com validações de permissão
 */
export async function remove(id: string, userId?: string): Promise<boolean> {
  const parameter = await repo.read(id);
  
  if (!parameter) {
    return false;
  }

  // Verifica permissões
  if (parameter.bloqueado) {
    throw new Error('Parameter is locked and cannot be deleted');
  }

  if (parameter.escopo === 'usuario' && parameter.owner_user_id !== userId) {
    throw new Error('Permission denied: cannot delete parameter from another user');
  }

  return repo.remove(id);
}

/**
 * Busca parâmetro por chave (para uso em templates)
 */
export async function getByKey(key: string, userId?: string): Promise<ParameterResponse | null> {
  const parameter = await repo.findByKey(key);
  
  if (!parameter) {
    return null;
  }

  // Verifica permissão de acesso
  if (parameter.escopo === 'usuario' && parameter.owner_user_id !== userId) {
    return null;
  }

  return parameter;
}
