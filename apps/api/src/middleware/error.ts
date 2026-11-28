import { Request, Response, NextFunction } from 'express';
import { config } from '../config';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  const statusCode = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';

  if (!config.isProd) {
    console.error('[API Error]:', err);
  }

  res.status(statusCode).json({
    error: message,
    ...(config.isProd ? {} : { stack: err.stack }),
  });
}
