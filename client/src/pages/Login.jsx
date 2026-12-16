import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Input, Button, ErrorText } from '../components/ui.jsx';
import AuthShell from '../components/AuthShell.jsx';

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

  // Демо-акаунт для перевірки (заповнює форму одним кліком)
  function demo(email, password) {
    setForm({ email, password });
  }

  return (
    <AuthShell
      title="Вхід"
      note="Увійдіть, щоб подати заявку і бачити свої договори та рахунки."
      footer={<>Немає акаунта? <Link to="/register" className="font-semibold text-brand-dark dark:text-brand hover:underline">Зареєструватися</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
        <Input label="Пароль" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" className="w-full py-3">Увійти</Button>
      </form>
      <div className="mt-5 text-sm text-steel">
        Демо-доступ:{' '}
        <button type="button" onClick={() => demo('user@sklad.ua', 'user123')} className="font-semibold underline decoration-dotted hover:text-brand">орендар</button>
        {' · '}
        <button type="button" onClick={() => demo('admin@sklad.ua', 'admin123')} className="font-semibold underline decoration-dotted hover:text-brand">адмін</button>
      </div>
    </AuthShell>
  );
}
