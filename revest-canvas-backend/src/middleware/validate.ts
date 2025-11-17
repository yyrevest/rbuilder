import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import logger from '../utils/logger';

export const validate = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // For body validation (POST/PUT requests)
      if (req.method === 'POST' || req.method === 'PUT') {
        await schema.parseAsync(req.body);
      } else {
        // For query/params validation (GET requests)
        // Check if this is a path parameter validation (like /templates/:id)
        if (req.params && Object.keys(req.params).length > 0) {
          // This is a path parameter validation
          await schema.parseAsync(req.params);
        } else {
          // This is a query parameter validation
          const queryData = {
            query: req.query,
            params: req.params,
          };
          
          logger.info('Validating query data:', { 
            method: req.method, 
            path: req.path, 
            query: req.query,
            params: req.params 
          });
          
          await schema.parseAsync(queryData);
        }
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const validationErrors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        logger.warn('Validation failed', { 
          errors: validationErrors, 
          path: req.path,
          method: req.method,
          query: req.query,
          body: req.body,
          params: req.params
        });
        
        res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: validationErrors,
        });
        return;
      }
      
      logger.error('Validation middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
      });
      return;
    }
  };
};
