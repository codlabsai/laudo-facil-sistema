import { FastifyRequest, FastifyReply } from 'fastify';
import { exportService } from './service';
import { ExportRequestSchema, ExportOptions, ExportFormat } from './dto';
import { AppError } from '../../shared/errors';

// Extend FastifyRequest to include user
interface AuthenticatedRequest extends FastifyRequest {
  user?: {
    id: string;
    email: string;
  };
}

/**
 * Interface para parâmetros da requisição de exportação
 */
interface ExportParams {
  documentId: string;
}

/**
 * Interface para query parameters da exportação
 */
interface ExportQuery {
  format?: ExportFormat;
  include_summary?: string;
  page_numbering?: string;
  font_size?: string;
  margin_top?: string;
  margin_bottom?: string;
  margin_left?: string;
  margin_right?: string;
  header_text?: string;
  footer_text?: string;
}

/**
 * Controller para exportação de documentos
 */
export class ExportController {
  /**
   * Exporta um documento no formato especificado
   */
  async exportDocument(req: AuthenticatedRequest, reply: FastifyReply) {
    try {
      // Verificar autenticação
      if (!req.user?.id) {
        throw new AppError('Usuário não autenticado', 401);
      }

      const params = req.params as ExportParams;
      const query = req.query as ExportQuery;

      // Validar parâmetros obrigatórios
      if (!params.documentId) {
        throw new AppError('ID do documento é obrigatório', 400);
      }

      // Construir opções de exportação com valores padrão
      const options: ExportOptions = {
        format: query.format || ExportFormat.PDF,
        include_summary: query.include_summary === 'true',
        page_numbering: query.page_numbering !== 'false', // padrão true
        font_size: query.font_size ? parseInt(query.font_size) : 12,
        margin_top: query.margin_top ? parseFloat(query.margin_top) : 25,
        margin_bottom: query.margin_bottom ? parseFloat(query.margin_bottom) : 25,
        margin_left: query.margin_left ? parseFloat(query.margin_left) : 25,
        margin_right: query.margin_right ? parseFloat(query.margin_right) : 25,
        header_text: query.header_text,
        footer_text: query.footer_text
      };

      // Validar formato
      if (!Object.values(ExportFormat).includes(options.format)) {
        throw new AppError('Formato de exportação inválido', 400);
      }

      // Validar opções numéricas
      if (options.font_size < 8 || options.font_size > 24) {
        throw new AppError('Tamanho da fonte deve estar entre 8 e 24', 400);
      }

      if (options.margin_top < 0 || options.margin_top > 50) {
        throw new AppError('Margem superior deve estar entre 0 e 50mm', 400);
      }

      if (options.margin_bottom < 0 || options.margin_bottom > 50) {
        throw new AppError('Margem inferior deve estar entre 0 e 50mm', 400);
      }

      if (options.margin_left < 0 || options.margin_left > 50) {
        throw new AppError('Margem esquerda deve estar entre 0 e 50mm', 400);
      }

      if (options.margin_right < 0 || options.margin_right > 50) {
        throw new AppError('Margem direita deve estar entre 0 e 50mm', 400);
      }

      // Gerar arquivo
      const { buffer, response } = await exportService.exportDocument(
        params.documentId,
        options,
        req.user.id
      );

      // Configurar headers para download
      reply.header('Content-Type', response.content_type);
      reply.header('Content-Disposition', `attachment; filename="${response.filename}"`);
      reply.header('Content-Length', response.size.toString());
      reply.header('Cache-Control', 'no-cache, no-store, must-revalidate');
      reply.header('Pragma', 'no-cache');
      reply.header('Expires', '0');

      // Enviar arquivo como stream
      reply.send(buffer);
    } catch (error) {
      console.error('Erro na exportação:', error);
      
      if (error instanceof AppError) {
        return reply.status(error.statusCode).send({
          error: 'Export Error',
          message: error.message
        });
      } else {
        reply.status(500).send({ 
          error: 'internal_server_error', 
          message: 'Erro interno do servidor' 
        });
      }
    }
  }

  /**
   * Lista os formatos de exportação disponíveis
   */
  async getAvailableFormats(_req: FastifyRequest, reply: FastifyReply) {
    try {
      const formats = Object.values(ExportFormat).map(format => ({
        format,
        description: this.getFormatDescription(format)
      }));

      reply.send({
        formats,
        default_options: {
          include_summary: false,
          page_numbering: true,
          font_size: 12,
          margin_top: 25,
          margin_bottom: 25,
          margin_left: 25,
          margin_right: 25
        }
      });
    } catch (error) {
      console.error('Erro ao listar formatos:', error);
      reply.status(500).send({ 
        error: 'internal_server_error', 
        message: 'Erro interno do servidor' 
      });
    }
  }

  /**
   * Retorna a descrição de um formato de exportação
   */
  private getFormatDescription(format: ExportFormat): string {
    switch (format) {
      case ExportFormat.PDF:
        return 'Portable Document Format - Ideal para visualização e impressão';
      case ExportFormat.DOCX:
        return 'Microsoft Word Document - Editável no Microsoft Word';
      case ExportFormat.ODT:
        return 'OpenDocument Text - Compatível com LibreOffice e OpenOffice';
      default:
        return 'Formato desconhecido';
    }
  }
}

// Instância singleton do controller
const exportController = new ExportController();

// Exportar funções para compatibilidade com o padrão do projeto
export async function exportDocument(req: AuthenticatedRequest, reply: FastifyReply) {
  return exportController.exportDocument(req, reply);
}

export async function getAvailableFormats(req: FastifyRequest, reply: FastifyReply) {
  return exportController.getAvailableFormats(req, reply);
}

// Manter compatibilidade com funções CRUD básicas (caso necessário)
export async function list(_req: FastifyRequest, reply: FastifyReply) {
  reply.status(501).send({ error: 'not_implemented', message: 'Use /formats para listar formatos disponíveis' });
}

export async function create(_req: FastifyRequest, reply: FastifyReply) {
  reply.status(501).send({ error: 'not_implemented', message: 'Use /export/:documentId para exportar documentos' });
}

export async function read(_req: FastifyRequest, reply: FastifyReply) {
  reply.status(501).send({ error: 'not_implemented', message: 'Use /export/:documentId para exportar documentos' });
}

export async function update(_req: FastifyRequest, reply: FastifyReply) {
  reply.status(501).send({ error: 'not_implemented', message: 'Operação não suportada' });
}

export async function remove(_req: FastifyRequest, reply: FastifyReply) {
  reply.status(501).send({ error: 'not_implemented', message: 'Operação não suportada' });
}
