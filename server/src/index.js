import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import unitRoutes from './routes/units.js';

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

// TODO: /api/requests, /api/contracts, /api/invoices, /api/users, /api/stats

app.use((req, res) => res.status(404).json({ error: 'Не знайдено' }));

app.listen(PORT, () => {
  console.log(`Сервер запущено: http://localhost:${PORT}`);
});
