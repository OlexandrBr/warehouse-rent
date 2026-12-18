import { Router } from 'express';
import db from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();

// GET /api/contracts/my — мої договори
router.get('/my', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT c.*, u.title AS unit_title, u.type AS unit_type, u.area_m2
    FROM contracts c
    JOIN units u ON u.id = c.unit_id
    WHERE c.user_id = ?
    ORDER BY c.id DESC
  `).all(req.user.id);
  res.json(rows);
});






// GET /api/contracts/:id/pass — дані для перепустки з QR
router.get('/:id/pass', auth, (req, res) => {
  const row = db.prepare(`
    SELECT c.id, c.user_id, c.end_date, u.title AS unit_title, us.name AS user_name
    FROM contracts c
    JOIN units u ON u.id = c.unit_id
    JOIN users us ON us.id = c.user_id
    WHERE c.id = ?
  `).get(req.params.id);

  if (!row) return res.status(404).json({ error: 'Договір не знайдено' });
  if (row.user_id !== req.user.id) return res.status(403).json({ error: 'Це не ваш договір' });

  res.json({
    contract_id: row.id,
    user_name: row.user_name,
    unit_title: row.unit_title,
    end_date: row.end_date,
    code: 'SO-' + row.id + '-' + row.user_id
  });
});






export default router;
