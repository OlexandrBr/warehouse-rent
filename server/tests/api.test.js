import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

// Піднімаємо сервер на окремому порту, щоб не конфліктувати з npm run dev
process.env.PORT = '5055';
const BASE = 'http://localhost:5055';

const email = `test${Date.now()}@test.ua`;
let tokenA;      // щойно зареєстрований користувач
let tokenUser;   // user@sklad.ua
let requestId;

before(async () => {
  await import('../src/index.js');
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch(BASE + '/api/health');
      if (res.ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('Сервер не запустився');
});

test('реєстрація → 201', async () => {
  const res = await request(BASE)
    .post('/api/auth/register')
    .send({ name: 'Тест', email, password: '123456' });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  tokenA = res.body.token;
});

test('невірний пароль → помилка', async () => {
  const res = await request(BASE)
    .post('/api/auth/login')
    .send({ email, password: 'wrong-password' });
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('вхід user@sklad.ua → є token', async () => {
  const res = await request(BASE)
    .post('/api/auth/login')
    .send({ email: 'user@sklad.ua', password: 'user123' });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
  tokenUser = res.body.token;
});

test('створити заявку → 201', async () => {
  const units = await request(BASE).get('/api/units');
  const free = units.body.find(u => u.status === 'free');
  assert.ok(free, 'Немає вільних приміщень для тесту (запустіть npm run seed)');

  const res = await request(BASE)
    .post('/api/requests')
    .set('Authorization', 'Bearer ' + tokenA)
    .send({ unit_id: free.id, start_date: '2027-01-01', months: 3 });
  assert.equal(res.status, 201);
  requestId = res.body.id;
});

test('скасувати чужу заявку → 403', async () => {
  const res = await request(BASE)
    .put(`/api/requests/${requestId}/cancel`)
    .set('Authorization', 'Bearer ' + tokenUser);
  assert.equal(res.status, 403);
});

test('скасувати свою нову заявку → ок', async () => {
  const res = await request(BASE)
    .put(`/api/requests/${requestId}/cancel`)
    .set('Authorization', 'Bearer ' + tokenA);
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'cancelled');
});

after(() => setTimeout(() => process.exit(0), 50));