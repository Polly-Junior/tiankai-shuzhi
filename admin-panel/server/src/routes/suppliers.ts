import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware } from '../middleware/auth';
import { Supplier, PaginationQuery, PaginatedResponse } from '../types';

const router = Router();
router.use(authMiddleware);

router.get('/', (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, search = '', cooperation_status = '' } = req.query as unknown as PaginationQuery & { cooperation_status?: string };
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (search) { conditions.push('(s.name LIKE ? OR s.contact_name LIKE ? OR s.contact_phone LIKE ? OR s.contact_email LIKE ? OR s.industry LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
  if (cooperation_status) { conditions.push('s.cooperation_status = ?'); params.push(cooperation_status); }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = db.prepare(`SELECT COUNT(*) as total FROM suppliers s ${where}`).get(...params) as { total: number };
  const offset = (Number(page) - 1) * Number(pageSize);
  const list = db.prepare(`SELECT s.*, u.real_name as creator_name FROM suppliers s LEFT JOIN users u ON s.created_by = u.id ${where} ORDER BY s.id DESC LIMIT ? OFFSET ?`).all(...params, Number(pageSize), offset);
  const result: PaginatedResponse<Supplier & { creator_name?: string }> = { list: list as (Supplier & { creator_name?: string })[], total: countRow.total, page: Number(page), pageSize: Number(pageSize) };
  res.json({ code: 200, data: result });
});

router.get('/options', (_req: Request, res: Response) => {
  const list = db.prepare('SELECT id, name FROM suppliers WHERE cooperation_status = ? ORDER BY name').all('合作中');
  res.json({ code: 200, data: list });
});

router.get('/:id', (req: Request, res: Response) => {
  const supplier = db.prepare('SELECT s.*, u.real_name as creator_name FROM suppliers s LEFT JOIN users u ON s.created_by = u.id WHERE s.id = ?').get(Number(req.params.id)) as (Supplier & { creator_name?: string }) | undefined;
  if (!supplier) { res.status(404).json({ code: 404, message: '供应商不存在' }); return; }
  const contracts = db.prepare('SELECT ct.*, cu.name as customer_name FROM contracts ct LEFT JOIN customers cu ON ct.customer_id = cu.id WHERE ct.supplier_id = ? ORDER BY ct.id DESC').all(Number(req.params.id));
  res.json({ code: 200, data: { ...supplier, contracts } });
});

router.post('/', (req: Request, res: Response) => {
  const { name, industry, contact_name, contact_phone, contact_email, address, annual_purchase_amount, purchase_ratio, cooperation_status, notes } = req.body;
  if (!name) { res.status(400).json({ code: 400, message: '供应商名称不能为空' }); return; }
  const result = db.prepare('INSERT INTO suppliers (name, industry, contact_name, contact_phone, contact_email, address, annual_purchase_amount, purchase_ratio, cooperation_status, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(name, industry || null, contact_name || null, contact_phone || null, contact_email || null, address || null, annual_purchase_amount || 0, purchase_ratio || 0, cooperation_status || '合作中', notes || null, req.user!.userId);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'create', 'suppliers', `创建供应商: ${name}`, req.ip);
  res.status(201).json({ code: 201, data: { id: result.lastInsertRowid }, message: '供应商创建成功' });
});

router.put('/:id', (req: Request, res: Response) => {
  const { name, industry, contact_name, contact_phone, contact_email, address, annual_purchase_amount, purchase_ratio, cooperation_status, notes } = req.body;
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM suppliers WHERE id = ?').get(id)) { res.status(404).json({ code: 404, message: '供应商不存在' }); return; }
  db.prepare("UPDATE suppliers SET name=?, industry=?, contact_name=?, contact_phone=?, contact_email=?, address=?, annual_purchase_amount=?, purchase_ratio=?, cooperation_status=?, notes=?, updated_at=datetime('now','localtime') WHERE id=?").run(name, industry || null, contact_name || null, contact_phone || null, contact_email || null, address || null, annual_purchase_amount || 0, purchase_ratio || 0, cooperation_status || '合作中', notes || null, id);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'update', 'suppliers', `更新供应商: ${name}`, req.ip);
  res.json({ code: 200, message: '供应商更新成功' });
});

router.delete('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const contractCount = db.prepare('SELECT COUNT(*) as count FROM contracts WHERE supplier_id = ?').get(id) as { count: number };
  if (contractCount.count > 0) { res.status(400).json({ code: 400, message: '该供应商下有合同关联，无法删除' }); return; }
  db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'delete', 'suppliers', `删除供应商 ID:${id}`, req.ip);
  res.json({ code: 200, message: '供应商已删除' });
});

export default router;
