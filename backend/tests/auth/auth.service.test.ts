import { AuthService } from '../../src/modules/auth/service';
import { AuthRepository } from '../../src/modules/auth/repository';
import { supabase } from '../../src/config/supabase';

// Mock do Supabase
jest.mock('../../src/config/supabase', () => ({
  supabase: {
    auth: {
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
      getUser: jest.fn()
    }
  }
}));

// Mock do AuthRepository
jest.mock('../../src/modules/auth/repository');

describe('AuthService', () => {
  let authService: AuthService;
  let mockAuthRepository: jest.Mocked<AuthRepository>;

  beforeEach(() => {
    // Limpar todos os mocks
    jest.clearAllMocks();
    
    // Criar instância do service
    authService = new AuthService();
    
    // Obter referência do mock do repository
    mockAuthRepository = (authService as any).authRepository;
  });

  describe('signUp', () => {
    const signUpData = {
      email: 'test@example.com',
      password: 'password123',
      nome: 'Test User',
      telefone: '11999999999',
      endereco: 'Test Address'
    };

    it('deve criar um usuário com sucesso', async () => {
      // Arrange
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const mockSession = { access_token: 'token-123' };
      const mockProfile = {
        id: 'user-123',
        email: 'test@example.com',
        nome: 'Test User',
        telefone: '11999999999',
        endereco: 'Test Address',
        tipo_usuario: 'padrao' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      });

      mockAuthRepository.createProfile.mockResolvedValue(mockProfile);

      // Act
      const result = await authService.signUp(signUpData);

      // Assert
      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: signUpData.email,
        password: signUpData.password
      });
      
      expect(mockAuthRepository.createProfile).toHaveBeenCalledWith(
        mockUser.id,
        {
          email: signUpData.email,
          nome: signUpData.nome,
          telefone: signUpData.telefone,
          endereco: signUpData.endereco
        }
      );

      expect(result).toEqual({
        user: mockUser,
        session: mockSession,
        profile: mockProfile
      });
    });

    it('deve lançar erro quando o Supabase falha', async () => {
      // Arrange
      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Email already exists' }
      });

      // Act & Assert
      await expect(authService.signUp(signUpData))
        .rejects
        .toThrow('Erro ao criar usuário: Email already exists');
    });
  });

  describe('login', () => {
    const loginData = {
      email: 'test@example.com',
      password: 'password123'
    };

    it('deve fazer login com sucesso', async () => {
      // Arrange
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const mockSession = { access_token: 'token-123' };
      const mockProfile = {
        id: 'user-123',
        email: 'test@example.com',
        nome: 'Test User',
        tipo_usuario: 'padrao' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      });

      mockAuthRepository.findProfileById.mockResolvedValue(mockProfile);

      // Act
      const result = await authService.login(loginData);

      // Assert
      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: loginData.email,
        password: loginData.password
      });

      expect(result).toEqual({
        user: mockUser,
        session: mockSession,
        profile: mockProfile
      });
    });

    it('deve lançar erro com credenciais inválidas', async () => {
      // Arrange
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Invalid credentials' }
      });

      // Act & Assert
      await expect(authService.login(loginData))
        .rejects
        .toThrow('Credenciais inválidas: Invalid credentials');
    });
  });

  describe('getProfile', () => {
    it('deve retornar o perfil do usuário', async () => {
      // Arrange
      const userId = 'user-123';
      const mockProfile = {
        id: userId,
        email: 'test@example.com',
        nome: 'Test User',
        tipo_usuario: 'padrao' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      mockAuthRepository.findProfileById.mockResolvedValue(mockProfile);

      // Act
      const result = await authService.getProfile(userId);

      // Assert
      expect(mockAuthRepository.findProfileById).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockProfile);
    });

    it('deve lançar erro quando perfil não existe', async () => {
      // Arrange
      const userId = 'user-123';
      mockAuthRepository.findProfileById.mockResolvedValue(null);

      // Act & Assert
      await expect(authService.getProfile(userId))
        .rejects
        .toThrow('Perfil não encontrado');
    });
  });

  describe('updateProfile', () => {
    const userId = 'user-123';
    const updateData = {
      nome: 'Updated Name',
      telefone: '11888888888'
    };

    it('deve atualizar perfil com sucesso', async () => {
      // Arrange
      const mockUpdatedProfile = {
        id: userId,
        nome: 'Updated Name',
        email: 'user@test.com',
        tipo_usuario: 'padrao' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      mockAuthRepository.updateProfile.mockResolvedValue(mockUpdatedProfile);

      // Act
      const result = await authService.updateProfile(userId, updateData, false);

      // Assert
      expect(mockAuthRepository.updateProfile).toHaveBeenCalledWith(userId, updateData);
      expect(result).toEqual(mockUpdatedProfile);
    });

    it('deve permitir admin alterar tipo_usuario', async () => {
      // Arrange
      const adminUpdateData = {
        ...updateData,
        tipo_usuario: 'admin' as const
      };
      
      const mockUpdatedProfile = {
        id: userId,
        nome: 'Updated Name',
        email: 'admin@test.com',
        tipo_usuario: 'admin' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      mockAuthRepository.updateProfile.mockResolvedValue(mockUpdatedProfile);

      // Act
      const result = await authService.updateProfile(userId, adminUpdateData, true);

      // Assert
      expect(mockAuthRepository.updateProfile).toHaveBeenCalledWith(userId, {
        nome: adminUpdateData.nome,
        telefone: adminUpdateData.telefone,
        tipo_usuario: adminUpdateData.tipo_usuario
      });
    });
  });

  describe('isAdmin', () => {
    it('deve retornar true para usuário admin', async () => {
      // Arrange
      const userId = 'user-123';
      mockAuthRepository.isAdmin.mockResolvedValue(true);

      // Act
      const result = await authService.isAdmin(userId);

      // Assert
      expect(mockAuthRepository.isAdmin).toHaveBeenCalledWith(userId);
      expect(result).toBe(true);
    });

    it('deve retornar false para usuário não-admin', async () => {
      // Arrange
      const userId = 'user-123';
      mockAuthRepository.isAdmin.mockResolvedValue(false);

      // Act
      const result = await authService.isAdmin(userId);

      // Assert
      expect(result).toBe(false);
    });
  });
});