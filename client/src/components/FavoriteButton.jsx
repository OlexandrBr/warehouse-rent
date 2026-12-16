
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function FavoriteButton({ unitId }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;

    api('/favorites')
      .then(items => {
        setActive(items.some(item => item.id === unitId));
      })
      .catch(() => {});
  }, [user, unitId]);

  async function toggle() {
    if (!user) {
      navigate('/login');
      return;
    }

    setLoading(true);

    try {
      if (active) {
        await api(`/favorites/${unitId}`, { method: 'DELETE' });
        setActive(false);
      } else {
        await api(`/favorites/${unitId}`, { method: 'POST' });
        setActive(true);
      }
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      title={active ? 'Видалити з обраного' : 'Додати до обраного'}
      className="text-2xl disabled:opacity-50"
    >
      {active ? '❤️' : '♡'}
    </button>
  );
}
