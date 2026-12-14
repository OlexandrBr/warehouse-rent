import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import unitRoutes from './routes/units.js';
import requestRoutes from './routes/requests.js';
import contractRoutes from './routes/contracts.js';
import invoiceRoutes from './routes/invoices.js';

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'dev_secret';
  console.log('JWT_SECRET не задано в .env, використовую dev_secret');
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/units', unitRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/invoices', invoiceRoutes);

// TODO: /api/users, /api/stats

app.use((req, res) => res.status(404).json({ error: 'Не знайдено' }));

app.listen(PORT, () => {
  console.log(`Сервер запущено: http://localhost:${PORT}`);
});
