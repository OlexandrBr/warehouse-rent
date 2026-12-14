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

export default router;
