import { Router } from 'express';
import db from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

// додає до дати N місяців, повертає рядок YYYY-MM-DD
function addMonths(dateStr, n) {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
}

// POST /api/requests — орендар подає заявку
router.post('/', auth, (req, res) => {
  const { unit_id, start_date, months, comment } = req.body;
  if (!unit_id || !start_date || !months) {
    return res.status(400).json({ error: 'Вкажіть приміщення, дату початку і кількість місяців' });
  }
  if (months < 1 || months > 36) {
    return res.status(400).json({ error: 'Термін оренди від 1 до 36 місяців' });
  }

  const unit = db.prepare('SELECT * FROM units WHERE id = ?').get(unit_id);
  if (!unit) return res.status(404).json({ error: 'Приміщення не знайдено' });
  if (unit.status !== 'free') return res.status(400).json({ error: 'Приміщення вже зайняте' });

  const already = db
    .prepare("SELECT id FROM requests WHERE user_id = ? AND unit_id = ? AND status = 'new'")
    .get(req.user.id, unit_id);
  if (already) return res.status(400).json({ error: 'Ви вже подали заявку на це приміщення' });

  const result = db
    .prepare('INSERT INTO requests (user_id, unit_id, start_date, months, comment) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, unit_id, start_date, Number(months), comment || '');

  res.status(201).json(db.prepare('SELECT * FROM requests WHERE id = ?').get(result.lastInsertRowid));
});

// GET /api/requests/my — мої заявки
router.get('/my', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT r.*, u.title AS unit_title, u.type AS unit_type, u.price_month
    FROM requests r
    JOIN units u ON u.id = r.unit_id
    WHERE r.user_id = ?
    ORDER BY r.id DESC
  `).all(req.user.id);
  res.json(rows);
});

// GET /api/requests?status=new — всі заявки (адмін)
router.get('/', auth, adminOnly, (req, res) => {
  let sql = `
    SELECT r.*, u.title AS unit_title, u.price_month, us.name AS user_name, us.email AS user_email, us.phone AS user_phone
    FROM requests r
    JOIN units u ON u.id = r.unit_id
    JOIN users us ON us.id = r.user_id
  `;
  const params = [];
  if (req.query.status) {
    sql += ' WHERE r.status = ?';
    params.push(req.query.status);
  }
  sql += ' ORDER BY r.id DESC';
  res.json(db.prepare(sql).all(...params));
});

// PUT /api/requests/:id/approve — схвалити (адмін)
// створюється договір, рахунки на кожен місяць, приміщення стає зайнятим
router.put('/:id/approve', auth, adminOnly, (req, res) => {
  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!request) return res.status(404).json({ error: 'Заявку не знайдено' });
  if (request.status !== 'new') return res.status(400).json({ error: 'Заявку вже розглянуто' });

  const unit = db.prepare('SELECT * FROM units WHERE id = ?').get(request.unit_id);
  if (unit.status !== 'free') return res.status(400).json({ error: 'Приміщення вже зайняте' });

  const approve = db.transaction(() => {
    db.prepare("UPDATE requests SET status = 'approved' WHERE id = ?").run(request.id);

    const endDate = addMonths(request.start_date, request.months);
    const contract = db.prepare(`
      INSERT INTO contracts (request_id, user_id, unit_id, start_date, end_date, price_month)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(request.id, request.user_id, request.unit_id, request.start_date, endDate, unit.price_month);

    const addInvoice = db.prepare('INSERT INTO invoices (contract_id, month, amount) VALUES (?, ?, ?)');
    for (let i = 0; i < request.months; i++) {
      addInvoice.run(contract.lastInsertRowid, addMonths(request.start_date, i).slice(0, 7), unit.price_month);
    }

    db.prepare("UPDATE units SET status = 'busy' WHERE id = ?").run(unit.id);

    // інші нові заявки на це приміщення відхиляємо
    db.prepare("UPDATE requests SET status = 'rejected' WHERE unit_id = ? AND status = 'new'").run(unit.id);

    return contract.lastInsertRowid;
  });

  const contractId = approve();
  res.json(db.prepare('SELECT * FROM contracts WHERE id = ?').get(contractId));
});

// PUT /api/requests/:id/reject — відхилити (адмін)
router.put('/:id/reject', auth, adminOnly, (req, res) => {
  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!request) return res.status(404).json({ error: 'Заявку не знайдено' });
  if (request.status !== 'new') return res.status(400).json({ error: 'Заявку вже розглянуто' });

  db.prepare("UPDATE requests SET status = 'rejected' WHERE id = ?").run(request.id);
  res.json({ ok: true });
});






// PUT /api/requests/:id/cancel — орендар скасовує свою нову заявку
router.put('/:id/cancel', auth, (req, res) => {
  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!request) return res.status(404).json({ error: 'Заявку не знайдено' });
  if (request.user_id !== req.user.id) return res.status(403).json({ error: 'Це не ваша заявка' });
  if (request.status !== 'new') {
    return res.status(400).json({ error: 'Можна скасувати тільки нову заявку' });
  }

  db.prepare("UPDATE requests SET status = 'cancelled' WHERE id = ?").run(request.id);
  res.json(db.prepare('SELECT * FROM requests WHERE id = ?').get(request.id));
});






export default router;
