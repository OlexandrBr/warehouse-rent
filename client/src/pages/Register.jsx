import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Card, Input, Button, ErrorText } from '../components/ui.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/catalog');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <Card className="p-6">
        <h1 className="text-2xl font-bold mb-6">Реєстрація</h1>
        <form onSubmit={submit} className="space-y-4">
          <Input label="Ім'я" name="name" value={form.name} onChange={change} required />
          <Input label="Email" name="email" type="email" value={form.email} onChange={change} required />
          <Input label="Телефон" name="phone" value={form.phone} onChange={change} placeholder="+380..." />
          <Input label="Пароль" name="password" type="password" value={form.password} onChange={change} required minLength={6} />
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">Зареєструватися</Button>
        </form>
        <p className="text-sm text-slate-500 mt-4">
          Вже є акаунт? <Link to="/login" className="text-brand-dark hover:underline">Увійти</Link>
        </p>
      </Card>
    </div>
  );
}
