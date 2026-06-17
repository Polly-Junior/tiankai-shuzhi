import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware } from '../middleware/auth';
import { Product, PaginationQuery, PaginatedResponse } from '../types';

const router = Router();
router.use(authMiddleware);

router.get('/', (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, search = '', type = '', status = '' } = req.query as unknown as PaginationQuery & { type?: string; status?: string };
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (search) { conditions.push('(name LIKE ? OR description LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
  if (type) { conditions.push('type = ?'); params.push(type); }
  if (status) { conditions.push('status = ?'); params.push(status); }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = db.prepare(`SELECT COUNT(*) as total FROM products ${where}`).get(...params) as { total: number };
  const offset = (Number(page) - 1) * Number(pageSize);
  const list = db.prepare(`SELECT p.*, u.real_name as creator_name FROM products p LEFT JOIN users u ON p.created_by = u.id ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`).all(...params, Number(pageSize), offset);
  res.json({ code: 200, data: { list, total: countRow.total, page: Number(page), pageSize: Number(pageSize) } as PaginatedResponse<Product> });
});

router.get('/:id', (req: Request, res: Response) => {
  const row = db.prepare('SELECT p.*, u.real_name as creator_name FROM products p LEFT JOIN users u ON p.created_by = u.id WHERE p.id = ?').get(Number(req.params.id)) as (Product & { creator_name?: string }) | undefined;
  if (!row) { res.status(404).json({ code: 404, message: '产品不存在' }); return; }
  const product = { ...row };
  if (product.features && typeof product.features === 'string') {
    try { product.features = JSON.parse(product.features as string); } catch { /* keep string */ }
  }
  res.json({ code: 200, data: product });
});

router.post('/', (req: Request, res: Response) => {
  const { name, version, type, description, features, status, release_date, documentation_url } = req.body;
  if (!name || !version || !type) { res.status(400).json({ code: 400, message: '产品名称、版本和类型不能为空' }); return; }
  const featuresStr = Array.isArray(features) ? JSON.stringify(features) : features || null;
  const result = db.prepare('INSERT INTO products (name, version, type, description, features, status, release_date, documentation_url, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(name, version, type, description || null, featuresStr, status || 'development', release_date || null, documentation_url || null, req.user!.userId);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'create', 'products', `创建产品: ${name} v${version}`, req.ip);
  res.status(201).json({ code: 201, data: { id: result.lastInsertRowid }, message: '产品创建成功' });
});

router.put('/:id', (req: Request, res: Response) => {
  const { name, version, type, description, features, status, release_date, documentation_url } = req.body;
  const id = Number(req.params.id);
  const featuresStr = Array.isArray(features) ? JSON.stringify(features) : features || null;
  db.prepare("UPDATE products SET name=?, version=?, type=?, description=?, features=?, status=?, release_date=?, documentation_url=?, updated_at=datetime('now','localtime') WHERE id=?").run(name, version, type, description || null, featuresStr, status, release_date || null, documentation_url || null, id);
  res.json({ code: 200, message: '产品更新成功' });
});

router.delete('/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(Number(req.params.id));
  res.json({ code: 200, message: '产品已删除' });
});

export default router;
