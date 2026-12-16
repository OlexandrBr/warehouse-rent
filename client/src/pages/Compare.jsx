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
      .finally(() => setLoading(false));
  }, []);

  function clearCompare() {
    localStorage.removeItem('compareUnits');
    setUnits([]);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <PageTitle>Порівняння приміщень</PageTitle>

      {loading ? (
        <p>Завантаження...</p>
      ) : units.length === 0 ? (
        <p className="text-slate-500">
          Ви ще не вибрали приміщення для порівняння
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="p-3 border">Характеристика</th>
                  {units.map(unit => (
                    <th key={unit.id} className="p-3 border">
                      {unit.title}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td className="p-3 border">Фото</td>
                  {units.map(unit => (
                    <td key={unit.id} className="p-3 border">
                      {unit.photo ? (
                        <img
                          src={unit.photo}
                          alt={unit.title}
                          className="w-32 h-24 object-cover"
                        />
                      ) : 'Немає фото'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 border">Тип</td>
                  {units.map(unit => (
                    <td key={unit.id} className="p-3 border">
                      {unitTypes[unit.type] || unit.type}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 border">Площа</td>
                  {units.map(unit => (
                    <td key={unit.id} className="p-3 border">
                      {unit.area_m2} м²
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 border">Ціна</td>
                  {units.map(unit => (
                    <td key={unit.id} className="p-3 border">
                      {unit.price_month} грн/міс.
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 border">Статус</td>
                  {units.map(unit => (
                    <td key={unit.id} className="p-3 border">
                      {unit.status === 'free' ? 'Вільне' : 'Зайняте'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <button
            onClick={clearCompare}
            className="mt-4 px-4 py-2 rounded bg-red-600 text-white"
          >
            Очистити порівняння
          </button>
        </>
      )}
    </div>
  );
}