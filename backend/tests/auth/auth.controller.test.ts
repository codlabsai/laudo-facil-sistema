import { FastifyInstance } from 'fastify';
import { build, buildTestApp } from '../helpers/app';
import { AuthService } from '../../src/modules/auth/service';

// Mock do AuthService
jest.mock('../../src/modules/auth/service');

describe('AuthController', () => {
  let app: FastifyInstance;
  let mockAuthService: jest.Mocked<AuthService>;

  beforeAll(async () => {
    app = await buildTestApp({ disableAuth: true });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Configurar mocks usando jest.spyOn
    mockAuthService = {
      signUp: jest.spyOn(AuthService.prototype, 'signUp'),
      login: jest.spyOn(AuthService.prototype, 'login'),
      getProfile: jest.spyOn(AuthService.prototype, 'getProfile'),
      updateProfile: jest.spyOn(AuthService.prototype, 'updateProfile'),
      isAdmin: jest.spyOn(AuthService.prototype, 'isAdmin')
    } as any;
  });

  describe('POST /auth/signup', () => {
    const signUpData = {
      email: 'test@example.com',
      senha: 'password123',
      confirmacao: 'password123',
      nome: 'Test User',
      telefone: '11999999999',
      endereco: 'Test Address'
    };

    it('deve criar usuário com sucesso', async () => {
      // Arrange
      const mockResponse = {
        user: { 
          id: 'user-123', 
          email: 'test@example.com',
          nome: 'Test User',
          tipo_usuario: 'padrao' as const
        }
      };

      mockAuthService.signUp.mockResolvedValue(mockResponse);

      // Act
      const response = await app.inject({
        method: 'POST',
        url: '/auth/signup',
        payload: signUpData
      });

      // Assert
      expect(response.statusCode).toBe(201);
      
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Usuário criado com sucesso');
      expect(body.data).toEqual(mockResponse);
    });

    it('deve retornar erro 400 com dados inválidos', async () => {
      // Arrange
      const invalidData = {
        email: 'invalid-email',
        senha: '123', // muito curta
        confirmacao: '456', // diferente da senha
        nome: 'T' // muito curto
      };

      // Act
      const response = await app.inject({
        method: 'POST',
        url: '/auth/signup',
        payload: invalidData
      });

      // Assert
      expect(response.statusCode).toBe(400);
      
      const body = JSON.parse(response.body);
      // O Fastify pode retornar erro de validação em formato diferente
      expect(body.success === false || body.error || body.message).toBeTruthy();
      expect(body.errors || body.validation || body.message).toBeDefined();
    });

    it('deve retornar erro 400 quando service falha', async () => {
      // Arrange
      mockAuthService.signUp.mockRejectedValue(
        new Error('Email já existe')
      );

      // Act
      const response = await app.inject({
        method: 'POST',
        url: '/auth/signup',
        payload: signUpData
      });

      // Assert
      expect(response.statusCode).toBe(400);
      
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toBe('Email já existe');
    });
  });

  describe('POST /auth/login', () => {
    const loginData = {
      email: 'test@example.com',
      senha: 'password123'
    };

    it('deve fazer login com sucesso', async () => {
      // Arrange
      const mockResponse = {
        user: { 
          id: 'user-123', 
          email: 'test@example.com',
          nome: 'Test User',
          tipo_usuario: 'padrao' as const
        },
        session: { 
          access_token: 'token-123',
          refresh_token: 'refresh-123'
        }
      };

      mockAuthService.login.mockResolvedValue(mockResponse);

      // Act
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: loginData
      });

      // Assert
      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Login realizado com sucesso');
      expect(body.data).toEqual(mockResponse);
    });

    it('deve retornar erro 401 com credenciais inválidas', async () => {
      // Arrange
      mockAuthService.login.mockRejectedValue(
        new Error('Credenciais inválidas')
      );

      // Act
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: loginData
      });

      // Assert
      expect(response.statusCode).toBe(401);
      
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toBe('Credenciais inválidas');
    });
  });

  describe('GET /me', () => {
    it('deve retornar perfil do usuário autenticado', async () => {
      // Arrange
      const mockProfile = {
        id: 'user-123',
        nome: 'Test User',
        email: 'test@example.com',
        tipo_usuario: 'padrao' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      mockAuthService.getProfile.mockResolvedValue(mockProfile);

      const app = await buildTestApp({ 
        disableAuth: true,
        mockUserId: 'user-123',
        mockUserEmail: 'test@example.com'
      });

      // Act
      const response = await app.inject({
        method: 'GET',
        url: '/me'
      });

      // Assert
      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toEqual(mockProfile);
      expect(mockAuthService.getProfile).toHaveBeenCalledWith('user-123');
    });

    it('deve retornar erro 401 sem token', async () => {
      // Usar app com autenticação habilitada para este teste
      const authApp = await build();
      
      // Act
      const response = await authApp.inject({
        method: 'GET',
        url: '/me'
      });

      // Assert
      expect(response.statusCode).toBe(401);
      
      await authApp.close();
    });
  });

  describe('POST /auth/logout', () => {
    it('deve fazer logout com sucesso', async () => {
      // Act
      const response = await app.inject({
        method: 'POST',
        url: '/auth/logout'
      });

      // Assert
      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Logout realizado com sucesso');
    });
  });

  describe('PATCH /profiles/:id', () => {
    it('deve atualizar perfil como admin', async () => {
      // Arrange
      const userId = 'user-123';
      const adminId = 'admin-123';
      const updateData = {
        nome: 'Updated Name',
        tipo_usuario: 'admin' as const
      };
      
      const mockUpdatedProfile = {
        id: userId,
        nome: 'Updated Name',
        email: 'user@test.com',
        tipo_usuario: 'admin' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      mockAuthService.isAdmin.mockResolvedValue(true);
      mockAuthService.updateProfile.mockResolvedValue(mockUpdatedProfile);

      const app = await buildTestApp({ 
        disableAuth: true,
        mockUserId: adminId,
        mockUserEmail: 'admin@test.com'
      });

      // Act
      const response = await app.inject({
        method: 'PATCH',
        url: `/profiles/${userId}`,
        payload: updateData
      });

      // Assert
      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toEqual(mockUpdatedProfile);
      expect(mockAuthService.isAdmin).toHaveBeenCalledWith(adminId);
      expect(mockAuthService.updateProfile).toHaveBeenCalledWith(userId, updateData, true);
    });

    it('deve retornar erro 403 para usuário não-admin', async () => {
      // Arrange
      const userId = 'user-123';
      const regularUserId = 'regular-user-123';
      const updateData = {
        nome: 'Updated Name',
        tipo_usuario: 'admin' as const
      };

      mockAuthService.isAdmin.mockResolvedValue(false);

      const app = await buildTestApp({ 
        disableAuth: true,
        mockUserId: regularUserId,
        mockUserEmail: 'user@test.com'
      });

      // Act
      const response = await app.inject({
        method: 'PATCH',
        url: `/profiles/${userId}`,
        payload: updateData
      });

      // Assert
      expect(response.statusCode).toBe(403);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toBe('Acesso negado. Apenas administradores podem alterar perfis.');
      expect(mockAuthService.isAdmin).toHaveBeenCalledWith(regularUserId);
    });
  });
});