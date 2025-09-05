import { supabase } from '../../config/supabase';
import { Profile } from './dto';

/**
 * Repository para operações de autenticação e perfis no banco de dados
 */
export class AuthRepository {
  
  /**
   * Busca um perfil de usuário pelo ID
   */
  async findProfileById(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Usuário não encontrado
      }
      throw new Error(`Erro ao buscar perfil: ${error.message}`);
    }

    return data;
  }

  /**
   * Cria um novo perfil de usuário
   */
  async createProfile(userId: string, profileData: {
    email: string;
    nome: string;
    telefone?: string;
    endereco?: string;
  }): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        email: profileData.email,
        nome: profileData.nome,
        telefone: profileData.telefone || null,
        endereco: profileData.endereco || null,
        tipo_usuario: 'cliente' // Padrão para novos usuários
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar perfil: ${error.message}`);
    }

    return data;
  }

  /**
   * Atualiza um perfil de usuário
   */
  async updateProfile(userId: string, updates: Partial<{
    nome: string;
    telefone: string;
    endereco: string;
    tipo_usuario: 'cliente' | 'admin';
  }>): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar perfil: ${error.message}`);
    }

    return data;
  }

  /**
   * Verifica se um usuário é administrador
   */
  async isAdmin(userId: string): Promise<boolean> {
    const profile = await this.findProfileById(userId);
    return profile?.tipo_usuario === 'admin';
  }

  /**
   * Lista todos os perfis (apenas para admin)
   */
  async listProfiles(limit: number = 50, offset: number = 0): Promise<Profile[]> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw new Error(`Erro ao listar perfis: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Busca perfis por email (para verificação de duplicatas)
   */
  async findProfileByEmail(email: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', email)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Email não encontrado
      }
      throw new Error(`Erro ao buscar perfil por email: ${error.message}`);
    }

    return data;
  }
}