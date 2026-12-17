
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import UnitCard from '../components/UnitCard.jsx';
import { Input, Select, Button, PageTitle, ErrorText } from '../components/ui.jsx';

const emptyFilters = {
  type: '',
  status: '',
  minArea: '',
  maxArea: '',
  maxPrice: '',
  q: '',
  sort: ''
};

export default function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [units, setUnits] = useState([]);
  const [filters, setFilters] = useState(() => ({
    ...emptyFilters,
    type: searchParams.get('type') || ''
  }));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [compareCount, setCompareCount] = useState(() => {
    return JSON.parse(localStorage.getItem('compareUnits') || '[]').length;
  });

  useEffect(() => {
    load();

    function updateCompareCount() {
      const ids = JSON.parse(localStorage.getItem('compareUnits') || '[]');
      setCompareCount(ids.length);
    }

    window.addEventListener('compareUnitsChanged', updateCompareCount);

    return () => {
      window.removeEventListener('compareUnitsChanged', updateCompareCount);
    };
  }, []);

  function load(f = filters) {
    setLoading(true);
    setError('');

    const query = new URLSearchParams(
      Object.entries(f).filter(([, v]) => v !== '')
    ).toString();

    api('/units' + (query ? '?' + query : ''))
      .then(setUnits)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  function change(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  function reset() {
    setFilters(emptyFilters);
    setSearchParams({});
    load(emptyFilters);
  }

  function submit(e) {
    e.preventDefault();

    if (filters.type) {
      setSearchParams({ type: filters.type });
    } else {
      setSearchParams({});
    }

    load();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <PageTitle>Каталог приміщень</PageTitle>

      <form
        onSubmit={submit}
        className="bg-white dark:bg-graphite-2 rounded-xl border border-slate-200 dark:border-white/10 p-4 mb-6 grid grid-cols-2 md:grid-cols-4 gap-3 items-end"
      >
        <Input
          label="Пошук за назвою"
          name="q"
          value={filters.q}
          onChange={change}
          placeholder="Наприклад, Бокс 01"
        />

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

        <Select label="Сортування" name="sort" value={filters.sort} onChange={change}>
          <option value="">За замовчуванням</option>
          <option value="price_asc">Ціна: від дешевих</option>
          <option value="price_desc">Ціна: від дорогих</option>
          <option value="area_asc">Площа: від меншої</option>
          <option value="area_desc">Площа: від більшої</option>
        </Select>

        <Input label="Площа від, м²" name="minArea" type="number" value={filters.minArea} onChange={change} />
        <Input label="Площа до, м²" name="maxArea" type="number" value={filters.maxArea} onChange={change} />
        <Input label="Ціна до, грн" name="maxPrice" type="number" value={filters.maxPrice} onChange={change} />

        <div className="col-span-2 md:col-span-1 flex gap-2">
          <Button type="submit">Знайти</Button>
          <Button type="button" variant="outline" onClick={reset}>Скинути</Button>
        </div>
      </form>

      <ErrorText>{error}</ErrorText>

      {compareCount > 0 && (
        <div className="mb-5 flex justify-end">
          <Button onClick={() => navigate('/compare')}>
            Порівняти ({compareCount})
          </Button>
        </div>
      )}

      {loading ? (
        <p>Завантаження...</p>
      ) : units.length === 0 ? (
        <div className="text-slate-500">
          <p>Нічого не знайдено</p>
          <button onClick={reset} className="text-brand-dark underline mt-2">
            Скинути фільтри
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {units.map(u => <UnitCard key={u.id} unit={u} />)}
        </div>
      )}
    </div>
  );
}
