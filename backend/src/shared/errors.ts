/**
 * Classe de erro personalizada para a aplicação
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Mantém o stack trace correto
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Erros comuns da aplicação
 */
export const CommonErrors = {
  UNAUTHORIZED: new AppError('Não autorizado', 401),
  FORBIDDEN: new AppError('Acesso negado', 403),
  NOT_FOUND: new AppError('Recurso não encontrado', 404),
  VALIDATION_ERROR: new AppError('Dados inválidos', 400),
  INTERNAL_SERVER_ERROR: new AppError('Erro interno do servidor', 500),
} as const;