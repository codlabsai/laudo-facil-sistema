import { supabase } from "../../config/supabase";
import { ListParametersQuery, ParameterResponse } from "./dto";

const table = "parameters";

/**
 * Lista parâmetros com filtros opcionais
 */
export async function list(query: ListParametersQuery = {}, userId?: string): Promise<ParameterResponse[]> {
  let queryBuilder = supabase.from(table).select("*");

  // Aplica filtros
  if (query.escopo) {
    queryBuilder = queryBuilder.eq("escopo", query.escopo);
  }
  
  if (query.tipo) {
    queryBuilder = queryBuilder.eq("tipo", query.tipo);
  }

  if (query.owner_user_id) {
    queryBuilder = queryBuilder.eq("owner_user_id", query.owner_user_id);
  }

  // Se há usuário logado, inclui parâmetros globais + do usuário
  if (userId && !query.escopo) {
    queryBuilder = queryBuilder.or(`escopo.eq.global,and(escopo.eq.usuario,owner_user_id.eq.${userId})`);
  }

  // Paginação
  const limit = query.limit || 50;
  const offset = query.offset || 0;
  queryBuilder = queryBuilder.range(offset, offset + limit - 1);

  // Ordenação
  queryBuilder = queryBuilder.order("nome", { ascending: true });

  const { data, error } = await queryBuilder;
  if (error) throw error;
  return data || [];
}

/**
 * Cria um novo parâmetro
 */
export async function create(payload: any): Promise<ParameterResponse> {
  const { data, error } = await supabase.from(table).insert(payload).select("*").single();
  if (error) throw error;
  return data;
}

/**
 * Busca um parâmetro por ID
 */
export async function read(id: string): Promise<ParameterResponse | null> {
  const { data, error } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Atualiza um parâmetro
 */
export async function update(id: string, payload: any): Promise<ParameterResponse> {
  const { data, error } = await supabase.from(table).update(payload).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

/**
 * Remove um parâmetro
 */
export async function remove(id: string): Promise<boolean> {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
  return true;
}

/**
 * Busca um parâmetro por chave
 */
export async function findByKey(key: string): Promise<ParameterResponse | null> {
  const { data, error } = await supabase.from(table).select("*").eq("chave", key).maybeSingle();
  if (error) throw error;
  return data;
}
