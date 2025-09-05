import Fastify, { FastifyInstance } from 'fastify';
import multipart from '@fastify/multipart';
import cors from '@fastify/cors';
import { authRoutes } from '../../src/modules/auth/routes';

import { registerParametersRoutes } from '../../src/modules/parameters/routes';
import { registerTextBlocksRoutes } from '../../src/modules/text_blocks/routes';
import { registerTemplatesRoutes } from '../../src/modules/templates/routes';
import { documentRoutes } from '../../src/modules/documents/routes';
import { registerImagesRoutes } from '../../src/modules/images/routes';
import { registerParametersRoutesTest } from './parametersRoutes';
import { registerTextBlocksRoutesTest } from './textBlocksRoutes';
import { registerTemplatesRoutesTest } from './templatesRoutes';
import { registerDocumentsRoutesTest } from './documentsRoutes';

/**
 * Constrói uma instância do Fastify para testes
 */
export async function build(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: false // Desabilitar logs durante os testes
  });

  // Registrar plugins
  await app.register(cors, { origin: true, credentials: true });
  await app.register(multipart);

  // Registrar rotas
  await app.register(authRoutes);
  await app.register(registerParametersRoutes);
  await app.register(registerTextBlocksRoutes);
  await app.register(registerTemplatesRoutes);
  await app.register(documentRoutes);
  await app.register(registerImagesRoutes);

  // Health check
  app.get('/health', async () => ({ ok: true }));

  return app;
}

/**
 * Cria uma instância de teste com configurações específicas
 */
export async function buildTestApp(options?: {
  disableAuth?: boolean;
  mockUserId?: string;
  mockUserEmail?: string;
  isAdmin?: boolean;
}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: false
  });

  // Registrar plugins
  await app.register(cors, { origin: true, credentials: true });
  await app.register(multipart);

  // Se auth desabilitado, adicionar hook para simular autenticação
  if (options?.disableAuth) {
    app.addHook('preHandler', async (request: any, reply) => {
      // Simular usuário autenticado
      const mockUser = {
        id: options.mockUserId || 'test-user-123',
        email: options.mockUserEmail || 'test@example.com'
      };
      
      request.user = mockUser;
      request.userId = mockUser.id;
      request.userEmail = mockUser.email;
      
      // Garantir que as propriedades estejam definidas
      Object.defineProperty(request, 'user', {
        value: mockUser,
        writable: true,
        enumerable: true,
        configurable: true
      });
      Object.defineProperty(request, 'userId', {
        value: mockUser.id,
        writable: true,
        enumerable: true,
        configurable: true
      });
      Object.defineProperty(request, 'userEmail', {
        value: mockUser.email,
        writable: true,
        enumerable: true,
        configurable: true
      });
    });
  }

  // Registrar rotas de auth
  await app.register(authRoutes);
  
  // Registrar outras rotas (usar rotas de teste se auth desabilitado)
  if (options.disableAuth) {
      await app.register(registerParametersRoutesTest);
      await app.register(registerTextBlocksRoutesTest);
      await app.register(registerTemplatesRoutesTest);
      await app.register(registerDocumentsRoutesTest);
      await app.register(registerImagesRoutes);
    } else {
      await app.register(registerParametersRoutes);
      await app.register(registerTextBlocksRoutes);
      await app.register(registerTemplatesRoutes);
      await app.register(documentRoutes);
      await app.register(registerImagesRoutes);
    }

  // Health check
  app.get('/health', async () => ({ ok: true }));

  return app;
}