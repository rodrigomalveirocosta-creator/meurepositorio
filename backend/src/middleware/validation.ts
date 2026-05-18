import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';

/**
 * Middleware para verificar erros de validação
 */
export const validate = (req: Request, res: Response, next: NextFunction): void => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: 'Erros de validação',
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
    return;
  }
  
  next();
};

/**
 * Regras de validação para email
 */
export const emailValidation: ValidationChain[] = [
  // Implementado nos controllers específicos
];

/**
 * Regras de validação para password
 */
export const passwordValidation: ValidationChain[] = [
  // Implementado nos controllers específicos
];
