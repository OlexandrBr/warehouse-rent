import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Badge, Button } from './ui.jsx';
import RequestForm from './RequestForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { unitTypes } from '../api.js';

export default function UnitCard({ unit }) {
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);

  return (
    <Card className="overflow-hidden flex flex-col">
      <div className="h-40 bg-slate-200 flex items-center justify-center text-slate-400">
        {unit.photo ? (
          <img src={unit.photo} alt={unit.title} className="w-full h-full object-cover" />
        ) : (
          <span>{unitTypes[unit.type]}</span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between mb-2">
          <Badge>{unitTypes[unit.type]}</Badge>
          {unit.status === 'free'
            ? <Badge color="green">Вільне</Badge>
            : <Badge color="red">Зайняте</Badge>}
        </div>

        <h3 className="font-semibold text-lg">{unit.title}</h3>
        <p className="text-slate-500 text-sm mb-3">{unit.area_m2} м²</p>

        <div className="mt-auto flex items-center justify-between mb-3">
          <span className="font-bold">{unit.price_month} грн/міс</span>
          <Link to={`/units/${unit.id}`} className="text-brand-dark hover:underline text-sm">
            Детальніше →
          </Link>
        </div>

        {unit.status === 'free' && user?.role !== 'admin' && (
          <Button className="w-full" onClick={() => setShowForm(true)}>Орендувати</Button>
        )}
      </div>

      {showForm && <RequestForm unit={unit} onClose={() => setShowForm(false)} />}
    </Card>
  );
}
