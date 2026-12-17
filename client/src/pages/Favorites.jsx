
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import UnitCard from '../components/UnitCard.jsx';
import { PageTitle, ErrorText } from '../components/ui.jsx';

export default function Favorites() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/favorites')
      .then(setUnits)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <PageTitle>Обране</PageTitle>

      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p>Завантаження...</p>
      ) : units.length === 0 ? (
        <p className="text-slate-500">Ви ще нічого не зберегли</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {units.map(unit => (
            <UnitCard key={unit.id} unit={unit} />
          ))}
        </div>
      )}
    </div>
  );
}
