import { useEffect, useState } from 'react';
import { api } from '../api.js';
import AdminNav from '../components/AdminNav.jsx';
import { Button, Badge, Input, ErrorText } from '../components/ui.jsx';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  function load() {
    api('/users').then(setUsers).catch(e => setError(e.message));
  }

  useEffect(() => { load(); }, []);

  async function toggleBlock(user) {
    const text = user.is_blocked ? 'Розблокувати' : 'Заблокувати';
    if (!confirm(`${text} ${user.name}?`)) return;
    setError('');
    try {
      await api(`/users/${user.id}/block`, { method: 'PUT' });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  // пошук по імені або email
  const filtered = users.filter(u =>
    (u.name + ' ' + u.email).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <AdminNav />

      <div className="flex items-end justify-between mb-4">
        <div className="w-72">
          <Input placeholder="Пошук за іменем або email" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="text-steel text-sm">Всього: {filtered.length}</span>
      </div>

      <ErrorText>{error}</ErrorText>

      <div className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>№</th>
              <th>Ім'я</th>
              <th>Email</th>
              <th>Телефон</th>
              <th>Роль</th>
              <th>Договорів</th>
              <th>Статус</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(u => (
              <tr key={u.id}>
                <td className="p-3">{u.id}</td>
                <td className="p-3 font-medium">{u.name}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3">{u.phone || '—'}</td>
                <td className="p-3">{u.role === 'admin' ? 'Адмін' : 'Орендар'}</td>
                <td className="p-3">{u.contracts_count}</td>
                <td className="p-3">
                  {u.is_blocked ? <Badge color="red">Заблоковано</Badge> : <Badge color="green">Активний</Badge>}
                </td>
                <td className="p-3 text-right">
                  {u.role !== 'admin' && (
                    <Button
                      className="text-sm"
                      variant={u.is_blocked ? 'outline' : 'danger'}
                      onClick={() => toggleBlock(u)}
                    >
                      {u.is_blocked ? 'Розблокувати' : 'Заблокувати'}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
