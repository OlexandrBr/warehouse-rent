// Профіль: /profile (US-12)
// Ім'я і телефон — PUT /api/auth/me, пароль — PUT /api/auth/password

import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Card, ErrorText, Input, PageTitle } from '../components/ui.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();

  const [profile, setProfile] = useState({ name: user.name || '', phone: user.phone || '' });
  const [profileError, setProfileError] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);

  const emptyPass = { oldPassword: '', newPassword: '', repeat: '' };
  const [pass, setPass] = useState(emptyPass);
  const [passError, setPassError] = useState('');
  const [passSaved, setPassSaved] = useState(false);
  const [passBusy, setPassBusy] = useState(false);

  function changeProfile(e) {
    setProfile({ ...profile, [e.target.name]: e.target.value });
    setProfileSaved(false);
  }

  function changePass(e) {
    setPass({ ...pass, [e.target.name]: e.target.value });
    setPassSaved(false);
  }

  async function saveProfile(e) {
    e.preventDefault();
    setProfileError('');
    setProfileSaved(false);

    if (!profile.name.trim()) {
      setProfileError("Введіть ім'я");
      return;
    }

    setProfileBusy(true);
    try {
      const updated = await api('/auth/me', {
        method: 'PUT',
        body: { name: profile.name.trim(), phone: profile.phone.trim() }
      });
      setUser(updated); // щоб нове ім'я одразу з'явилось у шапці
      setProfileSaved(true);
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setProfileBusy(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPassError('');
    setPassSaved(false);

    if (pass.newPassword.length < 6) {
      setPassError('Новий пароль має бути мінімум 6 символів');
      return;
    }
    if (pass.newPassword !== pass.repeat) {
      setPassError('Новий пароль і повтор не збігаються');
      return;
    }

    setPassBusy(true);
    try {
      await api('/auth/password', {
        method: 'PUT',
        body: { oldPassword: pass.oldPassword, newPassword: pass.newPassword }
      });
      setPass(emptyPass);
      setPassSaved(true);
    } catch (err) {
      setPassError(err.message);
    } finally {
      setPassBusy(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto w-full px-4 py-8">
      <PageTitle>Профіль</PageTitle>

      <Card className="p-6 mb-6">
        <h2 className="font-display text-lg font-bold mb-4">Особисті дані</h2>
        <form onSubmit={saveProfile} className="space-y-4">
          <Input label="Email" value={user.email} disabled readOnly />
          <Input label="Ім'я" name="name" value={profile.name} onChange={changeProfile} required />
          <Input label="Телефон" name="phone" type="tel" value={profile.phone} onChange={changeProfile} placeholder="+380..." />

          <ErrorText>{profileError}</ErrorText>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={profileBusy}>Зберегти</Button>
            {profileSaved && <span role="status" className="text-green-700 dark:text-green-400 font-semibold">Збережено</span>}
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold mb-4">Змінити пароль</h2>
        <form onSubmit={savePassword} className="space-y-4">
          <Input label="Старий пароль" name="oldPassword" type="password" autoComplete="current-password" value={pass.oldPassword} onChange={changePass} required />
          <Input label="Новий пароль" name="newPassword" type="password" autoComplete="new-password" value={pass.newPassword} onChange={changePass} required />
          <Input label="Повторіть новий пароль" name="repeat" type="password" autoComplete="new-password" value={pass.repeat} onChange={changePass} required />

          <ErrorText>{passError}</ErrorText>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={passBusy}>Змінити пароль</Button>
            {passSaved && <span role="status" className="text-green-700 dark:text-green-400 font-semibold">Збережено</span>}
          </div>
        </form>
      </Card>
    </div>
  );
}
