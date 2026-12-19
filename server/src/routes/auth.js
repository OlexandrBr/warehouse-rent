import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();

function makeToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Ім'я, email і пароль обов'язкові" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Пароль має бути мінімум 6 символів' });
  }

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(400).json({ error: 'Такий email вже зареєстрований' });

  const hash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)')
    .run(name, email, phone || null, hash);

  const user = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ token: makeToken(user), user });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!user || !bcrypt.compareSync(password || '', user.password_hash)) {
    return res.status(400).json({ error: 'Невірний email або пароль' });
  }
  if (user.is_blocked) return res.status(403).json({ error: 'Акаунт заблоковано' });

  const { password_hash, ...safeUser } = user;
  res.json({ token: makeToken(user), user: safeUser });
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  res.json(req.user);
});

// PUT /api/auth/me
router.put('/me', auth, (req, res) => {
  const { name, phone } = req.body;
  db.prepare('UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?')
    .run(name || null, phone || null, req.user.id);
  const user = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

// PUT /api/auth/password — зміна пароля
router.put('/password', auth, (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: 'Введіть старий і новий пароль' });
  }

  // middleware не віддає хеш, тому беремо його з бази
  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(String(oldPassword), user.password_hash)) {
    return res.status(400).json({ error: 'Старий пароль невірний' });
  }
  if (String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Пароль має бути мінімум 6 символів' });
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(bcrypt.hashSync(String(newPassword), 10), req.user.id);
  res.json({ ok: true });
});

export default router;
