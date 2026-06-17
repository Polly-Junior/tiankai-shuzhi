import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import { authMiddleware, generateToken } from '../middleware/auth';
import { LoginRequest, User } from '../types';

const router = Router();

router.post('/login', (req: Request, res: Response) => {
  const { username, password } = req.body as LoginRequest;
  if (!username || !password) { res.status(400).json({ code: 400, message: '请输入用户名和密码' }); return; }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined;
  if (!user) { res.status(401).json({ code: 401, message: '用户名或密码错误' }); return; }
  if (user.status === 'disabled') { res.status(403).json({ code: 403, message: '账户已被禁用，请联系管理员' }); return; }
  if (!bcrypt.compareSync(password, user.password_hash)) { res.status(401).json({ code: 401, message: '用户名或密码错误' }); return; }

  db.prepare("UPDATE users SET last_login_at = datetime('now','localtime') WHERE id = ?").run(user.id);
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(user.id, 'login', 'auth', `${user.real_name} 登录系统`, req.ip);

  const token = generateToken({ userId: user.id, username: user.username, role: user.role });
  const { password_hash, ...userWithoutPassword } = user;
  res.json({ code: 200, data: { token, user: userWithoutPassword } });
});

router.get('/me', authMiddleware, (req: Request, res: Response) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.userId) as User | undefined;
  if (!user) { res.status(404).json({ code: 404, message: '用户不存在' }); return; }
  const { password_hash, ...rest } = user;
  res.json({ code: 200, data: rest });
});

router.post('/logout', authMiddleware, (req: Request, res: Response) => {
  db.prepare('INSERT INTO operation_logs (user_id, action, module, detail, ip_address) VALUES (?, ?, ?, ?, ?)').run(req.user!.userId, 'logout', 'auth', '退出登录', req.ip);
  res.json({ code: 200, message: '已退出登录' });
});

router.put('/password', authMiddleware, (req: Request, res: Response) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) { res.status(400).json({ code: 400, message: '请提供旧密码和新密码' }); return; }
  if (newPassword.length < 6) { res.status(400).json({ code: 400, message: '新密码长度不能少于6位' }); return; }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.userId) as User;
  if (!bcrypt.compareSync(oldPassword, user.password_hash)) { res.status(400).json({ code: 400, message: '旧密码不正确' }); return; }

  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now','localtime') WHERE id = ?").run(hash, req.user!.userId);
  res.json({ code: 200, message: '密码修改成功' });
});

export default router;
