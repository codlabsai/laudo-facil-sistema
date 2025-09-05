import { z } from "zod";

/**
 * Schema para conversão de documento em template
 */
export const SaveAsTemplateSchema = z.object({
  nome: z.string().min(1, "Nome é obrigatório").max(255, "Nome deve ter no máximo 255 caracteres"),
  titulo: z.string().min(1, "Título é obrigatório").max(255, "Título deve ter no máximo 255 caracteres"),
  copy_descriptions: z.boolean().default(true) // Se deve copiar as descrições das seções
});

export type SaveAsTemplateRequest = z.infer<typeof SaveAsTemplateSchema>;

/**
 * Response da conversão de documento em template
 */
export interface SaveAsTemplateResponse {
  template_id: string;
  nome: string;
  titulo: string;
  sections_copied: number;
  message: string;
}