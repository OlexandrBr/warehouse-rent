import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Input, Button, ErrorText } from '../components/ui.jsx';
import AuthShell from '../components/AuthShell.jsx';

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
    <AuthShell
      title="Реєстрація"
      note="Акаунт потрібен, щоб подати заявку на оренду. Це займе хвилину."
      footer={<>Вже є акаунт? <Link to="/login" className="font-semibold text-brand-dark dark:text-brand hover:underline">Увійти</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Input label="Ім'я" name="name" value={form.name} onChange={change} required />
        <Input label="Email" name="email" type="email" value={form.email} onChange={change} required />
        <Input label="Телефон" name="phone" value={form.phone} onChange={change} placeholder="+380..." />
        <Input label="Пароль (від 6 символів)" name="password" type="password" value={form.password} onChange={change} required minLength={6} />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" className="w-full py-3">Зареєструватися</Button>
      </form>
    </AuthShell>
  );
}
