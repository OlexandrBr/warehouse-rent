import { useEffect, useState } from 'react';
import { api, unitTypes } from '../api.js';
import AdminNav from '../components/AdminNav.jsx';
import { Card, ErrorText } from '../components/ui.jsx';

// accent — головна цифра (заповненість) виділяється помаранчевим
function StatCard({ title, value, note, accent }) {
  return (
    <Card className={'p-5 ' + (accent ? '!bg-brand !border-brand text-white' : '')}>
      <p className={'text-sm ' + (accent ? 'text-white/80' : 'text-steel')}>{title}</p>
      <p className="font-display text-2xl md:text-3xl font-bold mt-1">{value}</p>
      {note && <p className={'text-xs mt-1 ' + (accent ? 'text-white/80' : 'text-steel')}>{note}</p>}
    </Card>
  );
}

const money = n => Number(n).toLocaleString('uk-UA') + ' грн';

export default function AdminStats() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/stats').then(setStats).catch(e => setError(e.message));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <AdminNav />
      <ErrorText>{error}</ErrorText>

      {!stats ? (
        <p>Завантаження...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard accent title="Заповненість" value={stats.occupancy + '%'} note={`${stats.unitsBusy} з ${stats.unitsTotal} зайнято`} />
            <StatCard title="Нові заявки" value={stats.newRequests} />
            <StatCard title="Активні договори" value={stats.activeContracts} />
            <StatCard title="Орендарів" value={stats.tenants} />
            <StatCard title="Оплачено" value={money(stats.paidTotal)} />
            <StatCard title="Очікує оплати" value={money(stats.unpaidTotal)} />
            <StatCard title="Вільних приміщень" value={stats.unitsFree} />
          </div>

          <h2 className="font-display text-lg font-bold mb-3">Заповненість за типами</h2>
          <Card className="p-5 space-y-4">
            {stats.byType.map(t => {
              const percent = t.total ? Math.round((t.busy / t.total) * 100) : 0;
              return (
                <div key={t.type}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{unitTypes[t.type]}</span>
                    <span className="text-steel">{t.busy} / {t.total} ({percent}%)</span>
                  </div>
                  <div className="h-4 bg-slate-200 dark:bg-white/10 rounded-sm overflow-hidden">
                    <div className="h-full" style={{ width: percent + '%', background: 'repeating-linear-gradient(90deg, #f07a26 0 7px, #d35a0c 7px 9px)' }} />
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
