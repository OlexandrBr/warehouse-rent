import { Router } from 'express';
import db from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

// GET /api/users — всі користувачі (адмін)
router.get('/', auth, adminOnly, (req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.role, u.is_blocked, u.created_at,
      (SELECT COUNT(*) FROM contracts c WHERE c.user_id = u.id AND c.status = 'active') AS contracts_count
    FROM users u
    ORDER BY u.id DESC
  `).all();
  res.json(rows);
});

// PUT /api/users/:id/block — заблокувати / розблокувати (адмін)
router.put('/:id/block', auth, adminOnly, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });
  if (user.role === 'admin') return res.status(400).json({ error: 'Адміна заблокувати не можна' });

  const newValue = user.is_blocked ? 0 : 1;
  db.prepare('UPDATE users SET is_blocked = ? WHERE id = ?').run(newValue, user.id);
  res.json({ id: user.id, is_blocked: newValue });
});

export default router;
