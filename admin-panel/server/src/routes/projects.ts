import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware } from '../middleware/auth';
import { Project, ProjectMilestone, PaginationQuery, PaginatedResponse } from '../types';

const router = Router();
router.use(authMiddleware);

router.get('/stats', (_req: Request, res: Response) => {
  const total = (db.prepare('SELECT COUNT(*) as count FROM projects').get() as { count: number }).count;
  const byStatus = db.prepare('SELECT status, COUNT(*) as count FROM projects GROUP BY status').all();
  const byType = db.prepare('SELECT type, COUNT(*) as count FROM projects GROUP BY type').all();
  const avgProgress = (db.prepare('SELECT ROUND(AVG(progress), 1) as avg FROM projects').get() as { avg: number }).avg;
  res.json({ code: 200, data: { total, byStatus, byType, avgProgress } });
});

router.get('/', (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, search = '', status = '', type = '', priority = '' } = req.query as unknown as PaginationQuery & { status?: string; type?: string; priority?: string };
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (search) { conditions.push('(p.project_no LIKE ? OR p.name LIKE ? OR cu.name LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { conditions.push('p.status = ?'); params.push(status); }
  if (type) { conditions.push('p.type = ?'); params.push(type); }
  if (priority) { conditions.push('p.priority = ?'); params.push(priority); }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = db.prepare(`SELECT COUNT(*) as total FROM projects p ${where.includes('cu.') ? 'LEFT JOIN customers cu ON p.customer_id = cu.id' : ''} ${where}`).get(...params) as { total: number };
  const offset = (Number(page) - 1) * Number(pageSize);
  const list = db.prepare(`SELECT p.*, cu.name as customer_name, u.real_name as manager_name FROM projects p LEFT JOIN customers cu ON p.customer_id = cu.id LEFT JOIN users u ON p.manager_id = u.id ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`).all(...params, Number(pageSize), offset);
  const result: PaginatedResponse<Project & { customer_name?: string; manager_name?: string }> = { list: list as (Project & { customer_name?: string; manager_name?: string })[], total: countRow.total, page: Number(page), pageSize: Number(pageSize) };
  res.json({ code: 200, data: result });
});

router.get('/:id', (req: Request, res: Response) => {
  const row = db.prepare('SELECT p.*, cu.name as customer_name, u.real_name as manager_name, ct.contract_no FROM projects p LEFT JOIN customers cu ON p.customer_id = cu.id LEFT JOIN users u ON p.manager_id = u.id LEFT JOIN contracts ct ON p.contract_id = ct.id WHERE p.id = ?').get(Number(req.params.id)) as (Project & { customer_name?: string; manager_name?: string; contract_no?: string }) | undefined;
  if (!row) { res.status(404).json({ code: 404, message: '项目不存在' }); return; }
  const milestones = db.prepare('SELECT * FROM project_milestones WHERE project_id = ? ORDER BY sort_order').all(row.id) as ProjectMilestone[];
  res.json({ code: 200, data: { ...row, milestones } });
});

router.post('/', (req: Request, res: Response) => {
  const { project_no, contract_id, customer_id, name, type, manager_id, status, priority, start_date, end_date, description } = req.body;
  if (!project_no || !customer_id || !name || !type) { res.status(400).json({ code: 400, message: '项目编号、客户、名称和类型不能为空' }); return; }
  const result = db.prepare('INSERT INTO projects (project_no, contract_id, customer_id, name, type, manager_id, status, priority, progress, start_date, end_date, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)').run(project_no, contract_id || null, customer_id, name, type, manager_id || null, status || 'planning', priority || 'medium', start_date || null, end_date || null, description || null, req.user!.userId);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'create', 'projects', `创建项目: ${name}`, req.ip);
  res.status(201).json({ code: 201, data: { id: result.lastInsertRowid }, message: '项目创建成功' });
});

router.put('/:id', (req: Request, res: Response) => {
  const { project_no, contract_id, customer_id, name, type, manager_id, status, priority, progress, start_date, end_date, description } = req.body;
  const id = Number(req.params.id);
  db.prepare("UPDATE projects SET project_no=?, contract_id=?, customer_id=?, name=?, type=?, manager_id=?, status=?, priority=?, progress=?, start_date=?, end_date=?, description=?, updated_at=datetime('now','localtime') WHERE id=?").run(project_no, contract_id || null, customer_id, name, type, manager_id || null, status, priority, progress ?? 0, start_date || null, end_date || null, description || null, id);
  if (status === 'completed') {
    db.prepare("UPDATE project_milestones SET status='completed', completed_at=datetime('now','localtime') WHERE project_id=? AND status!='completed'").run(id);
  }
  res.json({ code: 200, message: '项目更新成功' });
});

router.delete('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM project_milestones WHERE project_id = ?').run(id);
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  res.json({ code: 200, message: '项目已删除' });
});

router.post('/:id/milestones', (req: Request, res: Response) => {
  const { name, description, due_date, sort_order } = req.body;
  if (!name) { res.status(400).json({ code: 400, message: '里程碑名称不能为空' }); return; }
  const result = db.prepare('INSERT INTO project_milestones (project_id, name, description, due_date, sort_order) VALUES (?, ?, ?, ?, ?)').run(Number(req.params.id), name, description || null, due_date || null, sort_order || 0);
  res.status(201).json({ code: 201, data: { id: result.lastInsertRowid }, message: '里程碑创建成功' });
});

router.put('/:id/milestones/:mid', (req: Request, res: Response) => {
  const { name, description, due_date, status, completed_at, sort_order } = req.body;
  const projectId = Number(req.params.id);
  const mid = Number(req.params.mid);
  db.prepare('UPDATE project_milestones SET name=?, description=?, due_date=?, status=?, completed_at=?, sort_order=? WHERE id=?').run(name, description || null, due_date || null, status, completed_at || null, sort_order || 0, mid);
  const stats = db.prepare('SELECT COUNT(*) as total, SUM(CASE WHEN status="completed" THEN 1 ELSE 0 END) as done FROM project_milestones WHERE project_id=?').get(projectId) as { total: number; done: number };
  const progress = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
  db.prepare("UPDATE projects SET progress=?, updated_at=datetime('now','localtime') WHERE id=?").run(progress, projectId);
  res.json({ code: 200, message: '里程碑更新成功' });
});

router.delete('/:id/milestones/:mid', (req: Request, res: Response) => {
  db.prepare('DELETE FROM project_milestones WHERE id=?').run(Number(req.params.mid));
  res.json({ code: 200, message: '里程碑已删除' });
});

export default router;
