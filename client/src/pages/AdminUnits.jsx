import { useEffect, useState } from 'react';
import { api, unitTypes } from '../api.js';
import AdminNav from '../components/AdminNav.jsx';
import { Button, Badge, Input, Select, Card, ErrorText } from '../components/ui.jsx';

// Якщо фото не завантажене — рендер з 3D-моделі за типом
const TYPE_IMG = { box: '/img/boxes.jpg', warehouse: '/img/warehouse.jpg', office: '/img/office.jpg' };

const emptyForm = { title: '', type: 'box', area_m2: '', price_month: '', description: '', status: 'free' };

export default function AdminUnits() {
  const [units, setUnits] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [editId, setEditId] = useState(null); // null = додаємо нове
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  function load() {
    api('/units').then(setUnits).catch(e => setError(e.message));
  }

  useEffect(() => { load(); }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function openNew() {
    setForm(emptyForm);
    setPhoto(null);
    setEditId(null);
    setShowForm(true);
  }

  function openEdit(unit) {
    setForm({
      title: unit.title,
      type: unit.type,
      area_m2: unit.area_m2,
      price_month: unit.price_month,
      description: unit.description || '',
      status: unit.status
    });
    setPhoto(null);
    setEditId(unit.id);
    setShowForm(true);
  }

  async function save(e) {
    e.preventDefault();
    setError('');

    // FormData, бо разом з даними може йти фото
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    if (photo) data.append('photo', photo);

    try {
      if (editId) {
        await api('/units/' + editId, { method: 'PUT', body: data });
      } else {
        await api('/units', { method: 'POST', body: data });
      }
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(unit) {
    if (!confirm(`Видалити "${unit.title}"?`)) return;
    setError('');
    try {
      await api('/units/' + unit.id, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <AdminNav />

      <div className="flex justify-between items-center mb-4">
        <span className="text-steel text-sm">Всього: {units.length}</span>
        <Button onClick={openNew}>+ Додати приміщення</Button>
      </div>

      <ErrorText>{error}</ErrorText>

      {showForm && (
        <Card className="p-6 mb-6">
          <h2 className="font-display text-lg font-bold mb-4">{editId ? 'Редагування' : 'Нове приміщення'}</h2>
          <form onSubmit={save} className="grid md:grid-cols-3 gap-4">
            <Input label="Назва" name="title" value={form.title} onChange={change} required />
            <Select label="Тип" name="type" value={form.type} onChange={change}>
              <option value="box">Бокс</option>
              <option value="warehouse">Склад</option>
              <option value="office">Офіс</option>
            </Select>
            <Select label="Статус" name="status" value={form.status} onChange={change}>
              <option value="free">Вільне</option>
              <option value="busy">Зайняте</option>
            </Select>
            <Input label="Площа, м²" name="area_m2" type="number" min="1" value={form.area_m2} onChange={change} required />
            <Input label="Ціна, грн/міс" name="price_month" type="number" min="1" value={form.price_month} onChange={change} required />
            <Input label="Фото" type="file" accept="image/*" onChange={e => setPhoto(e.target.files[0])} />
            <div className="md:col-span-3">
              <Input label="Опис" name="description" value={form.description} onChange={change} />
            </div>
            <div className="md:col-span-3 flex gap-2">
              <Button type="submit">Зберегти</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Скасувати</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Фото</th>
              <th>Назва</th>
              <th>Тип</th>
              <th>Площа</th>
              <th>Ціна</th>
              <th>Статус</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {units.map(u => (
              <tr key={u.id}>
                <td className="p-3">
                  <img src={u.photo || TYPE_IMG[u.type]} alt="" className="w-16 h-12 object-cover rounded" />
                </td>
                <td className="p-3 font-medium">{u.title}</td>
                <td className="p-3">{unitTypes[u.type]}</td>
                <td className="p-3">{u.area_m2} м²</td>
                <td className="p-3 whitespace-nowrap">{u.price_month} грн</td>
                <td className="p-3">
                  {u.status === 'free' ? <Badge color="green">Вільне</Badge> : <Badge color="red">Зайняте</Badge>}
                </td>
                <td className="p-3">
                  <div className="flex gap-2 justify-end">
                    <Button className="text-sm" variant="outline" onClick={() => openEdit(u)}>Редагувати</Button>
                    <Button className="text-sm" variant="danger" onClick={() => remove(u)}>Видалити</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
