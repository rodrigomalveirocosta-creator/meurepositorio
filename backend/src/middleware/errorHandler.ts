import { Request, Response, NextFunction } from 'express';

/**
 * Handler global de erros
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Error:', err);

  // Erros do Prisma
  if (err.name === 'PrismaClientKnownRequestError') {
    res.status(400).json({
      success: false,
      message: 'Erro na base de dados',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
    return;
  }

  // Erros de validação do Express Validator
  if (err.name === 'ValidationError') {
    res.status(400).json({
      success: false,
      message: 'Erro de validação',
      errors: (err as any).errors,
    });
    return;
  }

  // Erro genérico
  res.status(err instanceof Error && (err as any).status ? (err as any).status : 500).json({
    success: false,
    message: err.message || 'Erro interno do servidor',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};

/**
 * Handler para rotas não encontradas
 */
export const notFoundHandler = (req: Request, res: Response, next: NextFunction): void => {
  res.status(404).json({
    success: false,
    message: `Rota não encontrada: ${req.originalUrl}`,
  });
};
