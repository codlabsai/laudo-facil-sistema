import { z } from "zod";

/**
 * Schema para upload de imagem
 */
export const UploadImageSchema = z.object({
  legenda: z.string().max(500, "Legenda deve ter no máximo 500 caracteres").optional(),
  // Arquivo será validado no controller via multipart
});

/**
 * Schema para vincular imagem a documento/seção
 */
export const LinkImageToDocumentSchema = z.object({
  image_id: z.string().uuid("ID da imagem deve ser um UUID válido"),
  section_id: z.string().uuid("ID da seção deve ser um UUID válido").optional(),
  legenda: z.string().max(500, "Legenda deve ter no máximo 500 caracteres").optional(),
  n_global: z.number().int().min(1, "Número global deve ser maior que 0").optional() // Se não informado, será calculado automaticamente
});

/**
 * Schema para atualizar metadados da imagem no documento
 */
export const UpdateImageInDocumentSchema = z.object({
  legenda: z.string().max(500, "Legenda deve ter no máximo 500 caracteres").optional(),
  n_global: z.number().int().min(1, "Número global deve ser maior que 0").optional()
});

/**
 * Schema para reordenar imagens no documento
 */
export const ReorderImagesSchema = z.object({
  images: z.array(z.object({
    image_id: z.string().uuid("ID da imagem deve ser um UUID válido"),
    n_global: z.number().int().min(1, "Número global deve ser maior que 0")
  })).min(1, "Deve haver pelo menos uma imagem para reordenar")
});

/**
 * Schema para filtros de listagem de imagens
 */
export const ListImagesFiltersSchema = z.object({
  section_id: z.string().uuid().optional(),
  format: z.enum(["jpeg", "jpg", "png"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0)
});

// Tipos derivados dos schemas
export type UploadImageRequest = z.infer<typeof UploadImageSchema>;
export type LinkImageToDocumentRequest = z.infer<typeof LinkImageToDocumentSchema>;
export type UpdateImageInDocumentRequest = z.infer<typeof UpdateImageInDocumentSchema>;
export type ReorderImagesRequest = z.infer<typeof ReorderImagesSchema>;
export type ListImagesFilters = z.infer<typeof ListImagesFiltersSchema>;

// Manter compatibilidade com padrão existente
export const CreateDTO = UploadImageSchema;
export const UpdateDTO = UpdateImageInDocumentSchema;
export type CreateInput = UploadImageRequest;
export type UpdateInput = UpdateImageInDocumentRequest;

// Constantes para validação de arquivos
export const IMAGE_CONSTRAINTS = {
  MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB - rejeitar
  COMPRESSION_THRESHOLD: 50 * 1024 * 1024, // 50MB - compactar
  ALLOWED_FORMATS: ['image/jpeg', 'image/jpg', 'image/png'] as const,
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png'] as const
} as const;
