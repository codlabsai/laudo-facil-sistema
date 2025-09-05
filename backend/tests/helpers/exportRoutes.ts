import { FastifyInstance } from "fastify";
import * as controller from "../../src/modules/export/controller";
import { ExportFormat } from "../../src/modules/export/dto";

// Schemas para validação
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
 * Registra rotas de exportação para testes (sem autenticação)
 */
export async function registerExportRoutesTest(fastify: FastifyInstance) {
  // GET /export/formats - Lista formatos disponíveis
  fastify.get("/export/formats", {
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            formats: {
              type: 'array',
              items: { type: 'string' }
            },
            default_options: {
              type: 'object'
            }
          }
        }
      }
    }
  }, controller.getAvailableFormats);
  
  // GET /export/:documentId - Exporta documento
  fastify.get("/export/:documentId", {
    schema: {
      params: exportParamsSchema,
      querystring: exportQuerySchema,
      response: {
        200: {
          type: 'string',
          format: 'binary'
        },
        400: {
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
        }
      }
    }
  }, controller.exportDocument);
}