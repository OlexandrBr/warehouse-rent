
import { useEffect, useState } from 'react';
import { api, unitTypes } from '../api.js';
import { PageTitle } from '../components/ui.jsx';

// Якщо фото немає — рендер з 3D-моделі за типом (як у картках каталогу)
const TYPE_IMG = { box: '/img/boxes.jpg', warehouse: '/img/warehouse.jpg', office: '/img/office.jpg' };

export default function Compare() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids = JSON.parse(localStorage.getItem('compareUnits') || '[]');

    api('/units')
      .then(data => {
        setUnits(data.filter(unit => ids.includes(unit.id)));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  function removeUnit(id) {
    const ids = JSON.parse(localStorage.getItem('compareUnits') || '[]');
    localStorage.setItem(
      'compareUnits',
      JSON.stringify(ids.filter(item => item !== id))
    );
    setUnits(units.filter(unit => unit.id !== id));
  }

  function clearCompare() {
    localStorage.removeItem('compareUnits');
    setUnits([]);
  }

  const rows = [
    {
      name: 'Тип приміщення',
      value: unit => unitTypes[unit.type] || unit.type
    },
    {
      name: 'Площа',
      value: unit => `${unit.area_m2} м²`
    },
    {
      name: 'Ціна за місяць',
      value: unit => `${Number(unit.price_month).toLocaleString('uk-UA')} грн`
    },
    {
      name: 'Статус',
      value: unit => unit.status === 'free' ? 'Вільне' : 'Зайняте'
    }
  ];

  return (
    <div>
      <div className="max-w-7xl mx-auto px-4 py-8">

        <div className="flex justify-between items-center flex-wrap gap-4 mb-8">
          <div>
            <PageTitle>Порівняння приміщень</PageTitle>
            <p className="text-steel mt-2">
              Порівняйте характеристики обраних об'єктів
            </p>
          </div>

          {units.length > 0 && (
            <button
              onClick={clearCompare}
              className="px-4 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition"
            >
              Очистити порівняння
            </button>
          )}
        </div>

        {loading ? (
          <p>Завантаження...</p>
        ) : units.length === 0 ? (
          <div className="bg-white dark:bg-graphite-2 rounded-2xl p-12 text-center border dark:border-white/10">
                        <h2 className="text-xl font-bold mb-2">
              Немає приміщень для порівняння
            </h2>
            <p className="text-steel">
              Виберіть приміщення в каталозі.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-graphite-2 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden">

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] border-collapse">

                <thead>
                  <tr className="bg-slate-50 dark:bg-white/5">
                    <th className="p-5 text-left w-48 text-steel font-semibold">
                      Характеристики
                    </th>

                    {units.map(unit => (
                      <th key={unit.id} className="p-5 text-center border-l dark:border-white/10">

                        <div className="font-bold text-graphite dark:text-white">
                          {unit.title}
                        </div>

                        <div className="text-xs text-steel mt-1">
                          {unitTypes[unit.type] || unit.type}
                        </div>

                        <button
                          onClick={() => removeUnit(unit.id)}
                          className="mt-3 text-xs text-red-500 hover:text-red-700"
                        >
                          Видалити ×
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  <tr className="border-t dark:border-white/10">
                    <td className="p-5 font-semibold text-slate-600 dark:text-slate-300">
                      Фото
                    </td>

                    {units.map(unit => (
                      <td key={unit.id} className="p-4 border-l dark:border-white/10 text-center">
                        <img src={unit.photo || TYPE_IMG[unit.type]} alt={unit.title} className="w-full h-28 object-cover rounded-lg" />
                      </td>
                    ))}
                  </tr>

                  {rows.map((row, index) => (
                    <tr
                      key={row.name}
                      className={`border-t dark:border-white/10 ${
                        index % 2 === 0 ? 'bg-slate-50/70 dark:bg-white/[0.02]' : ''
                      }`}
                    >
                      <td className="p-5 font-semibold text-slate-600 dark:text-slate-300">
                        {row.name}
                      </td>

                      {units.map(unit => (
                        <td
                          key={unit.id}
                          className="p-5 text-center border-l dark:border-white/10 text-graphite dark:text-white font-medium"
                        >
                          {row.value(unit)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

            <div className="p-4 border-t dark:border-white/10 text-sm text-steel text-center">
              Вибрано приміщень: {units.length} із 3
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
