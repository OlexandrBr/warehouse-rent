import { Router } from 'express';
import db from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();

// GET /api/invoices/my — мої рахунки
router.get('/my', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT i.*, u.title AS unit_title
    FROM invoices i
    JOIN contracts c ON c.id = i.contract_id
    JOIN units u ON u.id = c.unit_id
    WHERE c.user_id = ?
    ORDER BY i.month
  `).all(req.user.id);
  res.json(rows);
});

// PUT /api/invoices/:id/pay — оплатити рахунок (імітація оплати)
router.put('/:id/pay', auth, (req, res) => {
  const invoice = db.prepare(`
    SELECT i.*, c.user_id FROM invoices i
    JOIN contracts c ON c.id = i.contract_id
    WHERE i.id = ?
  `).get(req.params.id);

  if (!invoice || invoice.user_id !== req.user.id) {
    return res.status(404).json({ error: 'Рахунок не знайдено' });
  }
  if (invoice.is_paid) return res.status(400).json({ error: 'Рахунок вже оплачено' });

  db.prepare("UPDATE invoices SET is_paid = 1, paid_at = datetime('now') WHERE id = ?").run(invoice.id);
  res.json(db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoice.id));
});

export default router;
