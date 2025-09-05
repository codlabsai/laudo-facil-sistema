import { z } from 'zod';

// Schema para criação de template
export const CreateTemplateSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  titulo: z.string().min(1, 'Título é obrigatório'),
  publico: z.boolean().default(false),
  ativado: z.boolean().default(false)
});

// Schema para atualização de template
export const UpdateTemplateSchema = z.object({
  nome: z.string().min(1).optional(),
  titulo: z.string().min(1).optional(),
  publico: z.boolean().optional(),
  ativado: z.boolean().optional()
});

// Schema para seção de template (recursivo)
export const CreateTemplateSectionSchema = z.object({
  nivel: z.number().min(1).max(5, 'Nível deve estar entre 1 e 5'),
  titulo: z.string().min(1, 'Título é obrigatório'),
  descricao_base: z.string().default(''),
  ordem: z.number().min(1),
  parent_id: z.string().uuid().optional().nullable()
});

// Schema para atualização de seção
export const UpdateTemplateSectionSchema = z.object({
  titulo: z.string().min(1).optional(),
  descricao_base: z.string().optional(),
  ordem: z.number().min(1).optional()
});

// Schema para ativação de template
export const ActivateTemplateSchema = z.object({
  ativado: z.boolean()
});

// Schema para publicação de template (admin only)
export const PublishTemplateSchema = z.object({
  publico: z.boolean()
});

// Types derivados dos schemas
export type CreateTemplateRequest = z.infer<typeof CreateTemplateSchema>;
export type UpdateTemplateRequest = z.infer<typeof UpdateTemplateSchema>;
export type CreateTemplateSectionRequest = z.infer<typeof CreateTemplateSectionSchema>;
export type UpdateTemplateSectionRequest = z.infer<typeof UpdateTemplateSectionSchema>;
export type ActivateTemplateRequest = z.infer<typeof ActivateTemplateSchema>;
export type PublishTemplateRequest = z.infer<typeof PublishTemplateSchema>;

// Response types
export interface TemplateResponse {
  id: string;
  nome: string;
  titulo: string;
  publico: boolean;
  ativado: boolean;
  owner_user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TemplateSectionResponse {
  id: string;
  template_id: string;
  parent_id: string | null;
  nivel: number;
  titulo: string;
  descricao_base: string;
  ordem: number;
  created_at: string;
  updated_at: string;
  children?: TemplateSectionResponse[];
}

export interface TemplateWithSectionsResponse extends TemplateResponse {
  sections: TemplateSectionResponse[];
}

// Interface para listagem com filtros
export interface ListTemplatesQuery {
  publico?: boolean;
  ativado?: boolean;
  owner_user_id?: string;
  search?: string; // Busca por nome ou título
  limit?: number;
  offset?: number;
}

// Backward compatibility
export const CreateDTO = CreateTemplateSchema;
export const UpdateDTO = UpdateTemplateSchema;
export type CreateInput = CreateTemplateRequest;
export type UpdateInput = UpdateTemplateRequest;
