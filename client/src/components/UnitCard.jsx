// Картка приміщення у вигляді складської етикетки на палеті:
// великий номер, поля як у накладній, штрихкод і печатка «Вільне» / «Зайняте».

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './ui.jsx';
import RequestForm from './RequestForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { unitTypes } from '../api.js';
import FavoriteButton from './FavoriteButton.jsx';
import CompareCheckbox from './CompareCheckbox.jsx';

// Якщо фото немає — беремо рендер з 3D-моделі за типом
const TYPE_IMG = {
  box: '/img/boxes.jpg',
  warehouse: '/img/warehouse.jpg',
  office: '/img/office.jpg'
};

// Номер для етикетки: «05» з «box_05», інакше id
function labelNumber(unit) {
  const key = unit.model_key || '';
  if (key.startsWith('box_')) return key.slice(4);
  return String(unit.id).padStart(2, '0');
}

// Штрихкод: ширина смужок залежить від коду, тому в кожного приміщення свій
function Barcode({ code }) {
  let h = 7;
  const bars = [];

  for (let i = 0; i < 34; i++) {
    h = (h * 31 + code.charCodeAt(i % code.length) + i) % 997;
    bars.push(1 + (h % 3));
  }

  return (
    <div className="flex items-stretch h-9 gap-[2px]" aria-hidden="true">
      {bars.map((w, i) => (
        <span
          key={i}
          className={i % 2 ? 'bg-transparent' : 'bg-graphite dark:bg-slate-100'}
          style={{ width: w }}
        />
      ))}
    </div>
  );
}

export default function UnitCard({ unit }) {
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const free = unit.status === 'free';
  const code = 'SO-' + String(unit.id).padStart(4, '0');

  return (
    <article className="flex flex-col bg-white dark:bg-graphite-2 border-2 border-graphite dark:border-slate-500 rounded-sm shadow-[4px_4px_0_rgba(36,39,44,0.15)]">
      <img
        src={unit.photo || TYPE_IMG[unit.type]}
        alt={unit.title}
        loading="lazy"
        className="w-full h-36 object-cover border-b-2 border-graphite dark:border-slate-500"
      />

      {/* Шапка етикетки: тип і великий номер */}
      <div className="flex items-stretch border-b-2 border-graphite dark:border-slate-500">
        <div className="flex-1 px-3 py-2">
          <span className="block text-xs text-steel">{unitTypes[unit.type]}</span>
          <h3 className="font-semibold leading-tight">{unit.title}</h3>
        </div>
        <div className="px-3 flex items-center bg-graphite text-white font-display text-3xl font-bold">
          {labelNumber(unit)}
        </div>
      </div>

      {/* Поля як у накладній */}
      <dl className="grid grid-cols-2 text-sm border-b border-dashed border-graphite/40 dark:border-slate-500">
        <div className="px-3 py-2 border-r border-dashed border-graphite/40 dark:border-slate-500">
          <dt className="text-xs text-steel">Площа</dt>
          <dd className="font-semibold">{unit.area_m2} м²</dd>
        </div>
        <div className="px-3 py-2">
          <dt className="text-xs text-steel">Ціна на місяць</dt>
          <dd className="font-semibold">{Number(unit.price_month).toLocaleString('uk-UA')} грн</dd>
        </div>
      </dl>

      <div className="px-3 py-3 flex items-end justify-between gap-3">
        <div>
          <Barcode code={code} />
          <span className="block text-[11px] tracking-[0.2em] text-steel mt-1">{code}</span>
        </div>
        {/* Печатка */}
        <span
          className={'-rotate-6 px-2 py-0.5 border-2 rounded font-display text-sm font-bold ' +
            (free ? 'border-free text-free' : 'border-red-600 text-red-600')}
        >
          {free ? 'Вільне' : 'Зайняте'}
        </span>
      </div>

      {/* Обране і порівняння (Коля) */}
      <div className="mt-auto px-3 pb-2 flex items-center gap-4 min-h-10">
        <FavoriteButton unitId={unit.id} />
        <CompareCheckbox unitId={unit.id} />
      </div>

      <div className="px-3 pb-3 flex items-center gap-2">
        <Link
          to={`/units/${unit.id}`}
          className="flex-1 text-center text-sm font-semibold border border-brand-dark text-brand-dark rounded-lg py-2 hover:bg-brand-dark/5 dark:text-brand dark:border-brand"
        >
          Детальніше
        </Link>

        {free && user?.role !== 'admin' && (
          <Button className="flex-1" onClick={() => setShowForm(true)}>
            Орендувати
          </Button>
        )}
      </div>

      {showForm && <RequestForm unit={unit} onClose={() => setShowForm(false)} />}
    </article>
  );
}
