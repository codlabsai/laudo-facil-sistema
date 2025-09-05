import { FastifyRequest, FastifyReply } from "fastify";
import { AuthenticatedRequest } from "../../types/auth";
import * as service from "./service";
import { 
  CreateDocumentSchema, 
  UpdateDocumentSchema, 
  CreateDocumentSectionSchema, 
  UpdateDocumentSectionSchema,
  InsertTextBlockSchema,
  ReorderSectionsSchema
} from "./dto";
import { SaveAsTemplateSchema } from "./save-template.dto";
import * as saveTemplateService from "./save-template.service";

/**
 * Lista documentos do usuário
 */
export async function list(request: AuthenticatedRequest, reply: FastifyReply) {
  const { status, template_id } = request.query as { status?: string; template_id?: string };
  const filters = { status, template_id };
  
  const result = await service.list(request.userId, filters);
  return reply.send(result);
}

/**
 * Cria um novo documento
 */
export async function create(request: AuthenticatedRequest, reply: FastifyReply) {
  const validatedData = CreateDocumentSchema.parse(request.body);
  const result = await service.create(validatedData, request.userId);
  return reply.status(201).send(result);
}

/**
 * Busca um documento por ID
 */
export async function read(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  const result = await service.read(id, request.userId);
  return reply.send(result);
}

/**
 * Busca um documento com suas seções
 */
export async function readWithSections(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  const result = await service.readWithSections(id, request.userId);
  return reply.send(result);
}

/**
 * Atualiza um documento
 */
export async function update(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  const validatedData = UpdateDocumentSchema.parse(request.body);
  const result = await service.update(id, validatedData, request.userId);
  return reply.send(result);
}

/**
 * Remove um documento
 */
export async function remove(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  await service.remove(id, request.userId);
  return reply.status(204).send();
}

/**
 * Ativa um documento (muda status para "pronto_para_exportar")
 */
export async function activate(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  const result = await service.activate(id, request.userId);
  return reply.send(result);
}

// ===== SEÇÕES DE DOCUMENTO =====

/**
 * Lista seções de um documento
 */
export async function listSections(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  const result = await service.listSections(id, request.userId);
  return reply.send(result);
}

/**
 * Cria uma nova seção de documento
 */
export async function createSection(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  const validatedData = CreateDocumentSectionSchema.parse(request.body);
  const result = await service.createSection(id, validatedData, request.userId);
  return reply.status(201).send(result);
}

/**
 * Busca uma seção por ID
 */
export async function readSection(request: AuthenticatedRequest, reply: FastifyReply) {
  const { sectionId } = request.params as { sectionId: string };
  
  const result = await service.readSection(sectionId, request.userId);
  return reply.send(result);
}

/**
 * Atualiza uma seção
 */
export async function updateSection(request: AuthenticatedRequest, reply: FastifyReply) {
  const { sectionId } = request.params as { sectionId: string };
  
  const validatedData = UpdateDocumentSectionSchema.parse(request.body);
  const result = await service.updateSection(sectionId, validatedData, request.userId);
  return reply.send(result);
}

/**
 * Remove uma seção
 */
export async function removeSection(request: AuthenticatedRequest, reply: FastifyReply) {
  const { sectionId } = request.params as { sectionId: string };
  
  await service.removeSection(sectionId, request.userId);
  return reply.status(204).send();
}

/**
 * Reordena seções de um documento
 */
export async function reorderSections(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  const validatedData = ReorderSectionsSchema.parse(request.body);
  const result = await service.reorderSections(id, validatedData, request.userId);
  return reply.send(result);
}

/**
 * Insere um bloco de texto em um documento ou seção
 */
export async function insertTextBlock(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  const validatedData = InsertTextBlockSchema.parse(request.body);
  const result = await service.insertTextBlock(id, validatedData, request.userId);
  return reply.send(result);
}

/**
 * Converte um documento em template
 */
export async function saveAsTemplate(request: AuthenticatedRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  
  try {
    const validatedData = SaveAsTemplateSchema.parse(request.body);
    const result = await saveTemplateService.saveDocumentAsTemplate(id, validatedData, request.userId);
    return reply.status(201).send(result);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return reply.status(400).send({
        error: 'Dados inválidos',
        details: error.errors
      });
    }
    throw error;
  }
}
