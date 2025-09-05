import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from './service';
import { SignUpSchema, LoginSchema, UpdateProfileSchema } from './dto';
import { AuthenticatedRequest } from '../../types/auth';

/**
 * Controller para operações de autenticação
 */
export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  /**
   * Endpoint para cadastro de usuário
   * POST /auth/signup
   */
  async signUp(request: FastifyRequest, reply: FastifyReply) {
    try {
      // Validar dados de entrada
      const validatedData = SignUpSchema.parse(request.body);
      
      // Criar usuário
      const result = await this.authService.signUp(validatedData);
      
      reply.status(201).send({
        success: true,
        message: 'Usuário criado com sucesso',
        data: result
      });
    } catch (error: any) {
      reply.status(400).send({
        success: false,
        message: error.message || 'Erro ao criar usuário',
        errors: error.issues || null
      });
    }
  }

  /**
   * Endpoint para login de usuário
   * POST /auth/login
   */
  async login(request: FastifyRequest, reply: FastifyReply) {
    try {
      // Validar dados de entrada
      const validatedData = LoginSchema.parse(request.body);
      
      // Fazer login
      const result = await this.authService.login(validatedData);
      
      reply.status(200).send({
        success: true,
        message: 'Login realizado com sucesso',
        data: result
      });
    } catch (error: any) {
      reply.status(401).send({
        success: false,
        message: error.message || 'Erro ao fazer login',
        errors: error.issues || null
      });
    }
  }

  /**
   * Endpoint para buscar perfil do usuário logado
   * GET /me
   */
  async getMe(request: AuthenticatedRequest, reply: FastifyReply) {
    try {
      const userId = request.userId;
      
      const profile = await this.authService.getProfile(userId);
      
      reply.status(200).send({
        success: true,
        data: profile
      });
    } catch (error: any) {
      reply.status(404).send({
        success: false,
        message: error.message || 'Perfil não encontrado'
      });
    }
  }

  /**
   * Endpoint para atualizar perfil de usuário (admin)
   * PATCH /profiles/:id
   */
  async updateProfile(request: AuthenticatedRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      
      // Verificar se o usuário logado é admin
      const isAdmin = await this.authService.isAdmin(request.userId);
      
      if (!isAdmin) {
        return reply.status(403).send({
          success: false,
          message: 'Acesso negado. Apenas administradores podem alterar perfis.'
        });
      }
      
      // Validar dados de entrada
      const validatedData = UpdateProfileSchema.parse(request.body);
      
      // Atualizar perfil
      const result = await this.authService.updateProfile(id, validatedData, isAdmin);
      
      reply.status(200).send({
        success: true,
        message: 'Perfil atualizado com sucesso',
        data: result
      });
    } catch (error: any) {
      reply.status(400).send({
        success: false,
        message: error.message || 'Erro ao atualizar perfil',
        errors: error.issues || null
      });
    }
  }

  /**
   * Endpoint para logout (invalidar sessão)
   * POST /auth/logout
   */
  async logout(request: FastifyRequest, reply: FastifyReply) {
    try {
      // TODO: Implementar invalidação de token/sessão
      reply.status(200).send({
        success: true,
        message: 'Logout realizado com sucesso'
      });
    } catch (error: any) {
      reply.status(500).send({
        success: false,
        message: error.message || 'Erro ao fazer logout'
      });
    }
  }
}