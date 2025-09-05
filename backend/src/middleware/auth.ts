import { FastifyRequest, FastifyReply } from 'fastify';
import { supabase } from '../config/supabase';
import { AuthenticatedRequest } from '../types/auth';

export { AuthenticatedRequest };

/**
 * Middleware para verificar autenticação via token JWT do Supabase
 */
export async function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    // Extrair token do header Authorization
    const authHeader = request.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return reply.status(401).send({
        success: false,
        message: 'Token de acesso não fornecido'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer '

    // Verificar token com Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return reply.status(401).send({
        success: false,
        message: 'Token inválido ou expirado'
      });
    }

    // Adicionar informações do usuário à requisição
    (request as AuthenticatedRequest).userId = user.id;
    (request as AuthenticatedRequest).userEmail = user.email || '';

  } catch (error) {
    return reply.status(401).send({
      success: false,
      message: 'Erro na autenticação'
    });
  }
}

/**
 * Middleware para verificar se o usuário é administrador
 */
export async function adminMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    // Primeiro, verificar autenticação
    await authMiddleware(request, reply);
    
    // Se a resposta já foi enviada (erro de auth), retornar
    if (reply.sent) {
      return;
    }

    const userId = (request as AuthenticatedRequest).userId;

    // Verificar se é admin no banco de dados
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('tipo_usuario')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      return reply.status(403).send({
        success: false,
        message: 'Perfil não encontrado'
      });
    }

    if (profile.tipo_usuario !== 'admin') {
      return reply.status(403).send({
        success: false,
        message: 'Acesso negado. Apenas administradores podem acessar este recurso.'
      });
    }

  } catch (error) {
    return reply.status(500).send({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
}

/**
 * Middleware legado (mantido para compatibilidade)
 */
export async function ensureAuth(req: FastifyRequest, reply: FastifyReply) {
  return authMiddleware(req, reply);
}
