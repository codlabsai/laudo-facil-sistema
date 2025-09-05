import { z } from 'zod';

// Schema para criação de bloco de texto
export const CreateTextBlockSchema = z.object({
  titulo: z.string().min(1, 'Título é obrigatório'),
  conteudo: z.string().min(1, 'Conteúdo é obrigatório'),
  escopo: z.enum(['global', 'usuario'], {
    errorMap: () => ({ message: 'Escopo deve ser: global ou usuario' })
  })
});

// Schema para atualização de bloco de texto
export const UpdateTextBlockSchema = z.object({
  titulo: z.string().min(1).optional(),
  conteudo: z.string().min(1).optional()
});

// Types derivados dos schemas
export type CreateTextBlockRequest = z.infer<typeof CreateTextBlockSchema>;
export type UpdateTextBlockRequest = z.infer<typeof UpdateTextBlockSchema>;

// Response types
export interface TextBlockResponse {
  id: string;
  titulo: string;
  conteudo: string;
  escopo: 'global' | 'usuario';
  owner_user_id: string | null;
  created_at: string;
  updated_at: string;
}

// Interface para listagem com filtros
export interface ListTextBlocksQuery {
  escopo?: 'global' | 'usuario';
  owner_user_id?: string;
  search?: string; // Busca por título ou conteúdo
  limit?: number;
  offset?: number;
}

// Backward compatibility
export const CreateDTO = CreateTextBlockSchema;
export const UpdateDTO = UpdateTextBlockSchema;
export type CreateInput = CreateTextBlockRequest;
export type UpdateInput = UpdateTextBlockRequest;