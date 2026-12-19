// Сторінка одного приміщення: /units/:id (US-18)
// Дані: GET /api/units/:id і GET /api/units/:id/similar

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, unitTypes } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Button, Card } from '../components/ui.jsx';
import RequestForm from '../components/RequestForm.jsx';
import UnitCard from '../components/UnitCard.jsx';

// Якщо фото немає — беремо рендер з 3D-моделі за типом (як у UnitCard)
const TYPE_IMG = {
  box: '/img/boxes.jpg',
  warehouse: '/img/warehouse.jpg',
  office: '/img/office.jpg'
};

export default function UnitPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [unit, setUnit] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Перезавантажуємо, коли змінюється id: перехід зі «Схожих» залишає ту саму сторінку
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setUnit(null);
    setSimilar([]);
    setShowForm(false);

    api(`/units/${id}`)
      .then(data => {
        if (cancelled) return;
        setUnit(data);
        // схожі — додатковий блок, помилка тут не повинна ламати сторінку
        api(`/units/${id}/similar`)
          .then(list => { if (!cancelled) setSimilar(list); })
          .catch(() => {});
      })
      .catch(() => { if (!cancelled) setNotFound(true); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return <p className="max-w-6xl mx-auto px-4 py-8">Завантаження...</p>;
  }

  if (notFound || !unit) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold">Приміщення не знайдено</h1>
        <p className="text-steel mt-3">Можливо, його видалили або в адресі помилка.</p>
        <div className="mt-6">
          <Link to="/catalog"><Button>До каталогу</Button></Link>
        </div>
      </div>
    );
  }

  const free = unit.status === 'free';

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Link to="/catalog" className="text-sm text-steel hover:text-brand-dark">← До каталогу</Link>

      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <img
          src={unit.photo || TYPE_IMG[unit.type]}
          alt={unit.title}
          className="w-full aspect-[8/5] object-cover rounded-lg bg-slate-200 border border-slate-300/70 dark:border-white/10"
        />

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge>{unitTypes[unit.type] || unit.type}</Badge>
            <Badge color={free ? 'green' : 'red'}>{free ? 'Вільне' : 'Зайняте'}</Badge>
          </div>

          <h1 className="font-display text-2xl md:text-3xl font-bold">{unit.title}</h1>

          <Card className="mt-5 grid grid-cols-2">
            <div className="p-4 border-r border-slate-300/70 dark:border-white/10">
              <span className="block text-xs text-steel">Площа</span>
              <span className="text-xl font-semibold">{unit.area_m2} м²</span>
            </div>
            <div className="p-4">
              <span className="block text-xs text-steel">Ціна на місяць</span>
              <span className="text-xl font-semibold">
                {Number(unit.price_month).toLocaleString('uk-UA')} грн
              </span>
            </div>
          </Card>

          {unit.description && (
            <p className="mt-5 leading-relaxed whitespace-pre-line">{unit.description}</p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {free && user?.role !== 'admin' && (
              <Button className="px-6 py-3" onClick={() => setShowForm(true)}>Орендувати</Button>
            )}
            <Button variant="outline" className="px-6 py-3" onClick={() => navigate('/')}>
              Подивитися в 3D
            </Button>
          </div>

          {!free && (
            <p className="mt-4 text-sm text-steel">
              Зараз приміщення зайняте, але в каталозі є схожі вільні варіанти.
            </p>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-xl md:text-2xl font-bold mb-5">Схожі приміщення</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {similar.map(u => <UnitCard key={u.id} unit={u} />)}
          </div>
        </section>
      )}

      {showForm && <RequestForm unit={unit} onClose={() => setShowForm(false)} />}
    </div>
  );
}
