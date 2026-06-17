import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware } from '../middleware/auth';
import { Customer, PaginationQuery, PaginatedResponse } from '../types';

const router = Router();
router.use(authMiddleware);

router.get('/', (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, search = '', level = '', status = '' } = req.query as unknown as PaginationQuery & { level?: string; status?: string };
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (search) { conditions.push('(c.name LIKE ? OR c.contact_person LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
  if (level) { conditions.push('c.level = ?'); params.push(level); }
  if (status) { conditions.push('c.status = ?'); params.push(status); }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = db.prepare(`SELECT COUNT(*) as total FROM customers c ${where}`).get(...params) as { total: number };
  const offset = (Number(page) - 1) * Number(pageSize);
  const list = db.prepare(`SELECT c.*, u.real_name as creator_name FROM customers c LEFT JOIN users u ON c.created_by = u.id ${where} ORDER BY c.id DESC LIMIT ? OFFSET ?`).all(...params, Number(pageSize), offset);
  const result: PaginatedResponse<Customer & { creator_name?: string }> = { list: list as (Customer & { creator_name?: string })[], total: countRow.total, page: Number(page), pageSize: Number(pageSize) };
  res.json({ code: 200, data: result });
});

router.get('/all', (_req: Request, res: Response) => {
  const list = db.prepare('SELECT id, name FROM customers WHERE status = ? ORDER BY name').all('active');
  res.json({ code: 200, data: list });
});

router.get('/:id', (req: Request, res: Response) => {
  const row = db.prepare('SELECT c.*, u.real_name as creator_name FROM customers c LEFT JOIN users u ON c.created_by = u.id WHERE c.id = ?').get(Number(req.params.id)) as (Customer & { creator_name?: string }) | undefined;
  if (!row) { res.status(404).json({ code: 404, message: '客户不存在' }); return; }
  res.json({ code: 200, data: row });
});

router.post('/', (req: Request, res: Response) => {
  const { name, contact_person, phone, email, address, industry, level, source, status, notes } = req.body;
  if (!name) { res.status(400).json({ code: 400, message: '客户名称不能为空' }); return; }
  const result = db.prepare('INSERT INTO customers (name, contact_person, phone, email, address, industry, level, source, status, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(name, contact_person || null, phone || null, email || null, address || null, industry || null, level || 'C', source || null, status || 'active', notes || null, req.user!.userId);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'create', 'customers', `创建客户: ${name}`, req.ip);
  res.status(201).json({ code: 201, data: { id: result.lastInsertRowid }, message: '客户创建成功' });
});

router.put('/:id', (req: Request, res: Response) => {
  const { name, contact_person, phone, email, address, industry, level, source, status, notes } = req.body;
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM customers WHERE id = ?').get(id)) { res.status(404).json({ code: 404, message: '客户不存在' }); return; }
  db.prepare("UPDATE customers SET name=?, contact_person=?, phone=?, email=?, address=?, industry=?, level=?, source=?, status=?, notes=?, updated_at=datetime('now','localtime') WHERE id=?").run(name, contact_person || null, phone || null, email || null, address || null, industry || null, level || 'C', source || null, status || 'active', notes || null, id);
  res.json({ code: 200, message: '客户更新成功' });
});

router.delete('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const contracts = db.prepare('SELECT COUNT(*) as count FROM contracts WHERE customer_id = ?').get(id) as { count: number };
  if (contracts.count > 0) { res.status(400).json({ code: 400, message: '该客户下有合同关联，无法删除' }); return; }
  db.prepare('DELETE FROM customers WHERE id = ?').run(id);
  res.json({ code: 200, message: '客户已删除' });
});

export default router;
