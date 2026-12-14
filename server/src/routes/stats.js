import { Router } from 'express';
import db from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

// GET /api/stats — статистика для адміна
router.get('/', auth, adminOnly, (req, res) => {
  const one = sql => db.prepare(sql).get().n;

  const unitsTotal = one('SELECT COUNT(*) AS n FROM units');
  const unitsBusy = one("SELECT COUNT(*) AS n FROM units WHERE status = 'busy'");

  res.json({
    unitsTotal,
    unitsBusy,
    unitsFree: unitsTotal - unitsBusy,
    occupancy: unitsTotal ? Math.round((unitsBusy / unitsTotal) * 100) : 0,
    tenants: one("SELECT COUNT(*) AS n FROM users WHERE role = 'tenant'"),
    newRequests: one("SELECT COUNT(*) AS n FROM requests WHERE status = 'new'"),
    activeContracts: one("SELECT COUNT(*) AS n FROM contracts WHERE status = 'active'"),
    paidTotal: one('SELECT COALESCE(SUM(amount), 0) AS n FROM invoices WHERE is_paid = 1'),
    unpaidTotal: one('SELECT COALESCE(SUM(amount), 0) AS n FROM invoices WHERE is_paid = 0'),
    byType: db.prepare(`
      SELECT type, COUNT(*) AS total, SUM(status = 'busy') AS busy
      FROM units GROUP BY type
    `).all()
  });
});

export default router;
