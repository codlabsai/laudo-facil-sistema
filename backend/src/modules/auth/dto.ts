import { z } from 'zod';

// DTO para cadastro de usuário
export const SignUpSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  senha: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
  confirmacao: z.string()
}).refine((data) => data.senha === data.confirmacao, {
  message: 'Senhas não coincidem',
  path: ['confirmacao']
});

// DTO para login
export const LoginSchema = z.object({
  email: z.string().email('Email inválido'),
  senha: z.string().min(1, 'Senha é obrigatória')
});

// DTO para atualização de perfil (admin)
export const UpdateProfileSchema = z.object({
  nome: z.string().min(2).optional(),
  tipo_usuario: z.enum(['padrao', 'admin']).optional()
});

// Types derivados dos schemas
export type SignUpRequest = z.infer<typeof SignUpSchema>;
export type LoginRequest = z.infer<typeof LoginSchema>;
export type UpdateProfileRequest = z.infer<typeof UpdateProfileSchema>;

// Response types
export interface AuthResponse {
  user: {
    id: string;
    email: string;
    nome: string;
    tipo_usuario: 'padrao' | 'admin';
  };
  session?: {
    access_token: string;
    refresh_token: string;
  };
}

export interface ProfileResponse {
  id: string;
  nome: string;
  tipo_usuario: 'padrao' | 'admin';
  created_at: string;
  updated_at: string;
}

// Interface para o perfil do usuário (usado no repository)
export interface Profile {
  id: string;
  nome: string;
  email: string;
  tipo_usuario: 'padrao' | 'admin';
  created_at: string;
  updated_at: string;
}