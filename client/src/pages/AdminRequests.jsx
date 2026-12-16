import { useEffect, useState } from 'react';
import { api } from '../api.js';
import AdminNav from '../components/AdminNav.jsx';
import { Button, Badge, Select, ErrorText } from '../components/ui.jsx';

const statusText = {
  new: ['Нова', 'yellow'],
  approved: ['Схвалена', 'green'],
  rejected: ['Відхилена', 'red'],
  cancelled: ['Скасована', 'slate']
};

export default function AdminRequests() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('new');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    api('/requests' + (filter ? '?status=' + filter : ''))
      .then(setRequests)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [filter]);

  async function approve(id) {
    if (!confirm('Схвалити заявку? Буде створено договір і рахунки.')) return;
    setError('');
    try {
      await api(`/requests/${id}/approve`, { method: 'PUT' });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function reject(id) {
    if (!confirm('Відхилити заявку?')) return;
    setError('');
    try {
      await api(`/requests/${id}/reject`, { method: 'PUT' });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <AdminNav />

      <div className="flex items-end justify-between mb-4">
        <div className="w-48">
          <Select label="Показати" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="new">Нові</option>
            <option value="approved">Схвалені</option>
            <option value="rejected">Відхилені</option>
            <option value="cancelled">Скасовані</option>
            <option value="">Усі</option>
          </Select>
        </div>
        <span className="text-steel text-sm">Всього: {requests.length}</span>
      </div>

      <ErrorText>{error}</ErrorText>

      {loading ? (
        <p>Завантаження...</p>
      ) : requests.length === 0 ? (
        <div className="panel p-8 text-center text-steel">Заявок з таким статусом немає</div>
      ) : (
        <div className="panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>№</th>
                <th>Орендар</th>
                <th>Приміщення</th>
                <th>Початок</th>
                <th>Місяців</th>
                <th>Сума</th>
                <th>Коментар</th>
                <th>Статус</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {requests.map(r => (
                <tr key={r.id}>
                  <td className="p-3">{r.id}</td>
                  <td className="p-3">
                    <div className="font-medium">{r.user_name}</div>
                    <div className="text-steel text-xs">{r.user_email}</div>
                    <div className="text-steel text-xs">{r.user_phone}</div>
                  </td>
                  <td className="p-3">{r.unit_title}</td>
                  <td className="p-3">{r.start_date}</td>
                  <td className="p-3">{r.months}</td>
                  <td className="p-3 whitespace-nowrap font-semibold">{(r.price_month * r.months).toLocaleString('uk-UA')} грн</td>
                  <td className="p-3 text-steel">{r.comment || '—'}</td>
                  <td className="p-3">
                    <Badge color={(statusText[r.status] || [r.status, 'slate'])[1]}>{(statusText[r.status] || [r.status])[0]}</Badge>
                  </td>
                  <td className="p-3">
                    {r.status === 'new' && (
                      <div className="flex gap-2">
                        <Button className="text-sm" onClick={() => approve(r.id)}>Схвалити</Button>
                        <Button className="text-sm" variant="outline" onClick={() => reject(r.id)}>Відхилити</Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
