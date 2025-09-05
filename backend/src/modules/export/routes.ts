import { FastifyInstance } from 'fastify';
import * as ctrl from './controller';
import { ensureAuth } from '../../middleware/auth';
import { ExportFormat } from './dto';

/**
 * Schema para validação dos parâmetros de exportação
 */
const exportParamsSchema = {
  type: 'object',
  properties: {
    documentId: {
      type: 'string',
      format: 'uuid',
      description: 'ID do documento a ser exportado'
    }
  },
  required: ['documentId']
};

/**
 * Schema para validação dos query parameters de exportação
 */
const exportQuerySchema = {
  type: 'object',
  properties: {
    format: {
      type: 'string',
      enum: Object.values(ExportFormat),
      description: 'Formato de exportação (PDF, DOCX, ODT)'
    },
    include_summary: {
      type: 'string',
      enum: ['true', 'false'],
      description: 'Incluir sumário no documento'
    },
    page_numbering: {
      type: 'string',
      enum: ['true', 'false'],
      description: 'Incluir numeração de páginas'
    },
    font_size: {
      type: 'string',
      pattern: '^([8-9]|1[0-9]|2[0-4])$',
      description: 'Tamanho da fonte (8-24)'
    },
    margin_top: {
      type: 'string',
      pattern: '^([0-9]|[1-4][0-9]|50)$',
      description: 'Margem superior em mm (0-50)'
    },
    margin_bottom: {
      type: 'string',
      pattern: '^([0-9]|[1-4][0-9]|50)$',
      description: 'Margem inferior em mm (0-50)'
    },
    margin_left: {
      type: 'string',
      pattern: '^([0-9]|[1-4][0-9]|50)$',
      description: 'Margem esquerda em mm (0-50)'
    },
    margin_right: {
      type: 'string',
      pattern: '^([0-9]|[1-4][0-9]|50)$',
      description: 'Margem direita em mm (0-50)'
    },
    header_text: {
      type: 'string',
      maxLength: 200,
      description: 'Texto do cabeçalho'
    },
    footer_text: {
      type: 'string',
      maxLength: 200,
      description: 'Texto do rodapé'
    }
  },
  additionalProperties: false
};

/**
 * Registra as rotas de exportação
 */
export function registerExportRoutes(app: FastifyInstance) {
  // Aplicar middleware de autenticação a todas as rotas
  app.addHook('preHandler', ensureAuth);

  // GET /export/formats - Lista formatos disponíveis
  app.get('/export/formats', {
    schema: {
      description: 'Lista os formatos de exportação disponíveis',
      tags: ['Export'],
      response: {
        200: {
          type: 'object',
          properties: {
            formats: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  format: { type: 'string' },
                  description: { type: 'string' }
                }
              }
            },
            default_options: {
              type: 'object',
              properties: {
                include_summary: { type: 'boolean' },
                page_numbering: { type: 'boolean' },
                font_size: { type: 'number' },
                margin_top: { type: 'number' },
                margin_bottom: { type: 'number' },
                margin_left: { type: 'number' },
                margin_right: { type: 'number' }
              }
            }
          }
        }
      }
    }
  }, ctrl.getAvailableFormats);

  // GET /export/:documentId - Exporta documento
  app.get('/export/:documentId', {
    schema: {
      description: 'Exporta um documento no formato especificado',
      tags: ['Export'],
      params: exportParamsSchema,
      querystring: exportQuerySchema,
      response: {
        200: {
          type: 'string',
          format: 'binary',
          description: 'Arquivo exportado'
        },
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        },
        500: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, ctrl.exportDocument);

  // Manter compatibilidade com rotas CRUD básicas (retornando 501 Not Implemented)
  app.get('/export', {
    schema: {
      description: 'Operação não implementada - Use /export/formats',
      tags: ['Export'],
      response: {
        501: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, ctrl.list);

  app.post('/export', {
    schema: {
      description: 'Operação não implementada - Use GET /export/:documentId',
      tags: ['Export'],
      response: {
        501: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, ctrl.create);

  app.get('/export/:id', {
    schema: {
      description: 'Operação não implementada - Use GET /export/:documentId',
      tags: ['Export'],
      response: {
        501: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, ctrl.read);

  app.patch('/export/:id', {
    schema: {
      description: 'Operação não suportada',
      tags: ['Export'],
      response: {
        501: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, ctrl.update);

  app.delete('/export/:id', {
    schema: {
      description: 'Operação não suportada',
      tags: ['Export'],
      response: {
        501: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, ctrl.remove);
}

/**
 * Registra as rotas de exportação com prefixo personalizado
 */
export function registerExportRoutesWithPrefix(app: FastifyInstance, prefix: string = '/api/v1') {
  app.register(async function(fastify) {
    registerExportRoutes(fastify);
  }, { prefix });
}
