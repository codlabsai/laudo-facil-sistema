import { FastifyReply, FastifyRequest } from "fastify";
import * as service from "./service";
import { CreateParameterSchema, UpdateParameterSchema, ListParametersQuery } from "./dto";

/**
 * Lista parâmetros com filtros opcionais
 */
export async function list(req: FastifyRequest, reply: FastifyReply) {
  try {
    const query = req.query as ListParametersQuery;
    const userId = (req as any).user?.id;
    
    const data = await service.list(query, userId);
    reply.send({ success: true, data });
  } catch (error) {
    reply.status(500).send({ success: false, error: 'internal_server_error' });
  }
}

/**
 * Cria um novo parâmetro
 */
export async function create(req: FastifyRequest, reply: FastifyReply) {
  try {
    const validation = CreateParameterSchema.safeParse(req.body);
    if (!validation.success) {
      return reply.status(400).send({
        success: false,
        error: 'validation_error',
        errors: validation.error.errors
      });
    }

    const userId = (req as any).user?.id;
    const data = await service.create(validation.data, userId);
    reply.status(201).send({ success: true, data });
  } catch (error: any) {
    if (error.message?.includes('duplicate key')) {
      return reply.status(409).send({ success: false, error: 'key_already_exists' });
    }
    reply.status(500).send({ success: false, error: 'internal_server_error' });
  }
}

/**
 * Busca um parâmetro por ID
 */
export async function read(req: FastifyRequest, reply: FastifyReply) {
  try {
    const id = (req.params as any).id;
    const userId = (req as any).user?.id;
    
    const data = await service.read(id, userId);
    if (!data) {
      return reply.status(404).send({ success: false, error: "not_found" });
    }
    
    reply.send({ success: true, data });
  } catch (error) {
    reply.status(500).send({ success: false, error: 'internal_server_error' });
  }
}

/**
 * Atualiza um parâmetro
 */
export async function update(req: FastifyRequest, reply: FastifyReply) {
  try {
    const validation = UpdateParameterSchema.safeParse(req.body);
    if (!validation.success) {
      return reply.status(400).send({
        success: false,
        error: 'validation_error',
        errors: validation.error.errors
      });
    }

    const id = (req.params as any).id;
    const userId = (req as any).user?.id;
    
    const data = await service.update(id, validation.data, userId);
    if (!data) {
      return reply.status(404).send({ success: false, error: "not_found" });
    }
    
    reply.send({ success: true, data });
  } catch (error: any) {
    if (error.message?.includes('permission_denied')) {
      return reply.status(403).send({ success: false, error: 'permission_denied' });
    }
    reply.status(500).send({ success: false, error: 'internal_server_error' });
  }
}

/**
 * Remove um parâmetro
 */
export async function remove(req: FastifyRequest, reply: FastifyReply) {
  try {
    const id = (req.params as any).id;
    const userId = (req as any).user?.id;
    
    const success = await service.remove(id, userId);
    if (!success) {
      return reply.status(404).send({ success: false, error: "not_found" });
    }
    
    reply.status(204).send();
  } catch (error: any) {
    if (error.message?.includes('permission_denied')) {
      return reply.status(403).send({ success: false, error: 'permission_denied' });
    }
    reply.status(500).send({ success: false, error: 'internal_server_error' });
  }
}
