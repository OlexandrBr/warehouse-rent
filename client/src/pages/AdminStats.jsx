import { useEffect, useState } from 'react';
import { api, unitTypes } from '../api.js';
import AdminNav from '../components/AdminNav.jsx';
import { Card, PageTitle, ErrorText } from '../components/ui.jsx';

function StatCard({ title, value, note }) {
  return (
    <Card className="p-5">
      <p className="text-slate-500 text-sm">{title}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {note && <p className="text-slate-400 text-xs mt-1">{note}</p>}
    </Card>
  );
}

export default function AdminStats() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/stats').then(setStats).catch(e => setError(e.message));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <PageTitle>Адмін-панель</PageTitle>
      <AdminNav />
      <ErrorText>{error}</ErrorText>

      {!stats ? (
        <p>Завантаження...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard title="Заповненість" value={stats.occupancy + '%'} note={`${stats.unitsBusy} з ${stats.unitsTotal} зайнято`} />
            <StatCard title="Нові заявки" value={stats.newRequests} />
            <StatCard title="Активні договори" value={stats.activeContracts} />
            <StatCard title="Орендарів" value={stats.tenants} />
            <StatCard title="Оплачено" value={stats.paidTotal + ' грн'} />
            <StatCard title="Очікує оплати" value={stats.unpaidTotal + ' грн'} />
            <StatCard title="Вільних приміщень" value={stats.unitsFree} />
          </div>

          <h2 className="text-lg font-semibold mb-3">Заповненість за типами</h2>
          <Card className="p-5 space-y-4">
            {stats.byType.map(t => {
              const percent = t.total ? Math.round((t.busy / t.total) * 100) : 0;
              return (
                <div key={t.type}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{unitTypes[t.type]}</span>
                    <span className="text-slate-500">{t.busy} / {t.total} ({percent}%)</span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-brand" style={{ width: percent + '%' }} />
                  </div>
                </div>
              );
            })}
          </Card>
        </>
      )}
    </div>
  );
}
