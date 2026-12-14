import jwt from 'jsonwebtoken';
import db from '../db.js';

export function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Потрібна авторизація' });

  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    const user = db.prepare('SELECT id, name, email, phone, role, is_blocked FROM users WHERE id = ?').get(data.id);
    if (!user) return res.status(401).json({ error: 'Користувача не знайдено' });
    if (user.is_blocked) return res.status(403).json({ error: 'Акаунт заблоковано' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Невірний токен' });
  }
}

export function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Тільки для адміністратора' });
  next();
}
