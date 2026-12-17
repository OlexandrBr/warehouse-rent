
import { useEffect, useState } from 'react';
import { api, unitTypes } from '../api.js';
import { PageTitle } from '../components/ui.jsx';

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
    <div className="min-h-screen bg-slate-50 dark:bg-graphite-1">
      <div className="max-w-7xl mx-auto px-4 py-8">

        <div className="flex justify-between items-center flex-wrap gap-4 mb-8">
          <div>
            <PageTitle>Порівняння приміщень</PageTitle>
            <p className="text-slate-500 mt-2">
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
            <div className="text-5xl mb-4">🏢</div>
            <h2 className="text-xl font-bold mb-2">
              Немає приміщень для порівняння
            </h2>
            <p className="text-slate-500">
              Виберіть приміщення в каталозі.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-graphite-2 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden">

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] border-collapse">

                <thead>
                  <tr className="bg-slate-50 dark:bg-graphite-3">
                    <th className="p-5 text-left w-48 text-slate-500 font-semibold">
                      Характеристики
                    </th>

                    {units.map(unit => (
                      <th key={unit.id} className="p-5 text-center border-l dark:border-white/10">
                        <div className="text-3xl mb-2">
                          {unit.type === 'warehouse' ? '🏭' :
                           unit.type === 'office' ? '🏢' : '📦'}
                        </div>

                        <div className="font-bold text-slate-800 dark:text-white">
                          {unit.title}
                        </div>

                        <div className="text-xs text-slate-500 mt-1">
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
                        {unit.photo ? (
                          <img
                            src={unit.photo}
                            alt={unit.title}
                            className="w-full h-28 object-cover rounded-lg"
                          />
                        ) : (
                          <div className="h-28 rounded-lg bg-slate-100 dark:bg-graphite-3 flex items-center justify-center text-4xl">
                            {unit.type === 'warehouse' ? '🏭' :
                             unit.type === 'office' ? '🏢' : '📦'}
                          </div>
                        )}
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
                          className="p-5 text-center border-l dark:border-white/10 text-slate-800 dark:text-white font-medium"
                        >
                          {row.value(unit)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

            <div className="p-4 border-t dark:border-white/10 text-sm text-slate-500 text-center">
              Вибрано приміщень: {units.length} із 3
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
