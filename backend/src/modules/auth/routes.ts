import { FastifyInstance } from 'fastify';
import { AuthController } from './controller';
import { authMiddleware, adminMiddleware } from '../../middleware/auth';

/**
 * Registra as rotas de autenticação
 */
export async function authRoutes(fastify: FastifyInstance) {
  const authController = new AuthController();

  // POST /auth/signup - Cadastro de usuário
  fastify.post('/auth/signup', {
    schema: {
      description: 'Cadastro de novo usuário',
      tags: ['auth'],
      body: {
        type: 'object',
        required: ['email', 'password', 'nome'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 6 },
          nome: { type: 'string', minLength: 2 },
          telefone: { type: 'string' },
          endereco: { type: 'string' }
        }
      },
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                user: { type: 'object' },
                session: { type: 'object' }
              }
            }
          }
        }
      }
    }
  }, authController.signUp.bind(authController));

  // POST /auth/login - Login de usuário
  fastify.post('/auth/login', {
    schema: {
      description: 'Login de usuário',
      tags: ['auth'],
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                user: { type: 'object' },
                session: { type: 'object' }
              }
            }
          }
        }
      }
    }
  }, authController.login.bind(authController));

  // POST /auth/logout - Logout de usuário
  fastify.post('/auth/logout', {
    schema: {
      description: 'Logout de usuário',
      tags: ['auth'],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, authController.logout.bind(authController));

  // GET /me - Buscar perfil do usuário logado
  fastify.get('/me', {
    preHandler: authMiddleware,
    schema: {
      description: 'Buscar perfil do usuário logado',
      tags: ['auth'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
                nome: { type: 'string' },
                telefone: { type: 'string' },
                endereco: { type: 'string' },
                tipo_usuario: { type: 'string' },
                created_at: { type: 'string' },
                updated_at: { type: 'string' }
              }
            }
          }
        }
      }
    }
  }, authController.getMe.bind(authController));

  // PATCH /profiles/:id - Atualizar perfil de usuário (admin)
  fastify.patch('/profiles/:id', {
    preHandler: authMiddleware,
    schema: {
      description: 'Atualizar perfil de usuário (apenas admin)',
      tags: ['auth'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        properties: {
          nome: { type: 'string' },
          telefone: { type: 'string' },
          endereco: { type: 'string' },
          tipo_usuario: { type: 'string', enum: ['cliente', 'admin'] }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'object' }
          }
        }
      }
    }
  }, authController.updateProfile.bind(authController));
}
