import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Card, Input, Button, ErrorText } from '../components/ui.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await login(form.email, form.password);
      navigate('/catalog');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <Card className="p-6">
        <h1 className="text-2xl font-bold mb-6">Вхід</h1>
        <form onSubmit={submit} className="space-y-4">
          <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          <Input label="Пароль" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">Увійти</Button>
        </form>
        <p className="text-sm text-slate-500 mt-4">
          Немає акаунта? <Link to="/register" className="text-brand-dark hover:underline">Зареєструватися</Link>
        </p>
      </Card>
    </div>
  );
}
