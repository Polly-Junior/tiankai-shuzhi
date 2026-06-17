import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware } from '../middleware/auth';
import { Contract, PaginationQuery, PaginatedResponse } from '../types';

const router = Router();
router.use(authMiddleware);

router.get('/', (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, search = '', status = '', payment_status = '' } = req.query as unknown as PaginationQuery & { status?: string; payment_status?: string };
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (search) { conditions.push('(ct.contract_no LIKE ? OR ct.name LIKE ? OR cu.name LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { conditions.push('ct.status = ?'); params.push(status); }
  if (payment_status) { conditions.push('ct.payment_status = ?'); params.push(payment_status); }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = db.prepare(`SELECT COUNT(*) as total FROM contracts ct ${where.includes('cu.') ? 'LEFT JOIN customers cu ON ct.customer_id = cu.id' : ''} ${where}`).get(...params) as { total: number };
  const offset = (Number(page) - 1) * Number(pageSize);
  const list = db.prepare(`SELECT ct.*, cu.name as customer_name, s.name as supplier_name, u.real_name as creator_name FROM contracts ct LEFT JOIN customers cu ON ct.customer_id = cu.id LEFT JOIN suppliers s ON ct.supplier_id = s.id LEFT JOIN users u ON ct.created_by = u.id ${where} ORDER BY ct.id DESC LIMIT ? OFFSET ?`).all(...params, Number(pageSize), offset);
  const result: PaginatedResponse<Contract & { customer_name?: string }> = { list: list as (Contract & { customer_name?: string })[], total: countRow.total, page: Number(page), pageSize: Number(pageSize) };
  res.json({ code: 200, data: result });
});

router.get('/:id', (req: Request, res: Response) => {
  const row = db.prepare('SELECT ct.*, cu.name as customer_name, s.name as supplier_name, u.real_name as creator_name FROM contracts ct LEFT JOIN customers cu ON ct.customer_id = cu.id LEFT JOIN suppliers s ON ct.supplier_id = s.id LEFT JOIN users u ON ct.created_by = u.id WHERE ct.id = ?').get(Number(req.params.id)) as (Contract & { customer_name?: string; supplier_name?: string }) | undefined;
  if (!row) { res.status(404).json({ code: 404, message: '合同不存在' }); return; }
  res.json({ code: 200, data: row });
});

router.post('/', (req: Request, res: Response) => {
  const { contract_no, customer_id, supplier_id, name, amount, signed_date, start_date, end_date, status, payment_status, notes } = req.body;
  if (!contract_no || !customer_id || !name || !amount) { res.status(400).json({ code: 400, message: '合同编号、客户、名称和金额不能为空' }); return; }
  if (db.prepare('SELECT id FROM contracts WHERE contract_no = ?').get(contract_no)) { res.status(409).json({ code: 409, message: '合同编号已存在' }); return; }
  const result = db.prepare('INSERT INTO contracts (contract_no, customer_id, supplier_id, name, amount, signed_date, start_date, end_date, status, payment_status, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(contract_no, customer_id, supplier_id || null, name, amount, signed_date || null, start_date || null, end_date || null, status || 'draft', payment_status || 'unpaid', notes || null, req.user!.userId);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'create', 'contracts', `创建合同: ${contract_no}`, req.ip);
  res.status(201).json({ code: 201, data: { id: result.lastInsertRowid }, message: '合同创建成功' });
});

router.put('/:id', (req: Request, res: Response) => {
  const { contract_no, customer_id, supplier_id, name, amount, signed_date, start_date, end_date, status, payment_status, notes } = req.body;
  const id = Number(req.params.id);
  db.prepare("UPDATE contracts SET contract_no=?, customer_id=?, supplier_id=?, name=?, amount=?, signed_date=?, start_date=?, end_date=?, status=?, payment_status=?, notes=?, updated_at=datetime('now','localtime') WHERE id=?").run(contract_no, customer_id, supplier_id || null, name, amount, signed_date || null, start_date || null, end_date || null, status, payment_status, notes || null, id);
  res.json({ code: 200, message: '合同更新成功' });
});

router.delete('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const projects = db.prepare('SELECT COUNT(*) as count FROM projects WHERE contract_id = ?').get(id) as { count: number };
  if (projects.count > 0) { res.status(400).json({ code: 400, message: '该合同下有项目关联，无法删除' }); return; }
  db.prepare('DELETE FROM contracts WHERE id = ?').run(id);
  res.json({ code: 200, message: '合同已删除' });
});

export default router;
