import { supabase } from "../../config/supabase";
import { ListTextBlocksQuery, TextBlockResponse } from "./dto";

const table = "text_blocks";

/**
 * Lista blocos de texto com filtros opcionais
 */
export async function list(query: ListTextBlocksQuery = {}, userId?: string): Promise<TextBlockResponse[]> {
  let queryBuilder = supabase.from(table).select("*");

  // Aplica filtros
  if (query.escopo) {
    queryBuilder = queryBuilder.eq("escopo", query.escopo);
  }

  if (query.owner_user_id) {
    queryBuilder = queryBuilder.eq("owner_user_id", query.owner_user_id);
  }

  // Se há usuário logado, inclui blocos globais + do usuário
  if (userId && !query.escopo) {
    queryBuilder = queryBuilder.or(`escopo.eq.global,and(escopo.eq.usuario,owner_user_id.eq.${userId})`);
  }

  // Busca por texto
  if (query.search) {
    queryBuilder = queryBuilder.or(`titulo.ilike.%${query.search}%,conteudo.ilike.%${query.search}%`);
  }

  // Paginação
  const limit = query.limit || 50;
  const offset = query.offset || 0;
  queryBuilder = queryBuilder.range(offset, offset + limit - 1);

  // Ordenação
  queryBuilder = queryBuilder.order("titulo", { ascending: true });

  const { data, error } = await queryBuilder;
  if (error) throw error;
  return data || [];
}

/**
 * Cria um novo bloco de texto
 */
export async function create(payload: any): Promise<TextBlockResponse> {
  const { data, error } = await supabase.from(table).insert(payload).select("*").single();
  if (error) throw error;
  return data;
}

/**
 * Busca um bloco de texto por ID
 */
export async function read(id: string): Promise<TextBlockResponse | null> {
  const { data, error } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Atualiza um bloco de texto
 */
export async function update(id: string, payload: any): Promise<TextBlockResponse> {
  const { data, error } = await supabase.from(table).update(payload).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

/**
 * Remove um bloco de texto
 */
export async function remove(id: string): Promise<boolean> {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
  return true;
}

/**
 * Busca um bloco de texto por título e escopo
 */
export async function findByTitle(title: string, escopo: 'global' | 'usuario', userId?: string): Promise<TextBlockResponse | null> {
  let queryBuilder = supabase.from(table)
    .select("*")
    .eq("titulo", title)
    .eq("escopo", escopo);

  // Se é escopo de usuário, filtra pelo owner
  if (escopo === 'usuario' && userId) {
    queryBuilder = queryBuilder.eq("owner_user_id", userId);
  } else if (escopo === 'global') {
    queryBuilder = queryBuilder.is("owner_user_id", null);
  }

  const { data, error } = await queryBuilder.maybeSingle();
  if (error) throw error;
  return data;
}