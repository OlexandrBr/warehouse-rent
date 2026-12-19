import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Button, Card, Badge, ErrorText, PageTitle } from '../components/ui.jsx';
import AccessPass from '../components/AccessPass.jsx';

const REQUEST_STATUS = {
  new: ['Нова', 'yellow'],
  approved: ['Схвалено', 'green'],
  rejected: ['Відхилено', 'red'],
  cancelled: ['Скасовано', 'slate']
};

const TABS = [
  ['requests', 'Заявки'],
  ['contracts', 'Договори'],
  ['invoices', 'Рахунки']
];

const fmtDate = d => new Date(d).toLocaleDateString('uk-UA');
const fmtMoney = n => Number(n).toLocaleString('uk-UA') + ' грн';

export default function Cabinet() {
  const [tab, setTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [pass, setPass] = useState(null);

  async function load() {
    try {
      const [r, c, i] = await Promise.all([
        api('/requests/my'),
        api('/contracts/my'),
        api('/invoices/my')
      ]);
      setRequests(r);
      setContracts(c);
      setInvoices(i);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function cancelRequest(id) {
    setError('');
    setBusyId('r' + id);
    try {
      await api(`/requests/${id}/cancel`, { method: 'PUT' });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function payInvoice(id) {
    setError('');
    setBusyId('i' + id);
    try {
      await api(`/invoices/${id}/pay`, { method: 'PUT' });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function openPass(contractId) {
    setError('');
    try {
      setPass(await api(`/contracts/${contractId}/pass`));
    } catch (e) {
      setError(e.message);
    }
  }

  function renderList(items, emptyText, renderItem) {
    if (loading) return <p className="text-steel">Завантаження...</p>;
    if (items.length === 0) return <p className="text-steel">{emptyText}</p>;
    return <div className="space-y-3">{items.map(renderItem)}</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <PageTitle>Мій кабінет</PageTitle>

      <div className="flex gap-2 mb-6">
        {TABS.map(([key, label]) => (
          <Button
            key={key}
            variant={tab === key ? 'primary' : 'outline'}
            onClick={() => setTab(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      <ErrorText>{error}</ErrorText>

      {tab === 'requests' && renderList(requests, 'У вас ще немає заявок. Оберіть приміщення в каталозі.', r => {
        const [label, color] = REQUEST_STATUS[r.status] || [r.status, 'slate'];
        return (
          <Card key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{r.unit_title}</p>
              <p className="text-sm text-steel">
                Початок: {fmtDate(r.start_date)} · {r.months} міс. · {fmtMoney(r.price_month)}/міс.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge color={color}>{label}</Badge>
              {r.status === 'new' && (
                <Button
                  variant="danger"
                  disabled={busyId === 'r' + r.id}
                  onClick={() => cancelRequest(r.id)}
                >
                  Скасувати
                </Button>
              )}
            </div>
          </Card>
        );
      })}

      {tab === 'contracts' && renderList(contracts, 'У вас ще немає договорів. Вони з’являються після схвалення заявки.', c => (
        <Card key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">{c.unit_title} · договір №{c.id}</p>
            <p className="text-sm text-steel">
              {fmtDate(c.start_date)} — {fmtDate(c.end_date)} · {fmtMoney(c.price_month)}/міс.
            </p>
          </div>
          <Button onClick={() => openPass(c.id)}>Пропуск</Button>
        </Card>
      ))}

      {tab === 'invoices' && renderList(invoices, 'Рахунків поки немає.', i => (
        <Card key={i.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">{i.unit_title} · {i.month}</p>
            <p className="text-sm text-steel">{fmtMoney(i.amount)}</p>
          </div>
          <div className="flex items-center gap-3">
            {i.is_paid
              ? <Badge color="green">Оплачено</Badge>
              : <Badge color="yellow">Не оплачено</Badge>}
            {!i.is_paid && (
              <Button disabled={busyId === 'i' + i.id} onClick={() => payInvoice(i.id)}>
                Оплатити
              </Button>
            )}
          </div>
        </Card>
      ))}

      {pass && <AccessPass pass={pass} onClose={() => setPass(null)} />}
    </div>
  );
}