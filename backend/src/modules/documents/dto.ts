import { z } from "zod";

/**
 * Schema para criação de documento
 */
export const CreateDocumentSchema = z.object({
  titulo: z.string().min(1, "Título é obrigatório").max(255, "Título deve ter no máximo 255 caracteres"),
  publico: z.boolean().default(false),
  status: z.enum(["rascunho", "em_edicao", "pronto_para_exportar", "encerrado"]).default("rascunho"),
  template_id_origem: z.string().uuid().optional(),
  usar_cabecalho_padrao: z.boolean().default(true),
  usar_rodape_padrao: z.boolean().default(true),
  copy_descriptions: z.boolean().default(false) // Para copiar descrições do template
});

/**
 * Schema para atualização de documento
 */
export const UpdateDocumentSchema = z.object({
  titulo: z.string().min(1).max(255).optional(),
  publico: z.boolean().optional(),
  status: z.enum(["rascunho", "em_edicao", "pronto_para_exportar", "encerrado"]).optional(),
  usar_cabecalho_padrao: z.boolean().optional(),
  usar_rodape_padrao: z.boolean().optional()
});

/**
 * Schema para criação de seção de documento
 */
export const CreateDocumentSectionSchema = z.object({
  nivel: z.number().int().min(1).max(5),
  titulo: z.string().min(1, "Título é obrigatório").max(255),
  descricao: z.string().default(""),
  ordem: z.number().int().min(1),
  parent_id: z.string().uuid().optional()
});

/**
 * Schema para atualização de seção de documento
 */
export const UpdateDocumentSectionSchema = z.object({
  titulo: z.string().min(1).max(255).optional(),
  descricao: z.string().optional(),
  ordem: z.number().int().min(1).optional()
});

/**
 * Schema para inserção de bloco de texto em documento
 */
export const InsertTextBlockSchema = z.object({
  text_block_id: z.string().uuid(),
  section_id: z.string().uuid().optional() // Se não informado, insere no documento
});

/**
 * Schema para reordenação de seções
 */
export const ReorderSectionsSchema = z.object({
  sections: z.array(z.object({
    id: z.string().uuid(),
    ordem: z.number().int().min(1)
  }))
});

export type CreateDocumentRequest = z.infer<typeof CreateDocumentSchema>;
export type UpdateDocumentRequest = z.infer<typeof UpdateDocumentSchema>;
export type CreateDocumentSectionRequest = z.infer<typeof CreateDocumentSectionSchema>;
export type UpdateDocumentSectionRequest = z.infer<typeof UpdateDocumentSectionSchema>;
export type InsertTextBlockRequest = z.infer<typeof InsertTextBlockSchema>;
export type ReorderSectionsRequest = z.infer<typeof ReorderSectionsSchema>;

// Backward compatibility
export const CreateDTO = CreateDocumentSchema;
export const UpdateDTO = UpdateDocumentSchema;
export type CreateInput = CreateDocumentRequest;
export type UpdateInput = UpdateDocumentRequest;
