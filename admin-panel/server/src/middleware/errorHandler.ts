import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  console.error('[Error]', err.message, err.stack);
  res.status(500).json({ code: 500, message: process.env.NODE_ENV === 'production' ? '服务器内部错误' : err.message });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ code: 404, message: '接口不存在' });
}
