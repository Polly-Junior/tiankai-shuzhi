import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import { authMiddleware, requireRole } from '../middleware/auth';
import { User, PaginationQuery, PaginatedResponse } from '../types';

const router = Router();
router.use(authMiddleware);

router.get('/', requireRole('super_admin', 'admin'), (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, search = '', role = '', status = '' } = req.query as unknown as PaginationQuery & { role?: string; status?: string };
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (search) { conditions.push('(username LIKE ? OR real_name LIKE ? OR email LIKE ? OR phone LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
  if (role) { conditions.push('role = ?'); params.push(role); }
  if (status) { conditions.push('status = ?'); params.push(status); }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = db.prepare(`SELECT COUNT(*) as total FROM users ${where}`).get(...params) as { total: number };
  const offset = (Number(page) - 1) * Number(pageSize);
  const list = db.prepare(`SELECT id, username, real_name, email, phone, avatar_url, role, status, last_login_at, created_at, updated_at FROM users ${where} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...params, Number(pageSize), offset);

  const result: PaginatedResponse<Omit<User, 'password_hash'>> = { list: list as Omit<User, 'password_hash'>[], total: countRow.total, page: Number(page), pageSize: Number(pageSize) };
  res.json({ code: 200, data: result });
});

router.get('/:id', requireRole('super_admin', 'admin'), (req: Request, res: Response) => {
  const user = db.prepare('SELECT id, username, real_name, email, phone, avatar_url, role, status, last_login_at, created_at, updated_at FROM users WHERE id = ?').get(Number(req.params.id));
  if (!user) { res.status(404).json({ code: 404, message: '用户不存在' }); return; }
  res.json({ code: 200, data: user });
});

router.post('/', requireRole('super_admin', 'admin'), (req: Request, res: Response) => {
  const { username, password, real_name, email, phone, role } = req.body;
  if (!username || !password || !real_name) { res.status(400).json({ code: 400, message: '用户名、密码和姓名不能为空' }); return; }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) { res.status(409).json({ code: 409, message: '用户名已存在' }); return; }

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (username, password_hash, real_name, email, phone, role) VALUES (?, ?, ?, ?, ?, ?)').run(username, hash, real_name, email || null, phone || null, role || 'staff');
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'create', 'users', `创建用户: ${real_name}`, req.ip);
  res.status(201).json({ code: 201, data: { id: result.lastInsertRowid }, message: '用户创建成功' });
});

router.put('/:id', requireRole('super_admin', 'admin'), (req: Request, res: Response) => {
  const { real_name, email, phone, role, status } = req.body;
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM users WHERE id = ?').get(id)) { res.status(404).json({ code: 404, message: '用户不存在' }); return; }
  db.prepare("UPDATE users SET real_name=?, email=?, phone=?, role=?, status=?, updated_at=datetime('now','localtime') WHERE id=?").run(real_name, email || null, phone || null, role, status, id);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'update', 'users', `更新用户 ID:${id}`, req.ip);
  res.json({ code: 200, message: '用户更新成功' });
});

router.delete('/:id', requireRole('super_admin'), (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (id === req.user!.userId) { res.status(400).json({ code: 400, message: '不能删除自己的账户' }); return; }
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ code: 200, message: '用户已删除' });
});

router.put('/:id/reset-password', requireRole('super_admin', 'admin'), (req: Request, res: Response) => {
  const hash = bcrypt.hashSync('123456', 10);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now','localtime') WHERE id = ?").run(hash, Number(req.params.id));
  res.json({ code: 200, message: '密码已重置为 123456' });
});

export default router;
