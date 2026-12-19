import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import db from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// GET /api/units?type=box&status=free&minArea=5&maxArea=50&maxPrice=3000

router.get('/', (req, res) => {
  const { type, status, minArea, maxArea, maxPrice, q, sort } = req.query;

  let sql = 'SELECT * FROM units WHERE 1=1';
  const params = [];
  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (minArea) {
    sql += ' AND area_m2 >= ?';
    params.push(Number(minArea));
  }
  if (maxArea) {
    sql += ' AND area_m2 <= ?';
    params.push(Number(maxArea));
  }
  if (maxPrice) {
    sql += ' AND price_month <= ?';
    params.push(Number(maxPrice));
  }
  if (q) {
  const search = q.toLowerCase();

  sql += ' AND id IN (SELECT id FROM units WHERE 1=1)';
  const allUnits = db.prepare('SELECT id, title FROM units').all();

  const foundIds = allUnits
    .filter(unit => unit.title.toLowerCase().includes(search))
    .map(unit => unit.id);

  if (foundIds.length === 0) {
    sql += ' AND id = -1';
  } else {
    sql += ` AND id IN (${foundIds.map(() => '?').join(',')})`;
    params.push(...foundIds);
  }
}
  const sortOptions = {
    price_asc: 'price_month ASC',
    price_desc: 'price_month DESC',
    area_asc: 'area_m2 ASC',
    area_desc: 'area_m2 DESC'
  };
  sql += ` ORDER BY ${sortOptions[sort] || 'id DESC'}`;
  res.json(db.prepare(sql).all(...params));
});

// GET /api/units/:id/similar — до 3 вільних приміщень того ж типу, крім поточного.
// Цей маршрут стоїть ВИЩЕ, ніж GET /:id (інакше Express віддасть його під /:id)
router.get('/:id/similar', (req, res) => {
  const unit = db.prepare('SELECT id, type FROM units WHERE id = ?').get(req.params.id);
  if (!unit) return res.status(404).json({ error: 'Приміщення не знайдено' });

  const similar = db
    .prepare("SELECT * FROM units WHERE type = ? AND status = 'free' AND id != ? LIMIT 3")
    .all(unit.type, unit.id);
  res.json(similar);
});

// GET /api/units/:id
router.get('/:id', (req, res) => {
  const unit = db.prepare('SELECT * FROM units WHERE id = ?').get(req.params.id);
  if (!unit) return res.status(404).json({ error: 'Приміщення не знайдено' });
  res.json(unit);
});

// POST /api/units (admin)
router.post('/', auth, adminOnly, upload.single('photo'), (req, res) => {
  const { title, type, area_m2, price_month, description, model_key } = req.body;
  if (!title || !type || !area_m2 || !price_month) {
    return res.status(400).json({ error: 'Заповніть назву, тип, площу і ціну' });
  }
  const photo = req.file ? '/uploads/' + req.file.filename : null;
  const result = db
    .prepare('INSERT INTO units (title, type, area_m2, price_month, description, photo, model_key) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(title, type, Number(area_m2), Number(price_month), description || '', photo, model_key || null);
  res.status(201).json(db.prepare('SELECT * FROM units WHERE id = ?').get(result.lastInsertRowid));
});

// PUT /api/units/:id (admin)
router.put('/:id', auth, adminOnly, upload.single('photo'), (req, res) => {
  const unit = db.prepare('SELECT * FROM units WHERE id = ?').get(req.params.id);
  if (!unit) return res.status(404).json({ error: 'Приміщення не знайдено' });

  const b = req.body;
  const photo = req.file ? '/uploads/' + req.file.filename : unit.photo;
  db.prepare(`UPDATE units SET title = ?, type = ?, area_m2 = ?, price_month = ?, description = ?, photo = ?, status = ?, model_key = ? WHERE id = ?`)
    .run(
      b.title ?? unit.title,
      b.type ?? unit.type,
      b.area_m2 !== undefined ? Number(b.area_m2) : unit.area_m2,
      b.price_month !== undefined ? Number(b.price_month) : unit.price_month,
      b.description ?? unit.description,
      photo,
      b.status ?? unit.status,
      b.model_key ?? unit.model_key,
      unit.id
    );
  res.json(db.prepare('SELECT * FROM units WHERE id = ?').get(unit.id));
});

// DELETE /api/units/:id (admin)
router.delete('/:id', auth, adminOnly, (req, res) => {
  try {
    const result = db.prepare('DELETE FROM units WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Приміщення не знайдено' });
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Не можна видалити: є заявки або договори на це приміщення' });
  }
});

export default router;
