
import { Router } from 'express';
import db from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();

// GET /api/favorites
router.get('/', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT f.id AS favorite_id, u.*
    FROM favorites f
    JOIN units u ON u.id = f.unit_id
    WHERE f.user_id = ?
    ORDER BY f.id DESC
  `).all(req.user.id);

  res.json(rows);
});

// POST /api/favorites/:unitId
router.post('/:unitId', auth, (req, res) => {
  const unitId = Number(req.params.unitId);

  if (!Number.isInteger(unitId) || unitId <= 0) {
    return res.status(400).json({ error: 'Невірний ID приміщення' });
  }

  const unit = db.prepare('SELECT id FROM units WHERE id = ?').get(unitId);

  if (!unit) {
    return res.status(404).json({ error: 'Приміщення не знайдено' });
  }

  db.prepare(`
    INSERT OR IGNORE INTO favorites (user_id, unit_id)
    VALUES (?, ?)
  `).run(req.user.id, unitId);

  res.json({ message: 'Додано до обраного' });
});

// DELETE /api/favorites/:unitId
router.delete('/:unitId', auth, (req, res) => {
  const unitId = Number(req.params.unitId);

  if (!Number.isInteger(unitId) || unitId <= 0) {
    return res.status(400).json({ error: 'Невірний ID приміщення' });
  }

  db.prepare(`
    DELETE FROM favorites
    WHERE user_id = ? AND unit_id = ?
  `).run(req.user.id, unitId);

  res.json({ message: 'Видалено з обраного' });
});

export default router;
