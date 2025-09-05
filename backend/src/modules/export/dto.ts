import { z } from 'zod';

/**
 * Enum para os formatos de exportação suportados
 */
export enum ExportFormat {
  DOCX = 'docx',
  ODT = 'odt',
  PDF = 'pdf'
}

/**
 * Schema para validação das opções de exportação
 */
export const ExportOptionsSchema = z.object({
  format: z.nativeEnum(ExportFormat, {
    errorMap: () => ({ message: 'Formato deve ser docx, odt ou pdf' })
  }),
  include_summary: z.boolean().default(true),
  include_images: z.boolean().default(true),
  page_numbering: z.boolean().default(true),
  header_text: z.string().optional(),
  footer_text: z.string().optional(),
  font_size: z.number().min(8).max(24).default(12),
  margin_top: z.number().min(10).max(50).default(25),
  margin_bottom: z.number().min(10).max(50).default(25),
  margin_left: z.number().min(10).max(50).default(25),
  margin_right: z.number().min(10).max(50).default(25)
});

/**
 * Schema para validação da requisição de exportação
 */
export const ExportRequestSchema = z.object({
  document_id: z.string().uuid({
    message: 'ID do documento deve ser um UUID válido'
  }),
  options: ExportOptionsSchema.optional().default({})
});

/**
 * Tipos TypeScript derivados dos schemas
 */
export type ExportOptions = z.infer<typeof ExportOptionsSchema>;
export type ExportRequest = z.infer<typeof ExportRequestSchema>;

/**
 * Interface para resposta de exportação
 */
export interface ExportResponse {
  filename: string;
  content_type: string;
  size: number;
  generated_at: Date;
}

/**
 * Mapeamento de formatos para content-types
 */
export const CONTENT_TYPES: Record<ExportFormat, string> = {
  [ExportFormat.DOCX]: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  [ExportFormat.ODT]: 'application/vnd.oasis.opendocument.text',
  [ExportFormat.PDF]: 'application/pdf'
};

/**
 * Mapeamento de formatos para extensões de arquivo
 */
export const FILE_EXTENSIONS: Record<ExportFormat, string> = {
  [ExportFormat.DOCX]: '.docx',
  [ExportFormat.ODT]: '.odt',
  [ExportFormat.PDF]: '.pdf'
};
