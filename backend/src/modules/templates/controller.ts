import { FastifyReply, FastifyRequest } from "fastify";
import * as service from "./service";
import { 
  CreateTemplateSchema, 
  UpdateTemplateSchema, 
  ActivateTemplateSchema,
  PublishTemplateSchema,
  CreateTemplateSectionSchema,
  UpdateTemplateSectionSchema,
  ListTemplatesQuery
} from "./dto";
import { AppError } from "../../shared/errors";

// ===== TEMPLATES =====

/**
 * Lista templates com filtros
 */
export async function list(req: FastifyRequest, reply: FastifyReply) {
  try {
    const query = req.query as ListTemplatesQuery;
    const userId = (req as any).user?.id;
    
    const templates = await service.list(query, userId);
    reply.send({ data: templates });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Cria um novo template
 */
export async function create(req: FastifyRequest, reply: FastifyReply) {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    const validatedData = CreateTemplateSchema.parse(req.body);
    const template = await service.create(validatedData, userId);
    
    reply.status(201).send({ data: template });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    if (error.name === 'ZodError') {
      return reply.status(400).send({ error: "Dados inválidos", details: error.errors });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Busca um template por ID
 */
export async function read(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    
    const template = await service.read(id, userId);
    reply.send({ data: template });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Busca um template com suas seções
 */
export async function readWithSections(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    
    const template = await service.readWithSections(id, userId);
    reply.send({ data: template });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Atualiza um template
 */
export async function update(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    const validatedData = UpdateTemplateSchema.parse(req.body);
    const template = await service.update(id, validatedData, userId);
    
    reply.send({ data: template });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    if (error.name === 'ZodError') {
      return reply.status(400).send({ error: "Dados inválidos", details: error.errors });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Remove um template
 */
export async function remove(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    await service.remove(id, userId);
    reply.status(204).send();
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Ativa/desativa um template
 */
export async function activate(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    const validatedData = ActivateTemplateSchema.parse(req.body);
    const template = await service.activate(id, validatedData, userId);
    
    reply.send({ data: template });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    if (error.name === 'ZodError') {
      return reply.status(400).send({ error: "Dados inválidos", details: error.errors });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Publica/despublica um template (admin only)
 */
export async function publish(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    const isAdmin = (req as any).user?.role === 'admin';
    
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    const validatedData = PublishTemplateSchema.parse(req.body);
    const template = await service.publish(id, validatedData, userId, isAdmin);
    
    reply.send({ data: template });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    if (error.name === 'ZodError') {
      return reply.status(400).send({ error: "Dados inválidos", details: error.errors });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

// ===== TEMPLATE SECTIONS =====

/**
 * Lista seções de um template
 */
export async function listSections(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { templateId } = req.params as { templateId: string };
    const userId = (req as any).user?.id;
    
    const sections = await service.listSections(templateId, userId);
    reply.send({ data: sections });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Cria uma nova seção
 */
export async function createSection(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { templateId } = req.params as { templateId: string };
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    const validatedData = CreateTemplateSectionSchema.parse(req.body);
    const section = await service.createSection(templateId, validatedData, userId);
    
    reply.status(201).send({ data: section });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    if (error.name === 'ZodError') {
      return reply.status(400).send({ error: "Dados inválidos", details: error.errors });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Busca uma seção por ID
 */
export async function readSection(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    
    const section = await service.readSection(id, userId);
    reply.send({ data: section });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Atualiza uma seção
 */
export async function updateSection(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    const validatedData = UpdateTemplateSectionSchema.parse(req.body);
    const section = await service.updateSection(id, validatedData, userId);
    
    reply.send({ data: section });
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    if (error.name === 'ZodError') {
      return reply.status(400).send({ error: "Dados inválidos", details: error.errors });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Remove uma seção
 */
export async function removeSection(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    await service.removeSection(id, userId);
    reply.status(204).send();
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}

/**
 * Reordena seções de um template
 */
export async function reorderSections(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { templateId } = req.params as { templateId: string };
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return reply.status(401).send({ error: "Usuário não autenticado" });
    }
    
    const { sections } = req.body as { sections: { id: string; ordem: number }[] };
    
    if (!Array.isArray(sections)) {
      return reply.status(400).send({ error: "Campo 'sections' deve ser um array" });
    }
    
    await service.reorderSections(templateId, sections, userId);
    reply.status(204).send();
  } catch (error) {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    reply.status(500).send({ error: "Erro interno do servidor" });
  }
}
