// ЗРАЗКОВА СТОРІНКА.
// Інші сторінки робимо так само: useState для даних, useEffect для запиту,
// api() для звернення до сервера, компоненти з components/ui.jsx для вигляду.

import { useEffect, useState } from 'react';
import { api } from '../api.js';
import UnitCard from '../components/UnitCard.jsx';
import { Input, Select, Button, PageTitle, ErrorText } from '../components/ui.jsx';

const emptyFilters = { type: '', status: '', minArea: '', maxArea: '', maxPrice: '' };

export default function Catalog() {
  const [units, setUnits] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load(f = filters) {
    setLoading(true);
    // прибираємо порожні фільтри і робимо рядок ?type=box&maxPrice=2000
    const query = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== '')).toString();
    api('/units' + (query ? '?' + query : ''))
      .then(setUnits)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  function change(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  function reset() {
    setFilters(emptyFilters);
    load(emptyFilters);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <PageTitle>Каталог приміщень</PageTitle>

      <form
        onSubmit={e => { e.preventDefault(); load(); }}
        className="bg-white rounded-xl border border-slate-200 p-4 mb-6 grid grid-cols-2 md:grid-cols-6 gap-3 items-end"
      >
        <Select label="Тип" name="type" value={filters.type} onChange={change}>
          <option value="">Усі</option>
          <option value="box">Бокс</option>
          <option value="warehouse">Склад</option>
          <option value="office">Офіс</option>
        </Select>
        <Select label="Статус" name="status" value={filters.status} onChange={change}>
          <option value="">Усі</option>
          <option value="free">Вільні</option>
          <option value="busy">Зайняті</option>
        </Select>
        <Input label="Площа від, м²" name="minArea" type="number" value={filters.minArea} onChange={change} />
        <Input label="Площа до, м²" name="maxArea" type="number" value={filters.maxArea} onChange={change} />
        <Input label="Ціна до, грн" name="maxPrice" type="number" value={filters.maxPrice} onChange={change} />
        <div className="flex gap-2">
          <Button type="submit">Знайти</Button>
          <Button type="button" variant="outline" onClick={reset}>×</Button>
        </div>
      </form>

      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p>Завантаження...</p>
      ) : units.length === 0 ? (
        <p className="text-slate-500">Нічого не знайдено</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {units.map(u => <UnitCard key={u.id} unit={u} />)}
        </div>
      )}
    </div>
  );
}
