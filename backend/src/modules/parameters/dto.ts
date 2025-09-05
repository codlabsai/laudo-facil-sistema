import { z } from 'zod';

// Schema para criação de parâmetro
export const CreateParameterSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  tipo: z.enum(['texto', 'data', 'numero', 'boolean'], {
    errorMap: () => ({ message: 'Tipo deve ser: texto, data, numero ou boolean' })
  }),
  chave: z.string().min(1, 'Chave é obrigatória').regex(/^[a-zA-Z0-9_]+$/, 'Chave deve conter apenas letras, números e underscore'),
  descricao: z.string().optional(),
  escopo: z.enum(['global', 'usuario'], {
    errorMap: () => ({ message: 'Escopo deve ser: global ou usuario' })
  }),
  valor: z.string().optional()
});

// Schema para atualização de parâmetro
export const UpdateParameterSchema = z.object({
  nome: z.string().min(1).optional(),
  descricao: z.string().optional(),
  valor: z.string().optional()
});

// Types derivados dos schemas
export type CreateParameterRequest = z.infer<typeof CreateParameterSchema>;
export type UpdateParameterRequest = z.infer<typeof UpdateParameterSchema>;

// Response types
export interface ParameterResponse {
  id: string;
  nome: string;
  tipo: 'texto' | 'data' | 'numero' | 'boolean';
  chave: string;
  descricao: string | null;
  escopo: 'global' | 'usuario';
  owner_user_id: string | null;
  bloqueado: boolean;
  valor: string | null;
  valor_ext: string | null;
  created_at: string;
  updated_at: string;
}

// Interface para listagem com filtros
export interface ListParametersQuery {
  escopo?: 'global' | 'usuario';
  tipo?: 'texto' | 'data' | 'numero' | 'boolean';
  owner_user_id?: string;
  limit?: number;
  offset?: number;
}

// Backward compatibility
export const CreateDTO = CreateParameterSchema;
export const UpdateDTO = UpdateParameterSchema;
export type CreateInput = CreateParameterRequest;
export type UpdateInput = UpdateParameterRequest;
