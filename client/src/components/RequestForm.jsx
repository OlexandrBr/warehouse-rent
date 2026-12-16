// Форма заявки на оренду. Відкривається у вікні поверх сторінки.
// Використання: <RequestForm unit={unit} onClose={() => setOpen(false)} />
// Ілля, на сторінці приміщення (US-18) підключи цей самий компонент.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Card, Input, Button, ErrorText } from './ui.jsx';

export default function RequestForm({ unit, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({ start_date: today, months: 1, comment: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/requests', {
        method: 'POST',
        body: { unit_id: unit.id, ...form, months: Number(form.months) }
      });
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="w-full max-w-md" onClick={e => e.stopPropagation()}>
        <Card className="p-6">
          <h2 className="font-display text-xl font-bold mb-1">Заявка на оренду</h2>
          <p className="text-steel mb-4">{unit.title}, {unit.area_m2} м², {Number(unit.price_month).toLocaleString('uk-UA')} грн/міс</p>

          {!user ? (
            <>
              <p className="mb-4">Щоб подати заявку, потрібно увійти в акаунт.</p>
              <Button onClick={() => navigate('/login')}>Увійти</Button>
            </>
          ) : done ? (
            <>
              <p className="text-green-700 dark:text-green-400 mb-4">Заявку надіслано! Адміністратор розгляне її найближчим часом.</p>
              <Button onClick={onClose}>Добре</Button>
            </>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Input label="Дата початку" name="start_date" type="date" min={today} value={form.start_date} onChange={change} required />
              <Input label="Кількість місяців" name="months" type="number" min="1" max="36" value={form.months} onChange={change} required />
              <Input label="Коментар (необов'язково)" name="comment" value={form.comment} onChange={change} />

              <p className="font-semibold">
                Разом: {(unit.price_month * Number(form.months || 0)).toLocaleString('uk-UA')} грн
              </p>

              <ErrorText>{error}</ErrorText>
              <div className="flex gap-2">
                <Button type="submit">Надіслати</Button>
                <Button type="button" variant="outline" onClick={onClose}>Скасувати</Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
