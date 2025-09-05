import { supabase } from '../../config/supabase';
import { SignUpRequest, LoginRequest, AuthResponse, ProfileResponse } from './dto';
import { AuthRepository } from './repository';

/**
 * Service para operações de autenticação usando Supabase
 */
export class AuthService {
  private authRepository: AuthRepository;

  constructor() {
    this.authRepository = new AuthRepository();
  }

  /**
   * Cadastra um novo usuário no sistema
   * @param data Dados do usuário para cadastro
   * @returns Dados do usuário criado
   */
  async signUp(data: SignUpRequest): Promise<AuthResponse> {
    // Criar usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.senha,
      options: {
        data: {
          nome: data.nome
        }
      }
    });

    if (authError) {
      throw new Error(`Erro ao criar usuário: ${authError.message}`);
    }

    if (!authData.user) {
      throw new Error('Usuário não foi criado');
    }

    // Criar perfil na tabela profiles usando o repository
    const profileData = await this.authRepository.createProfile(authData.user.id, {
      email: data.email,
      nome: data.nome
    });

    return {
      user: {
        id: authData.user.id,
        email: authData.user.email!,
        nome: profileData.nome,
        tipo_usuario: profileData.tipo_usuario
      },
      session: authData.session ? {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token
      } : undefined
    };
  }

  /**
   * Realiza login do usuário
   * @param data Credenciais de login
   * @returns Dados do usuário e sessão
   */
  async login(data: LoginRequest): Promise<AuthResponse> {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.senha
    });

    if (authError) {
      throw new Error(`Erro ao fazer login: ${authError.message}`);
    }

    if (!authData.user || !authData.session) {
      throw new Error('Credenciais inválidas');
    }

    // Buscar perfil do usuário
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (profileError) {
      throw new Error(`Erro ao buscar perfil: ${profileError.message}`);
    }

    return {
      user: {
        id: authData.user.id,
        email: authData.user.email!,
        nome: profileData.nome,
        tipo_usuario: profileData.tipo_usuario
      },
      session: {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token
      }
    };
  }

  /**
   * Busca perfil do usuário pelo ID
   * @param userId ID do usuário
   * @returns Dados do perfil
   */
  async getProfile(userId: string): Promise<ProfileResponse> {
    const profile = await this.authRepository.findProfileById(userId);
    
    if (!profile) {
      throw new Error('Perfil não encontrado');
    }

    return profile;
  }

  /**
   * Atualiza perfil do usuário (apenas admin pode alterar tipo_usuario)
   * @param userId ID do usuário
   * @param updates Dados para atualização
   * @param isAdmin Se o usuário que está fazendo a alteração é admin
   * @returns Perfil atualizado
   */
  async updateProfile(userId: string, updates: Partial<ProfileResponse>, isAdmin: boolean = false): Promise<ProfileResponse> {
    const updateData: any = {};
    
    if (updates.nome) {
      updateData.nome = updates.nome;
    }
    
    // Apenas admin pode alterar tipo_usuario
    if (updates.tipo_usuario && isAdmin) {
      updateData.tipo_usuario = updates.tipo_usuario;
    }

    return await this.authRepository.updateProfile(userId, updateData);
  }

  /**
   * Verifica se um usuário é administrador
   * @param userId ID do usuário
   * @returns True se for admin
   */
  async isAdmin(userId: string): Promise<boolean> {
    return await this.authRepository.isAdmin(userId);
  }
}